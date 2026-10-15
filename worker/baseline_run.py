"""baseline_run.py - CLAI-10 baseline: load once, 1 warm-up run, N timed runs, save evidence."""
import argparse, json, os, shutil, statistics, sys, time
from PIL import Image
from tryon_engine import TryOnEngine, TryOnInputError, TryOnRuntimeError, TryOnBlockedError

p = argparse.ArgumentParser()
p.add_argument("--person", required=True)
p.add_argument("--garment", required=True)
p.add_argument("--type", default="upper")
p.add_argument("--steps", type=int, default=30)
p.add_argument("--cfg", type=float, default=2.5)
p.add_argument("--seed", type=int, default=42)
p.add_argument("--runs", type=int, default=3)
p.add_argument("--outdir", default="/content/evidence")
a = p.parse_args()
os.makedirs(a.outdir, exist_ok=True)
shutil.copy(a.person, os.path.join(a.outdir, "input_person" + os.path.splitext(a.person)[1]))
shutil.copy(a.garment, os.path.join(a.outdir, "input_garment" + os.path.splitext(a.garment)[1]))

t = time.perf_counter()
engine = TryOnEngine()
load_s = time.perf_counter() - t
print(f"model load: {load_s:.1f} s", flush=True)

person = Image.open(a.person)
garment = Image.open(a.garment)

def one_run(label):
    try:
        r = engine.tryon(person, garment, a.type, a.steps, a.cfg, a.seed)
    except TryOnInputError as e:
        print("INPUT ERROR:", e); sys.exit(1)
    except TryOnBlockedError as e:
        print("BLOCKED by safety check:", e); sys.exit(3)
    except TryOnRuntimeError as e:
        print("RUNTIME ERROR:", e); sys.exit(2)
    print(f"{label}: total {r.seconds_total:.1f} s (mask {r.seconds_mask:.1f}, "
          f"diffusion {r.seconds_diffusion:.1f}), peak GPU {r.peak_vram_mib:.0f} MiB, "
          f"warnings: {r.warnings or 'none'}", flush=True)
    return r

warm = one_run("warm-up (excluded)")
runs = [one_run(f"run {i + 1}") for i in range(a.runs)]

times = [r.seconds_total for r in runs]
peak_mib = max(r.peak_vram_mib for r in runs)
print("---- summary ----")
print(f"model load: {load_s:.1f} s | warm-up: {warm.seconds_total:.1f} s")
print(f"timed runs: {', '.join(f'{x:.1f}' for x in times)} | mean {statistics.mean(times):.1f} s, "
      f"min {min(times):.1f}, max {max(times):.1f}")
print(f"peak GPU memory: {peak_mib:.0f} MiB = {peak_mib / 1024:.2f} GB (torch max_memory_allocated)")

runs[-1].image.save(os.path.join(a.outdir, f"result_{a.type}.png"))
with open(os.path.join(a.outdir, "baseline_log.json"), "w") as f:
    json.dump({"type": a.type, "steps": a.steps, "cfg": a.cfg, "seed": a.seed,
               "model_load_s": load_s, "warmup_s": warm.seconds_total,
               "run_seconds": times, "peak_vram_mib": peak_mib}, f, indent=2)
print("saved result and log to", a.outdir)
