# Clothy AI: API Contract (CLAI-9)

| | |
|---|---|
| **Status** | DRAFT: awaiting review and sign-off |
| **Version** | 0.1 |
| **Owner** | Abhishek |
| **Reviewer** | Rushikesh |
| **Repo path** | `docs/api-contract.md` |
| **Blocks** | CLAI-12, CLAI-13, CLAI-16, CLAI-39 |

## 1. Purpose and scope

This document is the single agreed contract between:

- the **PWA** (mobile web app, built by Rushikesh),
- the **API** (FastAPI + PostgreSQL), and
- the **GPU worker** (CatVTON on a Colab T4, pulls jobs from the API).

Fixed decisions this contract follows:

- Backend is **FastAPI only**. Database is **PostgreSQL**.
- The queue is a **`jobs` table in PostgreSQL**. There is no Redis.
- The GPU worker **pulls** jobs from the API over HTTPS. The API never calls into Colab.
- MVP supports **one garment per job**: shirt (upper) or pants (lower). No combined shirt-and-pants preview.
- The result is a **style and colour visualization**. It makes **no fit or size claims**.
- Accepted wait: **30 s ideal, up to 90 s**, with a progress screen shown to the user.

Out of scope for this document: outfit suggestions, combined outfits, the photo deletion endpoint (CLAI-22), and upload security rules (CLAI-24).

## 2. Conventions

| Topic | Rule |
|---|---|
| Base path | `/api/v1` |
| Format | JSON, except image upload (multipart) and result download (image bytes) |
| IDs | UUID strings (`job_id`, `product_id`, `tenant_id`) |
| Timestamps | ISO 8601 in UTC, for example `2026-10-14T06:30:00Z` |
| Field names | `snake_case` |
| Request ID | Every response carries an `X-Request-ID` header. If the client sends one, the API echoes it. Otherwise the API generates one. It appears in logs and error bodies. |
| Client auth | `Authorization: Bearer <session_token>`. The session identifies the store (tenant). The tenant is **always taken from the session, never from the request body**. Session issue is defined in CLAI-38. |
| Worker auth | `X-Worker-Token: <token>`. The token is an environment variable and is **never committed to the repo**. |

### 2.1 Garment category

| Value | Meaning | CatVTON cloth type |
|---|---|---|
| `upper` | shirt | upper |
| `lower` | pants | lower |

The product record (CLAI-38) stores its own `garment_category`. If the request's `garment_category` does not match the product's category, the API returns `422 VALIDATION_ERROR`.

## 3. Job states

| State | Meaning | Final? |
|---|---|---|
| `queued` | Accepted, waiting for the worker | No |
| `processing` | Claimed by the worker, inference running | No |
| `succeeded` | Result image is ready | Yes |
| `blocked` | Stopped before inference (stock gate). The model was never called. | Yes |
| `failed` | Could not produce a result (model error, timeout, expired in queue) | Yes |

### 3.1 Allowed transitions

| From | To | Triggered by |
|---|---|---|
| (new) | `queued` | API: valid submit, product in stock |
| (new) | `blocked` | API: stock gate at submit (out of stock or unknown product state) |
| `queued` | `processing` | Worker claim (`POST /worker/jobs/next`) |
| `queued` | `blocked` | API: stock rechecked at claim time and the product is now unavailable |
| `queued` | `failed` | API: waited longer than `QUEUE_EXPIRY_SECONDS` (code `QUEUE_EXPIRED`) |
| `processing` | `succeeded` | Worker submits a result |
| `processing` | `queued` | API: worker reported a retryable error, or the lease expired, and `attempt < MAX_ATTEMPTS` |
| `processing` | `failed` | API: worker reported a non-retryable error, or the lease expired and `attempt >= MAX_ATTEMPTS` |

No other transition is allowed. Final states never change.

The stock gate runs **twice**: at submit (fast feedback) and again at claim time (authoritative, so a stale UI cannot trigger generation).

## 4. Client endpoints (used by the PWA)

### 4.1 Submit a try-on job

`POST /api/v1/tryon/jobs`

Content type: `multipart/form-data`

