# Test Execution Analysis Tool

React dashboard + small Node proxy that compares two Playwright JSON reports
(build1 vs build2), classifies every test case as **Consistently Passed**,
**Consistently Failed**, or **Flaky**, and shows AI-generated commentary
pulled from the given Langflow flow.

## How classification works

- Ground truth (counts, pass %, classification) is computed **directly from
  the two uploaded Playwright JSON reports** (`suites[].specs[].ok` /
  `tests[].results[].status`) — not from the AI's text. This is deterministic
  and covers every test, including the ones the AI response never names.
- The uploaded files are also sent to the Langflow flow in your curl request
  (same `/api/v1/run/{flow_id}` call, same tweaks). Its free-text reply is
  parsed for per-test explanations (`FLAKY_TESTS` / `CONSISTENT_FAILURES`
  sections) and attached to matching rows as "AI Insight". The `SUMMARY`
  section is shown as a banner. If parsing or the Langflow call fails, the
  dashboard still works — you just lose the AI commentary, not the
  classification.

## Setup

```
cd server
cp .env.example .env   # fill in your Langflow URL / api key / flow id
npm install
npm start               # http://localhost:5000
```

```
cd ui
npm install
npm run dev              # http://localhost:5173 (proxies /api to :5000)
```

Open http://localhost:5173, upload the two Playwright JSON reports, click
**Run Analysis**.

## Config notes (`server/.env`)

- `LANGFLOW_TWEAK_FIELD_BUILD1` / `_BUILD2` — the tweak component ids from
  your flow (`File-ARDgm`, `File-a9BZU` in the sample curl). Change if your
  flow's File components have different ids.
- `LANGFLOW_UPLOAD_PATH` — Langflow's file-upload endpoint differs across
  versions (v1 `/api/v1/files/upload/{flow_id}` vs v2 `/api/v2/files`), and
  the response field holding the path isn't identical either. Default here
  targets v2. If uploads fail, check your Langflow version's Files API and
  adjust this path / `langflowClient.js`'s `uploadFile` response parsing
  accordingly. A failed upload only disables the AI-insight step — the
  pass/fail dashboard itself doesn't depend on it.

## Known caveat

`npm install` in `ui/` reports a moderate/high advisory in `vite`'s dev
dependency chain (esbuild dev-server CORS issue). It only affects the local
dev server, not the production build (`npm run build`), so left as-is for
this lightweight local tool.
