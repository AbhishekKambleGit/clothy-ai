"""
tryon_engine.py - thin wrapper around CatVTON for use by a backend worker.

Place this file in the root of the CatVTON repo (next to app.py) so that
`model.*` and `utils` can be imported.

Adapted from CatVTON's gradio demo (app.py). CatVTON code and weights are
licensed CC BY-NC-SA 4.0 (non-commercial use only).

What it does differently from the demo:
  - loads the model ONCE, then serves many requests
  - no Gradio, no hand-drawn masks (always the automatic mask)
  - does NOT save customer photos to disk
  - validates inputs and raises clear errors
  - returns timings and peak GPU memory with every result
  - only one try-on runs at a time (single GPU)
  - runs CatVTON's safety check itself, so a blocked result is reported as an
    error instead of being silently replaced by a stock "NSFW" picture
"""
import os
import threading
import time
from dataclasses import dataclass, field
from typing import List

import numpy as np
import torch
from diffusers.image_processor import VaeImageProcessor
from huggingface_hub import snapshot_download
from PIL import Image, ImageOps

from model.cloth_masker import AutoMasker
from model.pipeline import CatVTONPipeline
from utils import init_weight_dtype, resize_and_crop, resize_and_padding

SUPPORTED_TYPES = ("upper", "lower")   # shirts = upper, pants = lower
PERSON_MIN_SIDE = 384    # shorter side in px; assumption, tune after testing
GARMENT_MIN_SIDE = 256   # garment photos are padded; the demo worked with 381x612
TARGET_RATIO = 0.75     # width / height for a 3:4 portrait photo
RATIO_TOLERANCE = 0.10


class TryOnInputError(ValueError):
    """The request is invalid (bad image, unsupported garment type). Do not retry."""


class TryOnRuntimeError(RuntimeError):
    """The model failed (for example out of GPU memory). May be retried."""


class TryOnBlockedError(Exception):
    """The safety checker flagged the generated image. Never show it to the customer.

    `image` holds the flagged picture ONLY if the engine was created with
    debug_keep_blocked=True (for developers investigating false positives).
    """

    def __init__(self, message: str, image=None):
        super().__init__(message)
        self.image = image


@dataclass
class TryOnResult:
    image: Image.Image
    seconds_total: float
    seconds_mask: float
    seconds_diffusion: float
    seconds_safety: float
    peak_vram_mib: float
    warnings: List[str] = field(default_factory=list)


class TryOnEngine:
    def __init__(
        self,
        base_model_path: str = "booksforcharlie/stable-diffusion-inpainting",
        resume_path: str = "zhengchong/CatVTON",
        width: int = 768,
        height: int = 1024,
        mixed_precision: str = "fp16",   # the T4 does not support bf16 natively
        allow_tf32: bool = True,
        debug_keep_blocked: bool = False,   # development only
    ):
        if not torch.cuda.is_available():
            raise TryOnRuntimeError("No GPU available")
        self.width, self.height = width, height
        self._lock = threading.Lock()
        self.debug_keep_blocked = debug_keep_blocked

        repo_path = snapshot_download(repo_id=resume_path)
        self.pipeline = CatVTONPipeline(
            base_ckpt=base_model_path,
            attn_ckpt=repo_path,
            attn_ckpt_version="mix",
            weight_dtype=init_weight_dtype(mixed_precision),
            use_tf32=allow_tf32,
            device="cuda",
        )
        # The safety model is already loaded. Turn off the pipeline's built-in swap and run
        # the check ourselves in tryon(), so a blocked result is reported as an error.
        self.pipeline.skip_safety_check = True
        self.mask_processor = VaeImageProcessor(
            vae_scale_factor=8, do_normalize=False, do_binarize=True, do_convert_grayscale=True
        )
        self.automasker = AutoMasker(
            densepose_ckpt=os.path.join(repo_path, "DensePose"),
            schp_ckpt=os.path.join(repo_path, "SCHP"),
            device="cuda",
        )

    @staticmethod
    def _check_image(img, name: str, min_side: int) -> None:
        if not isinstance(img, Image.Image):
            raise TryOnInputError(f"{name} must be a PIL image")
        w, h = img.size
        if min(w, h) < min_side:
            raise TryOnInputError(
                f"{name} is too small ({w}x{h}); the shorter side must be at least {min_side}px"
            )

    def _is_flagged(self, pil_image: Image.Image) -> bool:
        image_np = np.array([pil_image])   # shape (1, H, W, 3), as the pipeline does it
        _, has_nsfw = self.pipeline.run_safety_checker(image=image_np)
        return bool(has_nsfw[0])

    def tryon(
        self,
        person_image: Image.Image,
        garment_image: Image.Image,
        cloth_type: str = "upper",
        steps: int = 30,
        cfg: float = 2.5,
        seed: int = 42,        # -1 = random
    ) -> TryOnResult:
        if cloth_type not in SUPPORTED_TYPES:
            raise TryOnInputError(f"cloth_type must be one of {SUPPORTED_TYPES}")
        if not (10 <= steps <= 100):
            raise TryOnInputError("steps must be between 10 and 100")
        self._check_image(person_image, "person image", PERSON_MIN_SIDE)
        self._check_image(garment_image, "garment image", GARMENT_MIN_SIDE)

        warnings: List[str] = []
        person_image = ImageOps.exif_transpose(person_image)   # phone photos carry a rotation tag
        w, h = person_image.size
        if abs(w / h - TARGET_RATIO) > RATIO_TOLERANCE:
            warnings.append(
                "Person photo is not 3:4. It will be cropped and body parts "
                "(for example the feet) may be cut off. Use the 3:4 frame guide."
            )

        person = person_image.convert("RGB")
        garment = garment_image.convert("RGB")

        with self._lock:   # one GPU = one try-on at a time
            try:
                torch.cuda.reset_peak_memory_stats()
                t0 = time.perf_counter()

                person = resize_and_crop(person, (self.width, self.height))
                garment = resize_and_padding(garment, (self.width, self.height))
                mask = self.automasker(person, cloth_type)["mask"]
                mask = self.mask_processor.blur(mask, blur_factor=9)
                torch.cuda.synchronize()
                t1 = time.perf_counter()

                generator = (
                    torch.Generator(device="cuda").manual_seed(seed) if seed != -1 else None
                )
                result = self.pipeline(
                    image=person,
                    condition_image=garment,
                    mask=mask,
                    num_inference_steps=steps,
                    guidance_scale=cfg,
                    generator=generator,
                )[0]
                torch.cuda.synchronize()
                t2 = time.perf_counter()
            except torch.cuda.OutOfMemoryError as e:
                torch.cuda.empty_cache()
                raise TryOnRuntimeError("GPU out of memory") from e
            except Exception as e:
                torch.cuda.empty_cache()
                raise TryOnRuntimeError(f"Try-on failed: {e}") from e

            try:
                flagged = self._is_flagged(result)
            except Exception as e:
                raise TryOnRuntimeError(f"Safety check failed: {e}") from e
            torch.cuda.synchronize()
            t3 = time.perf_counter()

        if flagged:
            raise TryOnBlockedError(
                "Result blocked by the safety check",
                image=result if self.debug_keep_blocked else None,
            )

        return TryOnResult(
            image=result,
            seconds_total=t3 - t0,
            seconds_mask=t1 - t0,
            seconds_diffusion=t2 - t1,
            seconds_safety=t3 - t2,
            peak_vram_mib=torch.cuda.max_memory_allocated() / (1024 ** 2),
            warnings=warnings,
        )