| Field | Type | Required | Notes |
|---|---|---|---|
| `person_image` | file | yes | JPEG or PNG. Limits are defaults, to be finalized in CLAI-11 and CLAI-24 (see section 8). |
| `product_id` | string (UUID) | yes | Must belong to the caller's tenant |
| `garment_category` | string | yes | `upper` or `lower` |
| `consent` | boolean | yes | Must be `true`. The user agreed before submitting the photo. |

**Response `201 Created`**, job accepted:

```json
{
  "job_id": "5f1c2a8e-3b7d-4c0e-9a41-0d2f6e7b9a10",
  "status": "queued",
  "product_id": "b3a9c1d2-8e44-4f5a-a6c7-1e2d3f4a5b6c",
  "garment_category": "upper",
  "created_at": "2026-10-14T06:30:00Z",
  "status_url": "/api/v1/tryon/jobs/5f1c2a8e-3b7d-4c0e-9a41-0d2f6e7b9a10",
  "poll_after_ms": 2000
}
```

**Response `201 Created`**, blocked at submit (product out of stock). A job record is still created so the UI uses the same flow:

```json
{
  "job_id": "7a0d9e11-52c3-4b8f-8d6e-3c1b2a4f5e60",
  "status": "blocked",
  "product_id": "b3a9c1d2-8e44-4f5a-a6c7-1e2d3f4a5b6c",
  "garment_category": "upper",
  "created_at": "2026-10-14T06:31:10Z",
  "error": {
    "code": "OUT_OF_STOCK",
    "message": "This item is currently out of stock."
  }
}
```

**Error responses:** `401`, `413`, `415`, `422`, `429` (see section 7).

### 4.2 Get job status

`GET /api/v1/tryon/jobs/{job_id}`

The PWA polls this every `poll_after_ms` (default 2000 ms). Only jobs of the caller's tenant are visible. Any other `job_id` returns `404 NOT_FOUND` (never 403, so job IDs cannot be probed).

**`processing`:**

```json
{
  "job_id": "5f1c2a8e-3b7d-4c0e-9a41-0d2f6e7b9a10",
  "status": "processing",
  "created_at": "2026-10-14T06:30:00Z",
  "started_at": "2026-10-14T06:30:09Z",
  "elapsed_ms": 21000,
  "poll_after_ms": 2000
}
```

**`succeeded`:**

```json
{
  "job_id": "5f1c2a8e-3b7d-4c0e-9a41-0d2f6e7b9a10",
  "status": "succeeded",
  "created_at": "2026-10-14T06:30:00Z",
  "started_at": "2026-10-14T06:30:09Z",
  "finished_at": "2026-10-14T06:31:27Z",
  "result_url": "/api/v1/tryon/jobs/5f1c2a8e-3b7d-4c0e-9a41-0d2f6e7b9a10/result"
}
```

**`failed`:**

```json
{
  "job_id": "5f1c2a8e-3b7d-4c0e-9a41-0d2f6e7b9a10",
  "status": "failed",
  "created_at": "2026-10-14T06:30:00Z",
  "finished_at": "2026-10-14T06:33:10Z",
  "error": {
    "code": "JOB_TIMEOUT",
    "message": "The preview took too long. Please try again."
  }
}
```

`blocked` looks like the `blocked` example in 4.1. `queued` looks like `processing` without `started_at`.

### 4.3 Download the result

`GET /api/v1/tryon/jobs/{job_id}/result`

- `200`: image bytes (`image/png` or `image/jpeg`).
- `404 NOT_FOUND`: job does not exist, belongs to another tenant, or is not `succeeded`.
- `410 RESULT_GONE`: result was deleted or expired under the retention policy (CLAI-22).

### 4.4 Catalog and stock (interface the PWA expects)

Owned and detailed in **CLAI-38**. The contract only fixes the fields the PWA and the stock gate depend on.

`GET /api/v1/products`: list for the caller's tenant.

```json
{
  "items": [
    {
      "product_id": "b3a9c1d2-8e44-4f5a-a6c7-1e2d3f4a5b6c",
      "name": "Blue Oxford Shirt",
      "garment_category": "upper",
      "image_url": "/api/v1/products/b3a9c1d2-8e44-4f5a-a6c7-1e2d3f4a5b6c/image",
      "in_stock": true
    }
  ]
}
```

