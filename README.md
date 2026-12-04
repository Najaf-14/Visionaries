# Visionaries — Flood Relief Planning Agent

This repository contains a React + Vite frontend and a separate Express
backend. The application starts with empty operational data stores; no
disaster statistics or model responses are seeded.

## Project structure

- `frontend/` — React + Vite user interface
- `backend/` — Express API, message ingestion, planning, conflict, and trace services

## Run the frontend

Set the API base URL in `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

This value is public frontend configuration; keep API credentials in
`backend/.env`.

```sh
cd frontend
npm install
npm run dev
```

## Run the backend

```sh
cd backend
npm install
npm start
```

The backend exposes `GET /api/health` and the following API groups:

- Messages: `GET`/`POST /api/messages`, `POST /api/messages/upload`
  (multipart field `file`), and `POST /api/messages/process`
- Plan: `GET /api/relief-plan` and `POST /api/relief-plan/generate`
  (also available under `/api/relief/plan` and `/api/relief/generate`)
- Resources: `GET /api/shelter`, `/api/food`, `/api/transport`,
  `/api/medical`, `/api/budget`, and `/api/volunteers` (also under
  `/api/relief/`)
- Traces and conflicts: `GET /api/traces`, `/api/traces/tokens`,
  `/api/conflicts`, and `/api/trace/status`

Successful responses use `{ success, message, data }`; errors also include an
`errors` array. Message processing uses the configured Gemini provider and
requires `GEMINI_API_KEY` in `backend/.env`. Keep credentials server-side.
Submitting or uploading messages stores them for review; processing pending
messages makes an external model request. Persistent facts, conflicts, plans,
and traces are stored in `backend/data/`.
