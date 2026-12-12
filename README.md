# Clothy AI

AI-powered, store-specific fashion recommendation and virtual try-on studio (FASHN VTON 1.5 + Custom Formal-Shirt LoRA).

## Repository Structure

- [`web/`](./web) — React + TypeScript + Vite frontend (Customer Fashion Studio & Store Owner Dashboard)
- [`colab/`](./colab) — Google Colab FastAPI GPU inference notebook (`clothy_colab_backend.ipynb`)
- [`api/`](./api) — Backend service scaffolding
- [`docs/`](./docs) — Architecture and project documentation
- [`worker/`](./worker) — Async worker scaffolding

## Quick Start (Frontend)

```bash
cd web
cp .env.example .env
npm install
npm run dev
```

See [`web/README.md`](./web/README.md) for routes, modes (`live` vs `demo`), and verification scripts.