## 5. Worker endpoints (used by the Colab GPU worker)

All worker endpoints require `X-Worker-Token`. A missing or wrong token returns `401 UNAUTHENTICATED`.

### 5.1 Claim the next job

`POST /api/v1/worker/jobs/next`

The API atomically takes the **oldest `queued`** job, sets it to `processing`, increments `attempt`, and sets a lease. Two workers can never take the same job.

- `204 No Content`: nothing is queued. The worker waits `WORKER_IDLE_POLL_SECONDS` and asks again.
- `200 OK`:

```json
{
  "job_id": "5f1c2a8e-3b7d-4c0e-9a41-0d2f6e7b9a10",
  "garment_category": "upper",
  "attempt": 1,
  "lease_expires_at": "2026-10-14T06:32:09Z",
  "person_image_url": "/api/v1/worker/jobs/5f1c2a8e-3b7d-4c0e-9a41-0d2f6e7b9a10/person-image",
  "garment_image_url": "/api/v1/worker/jobs/5f1c2a8e-3b7d-4c0e-9a41-0d2f6e7b9a10/garment-image"
}
```

If the stock recheck fails at claim time, the API sets that job to `blocked` and moves on to the next queued job. The worker never sees blocked jobs.

### 5.2 Download job inputs

- `GET /api/v1/worker/jobs/{job_id}/person-image`
- `GET /api/v1/worker/jobs/{job_id}/garment-image`

Return image bytes. They only work while the job is `processing`.

### 5.3 Submit the result

`POST /api/v1/worker/jobs/{job_id}/result`

Content type: `multipart/form-data`

| Field | Type | Required | Notes |
|---|---|---|---|
| `result_image` | file | yes | PNG or JPEG |
| `inference_ms` | integer | yes | Pure model time, for CLAI-28 |
| `model_version` | string | yes | For example `CatVTON <commit or tag>` |
| `settings` | JSON string | no | Steps, guidance and similar, for reproducibility |

**Response `200 OK`:** `{ "job_id": "...", "status": "succeeded" }`

If the job is no longer `processing` (for example its lease expired and it was requeued), the API returns `409 INVALID_STATE` and discards the result.

### 5.4 Report an error

`POST /api/v1/worker/jobs/{job_id}/error`

```json
{
  "code": "INFERENCE_FAILED",
  "detail": "CUDA out of memory",
  "retryable": true
}
```

- `detail` is **internal only**. It is logged, and it is **never shown to the user**.
- The API decides the outcome. If `retryable` is true and `attempt < MAX_ATTEMPTS`, the job goes back to `queued`. Otherwise it becomes `failed` with a safe user message.

**Response `200 OK`:** `{ "job_id": "...", "status": "queued" }` or `{ "job_id": "...", "status": "failed" }`

## 6. Timeouts, retries and polling

| Setting | Default | Meaning |
|---|---|---|
| `poll_after_ms` | 2000 | How often the PWA polls job status |
| `UI_PROGRESS_LIMIT_SECONDS` | 90 | PWA shows the progress screen up to here (the agreed accepted wait) |
| `JOB_LEASE_SECONDS` | 120 | Time a worker has to finish after claiming. **Set above the 90 s accepted wait.** |
| `MAX_ATTEMPTS` | 2 | Total tries per job (first try plus one retry) |
| `QUEUE_EXPIRY_SECONDS` | 600 | A job still `queued` after this long becomes `failed` with `QUEUE_EXPIRED` (for example the Colab worker is offline) |
| `WORKER_IDLE_POLL_SECONDS` | 3 | Worker wait after a `204` |

How these fit together:

- If a job is still `processing` between 90 s and 120 s, the PWA keeps polling and shows a "taking longer than usual" message. It switches to a failure message only when the API reports `failed`.
- When a lease expires, the API requeues the job (if attempts remain) or marks it `failed` with `JOB_TIMEOUT`. Stuck jobs are therefore always resolved.
- Earlier runs on the Colab T4 suggested roughly 78 s per image at 30 steps. This will be re-measured in CLAI-10, so the 30 s ideal is **not** expected on this hardware. Report it honestly in CLAI-28.

