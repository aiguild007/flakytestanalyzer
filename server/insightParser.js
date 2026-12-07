// Best-effort parser for the AI's free-text analysis. Pulls per-test
// explanations (from FLAKY_TESTS / CONSISTENT_FAILURES sections) keyed by
// "file::title" so they can be attached to rows computed from the raw
// Playwright JSON, plus the SUMMARY section for a banner.
// Non-fatal by design: if the text doesn't match this shape, callers just
// get an empty map and show the raw text instead.
const LINE_RE = /^(.+?\.spec\.ts)\s*::\s*(.+?)\s*\([^)]*\)\s*(?:—|--|-)\s*(.*)$/;

export function parseInsights(text) {
  const insights = new Map();
  let summary = null;
  if (!text) return { insights, summary };

  const sections = splitSections(text);

  for (const name of ['FLAKY_TESTS', 'CONSISTENT_FAILURES', 'NEEDS_REVIEW']) {
    const body = sections[name];
    if (!body) continue;
    for (const line of body.split('\n')) {
      const match = line.trim().match(LINE_RE);
      if (match) {
        const [, file, title, explanation] = match;
        insights.set(`${file.trim()}::${title.trim()}`, explanation.trim());
      }
    }
  }

  summary = sections.SUMMARY ? sections.SUMMARY.trim() : null;

  return { insights, summary };
}

function splitSections(text) {
  const headers = [
    'FLAKY_TESTS',
    'CONSISTENT_FAILURES',
    'NEEDS_REVIEW',
    'RERUN_RECOMMENDATION',
    'SUMMARY',
  ];
  const result = {};
  const headerRe = new RegExp(`^(${headers.join('|')})$`);
  let current = null;
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (headerRe.test(line)) {
      current = line;
      result[current] = '';
    } else if (current) {
      result[current] += rawLine + '\n';
    }
  }
  return result;
}
