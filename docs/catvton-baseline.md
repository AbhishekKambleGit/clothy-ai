# CatVTON Baseline (CLAI-10)

| | |
|---|---|
| **Status** | DRAFT: sections filled in step by step |
| **Owner** | Abhishek |
| **Reviewer** | Rushikesh |
| **Jira** | CLAI-10 |
| **Repo path** | `docs/catvton-baseline.md` |
| **Evidence folder** | `docs/evidence/clai-10/` |

Purpose: prove that CatVTON runs reproducibly on the free Colab T4 and record the evidence (environment, run command, results, failures, licence). CLAI-39 (GPU worker) and CLAI-28 (latency measurement) build on this document.

Rule for this file: every number here comes from the **fresh run recorded below**. Numbers from earlier experiments are not reused as results.

---

## 1. Environment

Recorded from a fresh Colab session on `15 Oct 2026`.

| Item | Value |
|---|---|
| Date and time of run | 15 Oct 2026, 05:53 UTC (session start) |
| Platform | Google Colab (free tier) |
| GPU | Tesla T4 |
| GPU memory (total) | 15.64 GB (15360 MiB in `nvidia-smi`) |
| NVIDIA driver version | 580.82.07 |
| CUDA version (driver) | 13.0 |
| CUDA version (PyTorch build) | 12.1 (`2.4.0+cu121`) |
| Python version | 3.10.22 (venv `/content/cat-env`) |
| PyTorch version | 2.4.0+cu121 (torchvision 0.19.0) |
| Other key libraries (diffusers, transformers, accelerate) | diffusers 0.31.0, transformers 4.46.3, accelerate 1.1.1, peft 0.17.0, numpy 1.26.4 |
| CatVTON repository | `https://github.com/Zheng-Chong/CatVTON` |
| CatVTON commit hash | `7818397f25613beedb3d861a34769f607cfcf3b1` |
| Weight source (repo ID) | `zhengchong/CatVTON` (Hugging Face), attention checkpoint version `mix` |
| Base model (repo ID) | `booksforcharlie/stable-diffusion-inpainting` |
| Data type | fp16 (`mixed_precision="fp16"`; the T4 does not support bf16 natively) |
| Inference steps | 30 (engine default) |
| CFG (guidance) scale | 2.5 (engine default) |
| Image size (height x width) | 1024 x 768 (3:4 portrait) |
| Seed | 42 (engine default; `-1` means random) |

Note: CatVTON does **not** run in Colab's default Python. The setup creates a separate Python virtual environment (`/content/cat-env`) with pinned package versions, and the engine runs there. The Python, PyTorch, CUDA-build and library rows must therefore be recorded from that environment after the fresh run, not from Colab's default Python (3.13 with PyTorch 2.11), which is not used.

Raw `nvidia-smi` output:

```text
Thu Oct 15 05:53:20 2026       
+-----------------------------------------------------------------------------------------+
| NVIDIA-SMI 580.82.07              Driver Version: 580.82.07      CUDA Version: 13.0     |
+-----------------------------------------+------------------------+----------------------+
| GPU  Name                 Persistence-M | Bus-Id          Disp.A | Volatile Uncorr. ECC |
| Fan  Temp   Perf          Pwr:Usage/Cap |           Memory-Usage | GPU-Util  Compute M. |
|                                         |                        |               MIG M. |
|=========================================+========================+======================|
|   0  Tesla T4                       Off |   00000000:00:04.0 Off |                    0 |
| N/A   41C    P8             10W /   70W |       0MiB /  15360MiB |      0%      Default |
|                                         |                        |                  N/A |
+-----------------------------------------+------------------------+----------------------+

+-----------------------------------------------------------------------------------------+
| Processes:                                                                              |
|  GPU   GI   CI              PID   Type   Process name                        GPU Memory |
|        ID   ID                                                               Usage      |
|=========================================================================================|
|  No running processes found                                                             |
+-----------------------------------------------------------------------------------------+
```

## 2. Run command

How to reproduce the run (Colab cells or command line). Someone else must be able to copy and run this.