## 7. Error format

Every error response (HTTP 4xx and 5xx) uses one shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "garment_category must be 'upper' or 'lower'.",
    "request_id": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
    "details": [
      { "field": "garment_category", "issue": "invalid_value" }
    ]
  }
}
```

Rules:

- `message` is **safe for users**. It never contains file paths, stack traces, tokens, SQL, model server details or other internal information.
- `details` is optional and only used for validation errors.
- `request_id` always matches the `X-Request-ID` header.

### 7.1 HTTP error codes

| HTTP | `code` | When |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Missing or invalid session or worker token |
| 404 | `NOT_FOUND` | Unknown job or product, or it belongs to another tenant, or no result yet |
| 409 | `INVALID_STATE` | Worker call for a job that is not `processing` |
| 410 | `RESULT_GONE` | Result deleted or expired |
| 413 | `FILE_TOO_LARGE` | Upload over the size limit |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | File type not allowed |
| 422 | `VALIDATION_ERROR` | Missing or invalid field, `consent` not true, category does not match product |
| 422 | `INVALID_IMAGE` | Corrupt image or too small |
| 429 | `RATE_LIMITED` | Too many requests (`Retry-After` header included) |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

### 7.2 Job-level codes (inside `job.error`)

These appear in the `error` object of a `blocked` or `failed` job, not as HTTP errors.

| `code` | State | User-facing message |
|---|---|---|
| `OUT_OF_STOCK` | `blocked` | "This item is currently out of stock." |
| `PRODUCT_UNAVAILABLE` | `blocked` | "This item can't be previewed right now." (unknown or unavailable product state) |
| `INFERENCE_FAILED` | `failed` | "We couldn't generate the preview. Please try again." |
| `JOB_TIMEOUT` | `failed` | "The preview took too long. Please try again." |
| `QUEUE_EXPIRED` | `failed` | "The service is busy right now. Please try again later." |

## 8. Upload limits (defaults, to be finalized)

These are defaults so the contract is testable. Final values come from **CLAI-11** (image validation rules) and **CLAI-24** (upload security).

- Allowed types: `image/jpeg`, `image/png`
- Maximum size: 10 MB
- Minimum dimensions and the maximum request rate: set in CLAI-11 and CLAI-24

## 9. What the contract implies for the `jobs` table (input to CLAI-38)

| Column | Purpose |
|---|---|
| `id` | Job UUID |
| `tenant_id` | Store identity, from the session |
| `product_id`, `garment_category` | What was requested |
| `status` | One of the five states |
| `attempt` | Number of tries so far |
| `created_at`, `claimed_at`, `lease_expires_at`, `finished_at` | Lifecycle and timeout handling |
| `error_code` | Job-level code (section 7.2) |
| `person_image_ref`, `result_image_ref` | Where the temporary images are stored |
| `model_version`, `inference_ms` | Reported by the worker |

The claim query must be atomic (for example `SELECT ... FOR UPDATE SKIP LOCKED`).

## 10. Rules that apply to all endpoints

- The result is a **style and colour preview**. The PWA must show a disclaimer and must not claim fit or size accuracy (CLAI-15).
- Photos and generated images are **temporary**. Retention and deletion are defined in CLAI-22.
- Logs carry `job_id` and `request_id`. They **never contain image data, tokens or secrets** (CLAI-19).
- Tenant isolation is enforced server-side on every job, product and result access (CLAI-23).

## 11. Open questions (for sign-off)

1. Is a 10-minute `QUEUE_EXPIRY_SECONDS` right for the demo, or should the PWA ask the user to retry sooner?
2. Is `MAX_ATTEMPTS = 2` acceptable given about 78 s per attempt? A second attempt can push total time past 120 s.
3. Should `GET /products` support filtering by `garment_category` in the MVP, or is the full list enough?

## 12. Sign-off

- [ ] Abhishek: contract complete
- [ ] Rushikesh: contract reviewed and approved for PWA and data layer work
- [ ] Contract linked from CLAI-9 and the repo README

Changes after sign-off require both owners to agree and a version bump at the top of this file.
