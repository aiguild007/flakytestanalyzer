import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';

import { flattenReport } from './playwrightParser.js';
import { classify } from './classify.js';
import { uploadFile, runFlow, extractMessageText } from './langflowClient.js';
import { parseInsights } from './insightParser.js';

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage() });

// Langflow's file table enforces UNIQUE(name, user_id), so re-uploading a
// file with the same name (e.g. comparing a file against itself, or
// re-running with the same filenames) fails. Make every upload's name unique.
function uniqueFilename(originalName) {
  const dot = originalName.lastIndexOf('.');
  const base = dot === -1 ? originalName : originalName.slice(0, dot);
  const ext = dot === -1 ? '' : originalName.slice(dot);
  return `${base}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
}

app.post(
  '/api/analyze',
  upload.fields([{ name: 'build1' }, { name: 'build2' }]),
  async (req, res) => {
    try {
      const build1File = req.files?.build1?.[0];
      const build2File = req.files?.build2?.[0];
      if (!build1File || !build2File) {
        return res.status(400).json({ error: 'Both build1 and build2 files are required.' });
      }

      let build1Json, build2Json;
      try {
        build1Json = JSON.parse(build1File.buffer.toString('utf-8'));
        build2Json = JSON.parse(build2File.buffer.toString('utf-8'));
      } catch (e) {
        return res.status(400).json({ error: `Invalid JSON in uploaded file: ${e.message}` });
      }

      // Ground truth classification comes from the raw Playwright reports.
      const list1 = flattenReport(build1Json);
      const list2 = flattenReport(build2Json);
      const { rows, summary } = classify(list1, list2);

      // Also run the supplied Langflow flow for its narrative analysis and
      // attach it to matching rows, best-effort.
      let aiText = null;
      let aiSummary = null;
      let aiError = null;
      try {
        const [path1, path2] = await Promise.all([
          uploadFile(build1File.buffer, uniqueFilename(build1File.originalname)),
          uploadFile(build2File.buffer, uniqueFilename(build2File.originalname)),
        ]);
        const runResponse = await runFlow(path1, path2);
        aiText = extractMessageText(runResponse);
        const { insights, summary: parsedSummary } = parseInsights(aiText);
        aiSummary = parsedSummary;
        for (const row of rows) {
          const key = `${row.file}::${row.title}`;
          if (insights.has(key)) row.insight = insights.get(key);
        }
      } catch (e) {
        // "fetch failed" alone hides the real cause (connection refused/reset,
        // DNS, etc.) — it's in e.cause, so surface it for debugging.
        console.error('AI insight step failed:', e);
        aiError = e.cause ? `${e.message}: ${e.cause.message || e.cause}` : e.message;
      }

      res.json({ summary, rows, aiText, aiSummary, aiError });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  }
);

const port = process.env.PORT || 5000;
if (!process.env.VERCEL) {
  app.listen(port, () => console.log(`Server listening on http://localhost:${port}`));
}

export default app;