```bash
# 1. Clone CatVTON and pin the exact commit used for this evidence
cd /content
git clone https://github.com/Zheng-Chong/CatVTON.git
git -C /content/CatVTON checkout 7818397f25613beedb3d861a34769f607cfcf3b1

# 2. Create a Python 3.10 virtual environment with uv
pip install -q uv
uv venv --python 3.10 /content/cat-env

# 3. PyTorch (CUDA 12.1 build)
uv pip install --python /content/cat-env/bin/python torch==2.4.0 torchvision==0.19.0 --index-url https://download.pytorch.org/whl/cu121

# 4. Project packages (pinned)
uv pip install --python /content/cat-env/bin/python "numpy==1.26.4" "pydantic==2.10.6" "huggingface_hub>=0.34.0,<1.0" peft==0.17.0 diffusers==0.31.0 accelerate==0.31.0 transformers==4.46.3 gradio==4.41.0 matplotlib==3.9.1 opencv_python==4.10.0.84 pillow==10.3.0 PyYAML==6.0.1 scipy==1.13.1 scikit-image==0.24.0 tqdm==4.66.4 fvcore==0.1.5.post20221221 cloudpickle==3.0.0 omegaconf==2.3.0 pycocotools==2.0.8 av==12.3.0 setuptools

# 5. Fix 1: newer accelerate (peft needs clear_device_cache)
uv pip install --python /content/cat-env/bin/python accelerate==1.1.1

# 6. Fix 2: older web framework (avoids a Gradio TypeError)
uv pip install --python /content/cat-env/bin/python "fastapi==0.112.2" "starlette<0.39"

# 7. Model weights are downloaded automatically on the first engine load
#    (zhengchong/CatVTON and booksforcharlie/stable-diffusion-inpainting from Hugging Face)
```

```bash
# Copy the engine and the baseline script from the repo (worker/) into the CatVTON folder
cp worker/tryon_engine.py worker/baseline_run.py /content/CatVTON/

cd /content/CatVTON
export MPLBACKEND=Agg PYTHONUNBUFFERED=1
/content/cat-env/bin/python baseline_run.py \
  --person "/content/CatVTON/resource/demo/example/person/men/model_5.png" \
  --garment "/content/CatVTON/resource/demo/example/condition/upper/21514384_52353349_1000.jpg" \
  --type upper --steps 30 --cfg 2.5 --seed 42 --runs 3 --outdir /content/evidence
```

`baseline_run.py` loads the model once, does one warm-up run (excluded), then 3 timed runs, and saves the result image and a JSON log.

Input files used:

| Role | File |
|---|---|
| Person image | `docs/evidence/clai-10/input_person.png` (CatVTON demo image `model_5.png`) |
| Shirt (upper) image | `docs/evidence/clai-10/input_garment.jpg` (CatVTON demo image `21514384_52353349_1000.jpg`) |
| Pants (lower) image, optional | not run (the CatVTON demo set has no pants image) |

Only CatVTON's own demo images are used here (they come with the repository under its licence). No private photos are committed.

## 3. Results

### 3.1 Output images

| Case | Garment category | Output file |
|---|---|---|
| Shirt on person | `upper` | `docs/evidence/clai-10/result_upper.png` |
| Pants on person (optional) | `lower` | not run |

Short quality note (what looks right, what looks wrong), from viewing `result_upper.png`:

- Looks right: the garment colour, knit texture, green V-neck trim, buttons and long sleeves are carried onto the person. The jeans, hands, face and background are unchanged and look natural.
- Looks questionable: the logo patch is partly hidden by the button strip and may not sit where it does on the original garment (to be checked against `input_garment.jpg`). The sweater hem sits slightly puffy above the waistband.
- The V-neck opens onto bare skin, which is plausible for a cardigan but means the preview does not show what a customer would wear underneath.
- This is a single result from one image pair, so it shows that the pipeline works. It is not an evaluation of quality (that is CLAI-27).
- The preview is a style and colour visualization. It does not show fit or size.

### 3.2 Timing and memory

Model load time is measured separately from per-image time. One warm-up run is excluded.

| Measurement | Value |
|---|---|
| Model load time | 69.0 s (this fresh session also fetched the model files from Hugging Face) |
| Peak GPU memory (`torch.cuda.max_memory_allocated()`) | 5003 MiB = 4.89 GB |
| Warm-up run time (excluded) | 68.8 s |

| Run | Seed | Time (s) |
|---|---|---|
| 1 | 42 | 80.3 |
| 2 | 42 | 79.1 |
| 3 | 42 | 79.1 |
| Mean | | 79.5 (min 79.1, max 80.3) |

Comparison with the agreed targets: 30 s ideal, up to 90 s accepted.

- **30 s ideal: not met.** The mean is 79.5 s, about 2.6 times the ideal. Almost all of it is diffusion (78 to 79 s); the mask step takes about 1 s.
- **90 s accepted wait: met by model time alone, with little headroom** (about 10 s). Upload time and time spent waiting in the queue are not included in these numbers. If a second request arrives while one is running, it waits roughly another 80 s.
- The 120 s worker lease in the API contract is above the measured time, so a normal run does not trip the timeout.
- The warm-up run was faster (68.8 s, 2.14 s per step) than the three timed runs (about 2.55 s per step). A likely cause is GPU throttling once the T4 is hot, but this was not measured.
- All three timed runs used the same seed (42) and the same images, so they show the speed, not output variety.

## 4. Failures

| What failed | Where | Cause | What was done |
|---|---|---|---|
| IDM-VTON ran out of RAM | Free Colab T4 (earlier attempt, before this baseline) | The process was killed for running out of system RAM | Replaced by CatVTON |
| Base model has no `diffusion_pytorch_model.safetensors` file | This run, model load | Warning, not a failure: the loader falls back to older pickle-format weights | None needed for the prototype; noted as a safety point (pickle files can run code if the source is untrusted) |
| `torch.load` FutureWarning in the human-parsing model (SCHP) | This run, model load | Warning, not a failure: loads a checkpoint without the safe-loading option | None needed; noted as above |

Why CatVTON was chosen (short, for the defense):

- It runs on the free Colab T4 in fp16 with a peak of about 4.9 GB GPU memory, well inside the 15 GB card.
- The alternative tried first (IDM-VTON) did not run on the same free tier because it ran out of system RAM.
- Its licence (CC BY-NC-SA 4.0) allows non-commercial academic use, which fits this project.
- The price: about 80 s per image on this hardware, so the user needs a progress screen.

## 5. Licence

| Component | Licence | Source link | Date checked |
|---|---|---|---|
| CatVTON code and checkpoints | CC BY-NC-SA 4.0 | `https://github.com/Zheng-Chong/CatVTON` and `https://huggingface.co/zhengchong/CatVTON` (model card shows `cc-by-nc-sa-4.0`) | 15 Oct 2026 |
| Base model | CreativeML OpenRAIL-M | `https://huggingface.co/booksforcharlie/stable-diffusion-inpainting` (model card shows `creativeml-openrail-m`) | 15 Oct 2026 |
| Other downloaded weights (DensePose and SCHP masking checkpoints) | Hosted inside the CatVTON model repository, so the model card's CC BY-NC-SA 4.0 applies as hosted. The licences of the original upstream projects were not checked. | `https://huggingface.co/zhengchong/CatVTON` | 15 Oct 2026 |

What the licences mean for this project:

- **CC BY-NC-SA 4.0 (CatVTON):** non-commercial use only, credit must be given, and any shared adaptation must keep the same licence. An academic prototype and defense demo fit this. Selling it or running it as a paid service for real stores does not.
- **CreativeML OpenRAIL-M (base model):** use is allowed, but it forbids certain harmful uses, and those restrictions must be passed on if the model is shared. This project makes no such use.
- The base model repository stores its main weights in the older pickle format. This is why the load log reports a fallback to "unsafe serialization". It is a known property of that repository, not an error in this project.
- Because of the non-commercial licence, the project is presented as an **academic prototype**. A real commercial launch would need a different, commercially licensed model or permission from the authors.

Attribution text:

> This project uses CatVTON (Zheng Chong et al., arXiv:2407.15886), https://github.com/Zheng-Chong/CatVTON, licensed under CC BY-NC-SA 4.0, for non-commercial academic use only. The base model is Stable Diffusion Inpainting (hosted as `booksforcharlie/stable-diffusion-inpainting`), licensed under CreativeML OpenRAIL-M.

No commercial-use claim is made for this project.

---

## Sign-off

- [ ] Abhishek: baseline recorded
- [ ] Rushikesh: reviewed
