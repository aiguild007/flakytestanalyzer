// Merges two flattened Playwright reports and classifies each test case
// based on its actual pass/fail outcomes across the two builds.
export function classify(build1List, build2List) {
  const byKey = new Map();

  const keyOf = (t) => t.id || `${t.file}::${t.title}`;

  for (const t of build1List) byKey.set(keyOf(t), { file: t.file, title: t.title, statuses: [t.status, undefined] });
  for (const t of build2List) {
    const k = keyOf(t);
    const existing = byKey.get(k);
    if (existing) {
      existing.statuses[1] = t.status;
    } else {
      byKey.set(k, { file: t.file, title: t.title, statuses: [undefined, t.status] });
    }
  }

  const rows = [];
  for (const [key, v] of byKey.entries()) {
    const present = v.statuses.filter((s) => s !== undefined);
    const attempts = present.length;
    const passes = present.filter((s) => s === 'passed').length;
    const fails = present.filter((s) => s === 'failed').length;
    const skipped = present.filter((s) => s === 'skipped').length;

    let classification;
    if (attempts === 0) {
      classification = 'Unknown';
    } else if (passes === attempts) {
      classification = 'Consistently Passed';
    } else if (fails === attempts || fails + skipped === attempts) {
      classification = 'Consistently Failed';
    } else {
      classification = 'Flaky';
    }

    rows.push({
      key,
      file: v.file,
      title: v.title,
      build1Status: v.statuses[0] || 'missing',
      build2Status: v.statuses[1] || 'missing',
      attempts,
      passes,
      fails,
      skipped,
      passPct: attempts ? Math.round((passes / attempts) * 100) : 0,
      failPct: attempts ? Math.round(((fails + skipped) / attempts) * 100) : 0,
      classification,
      insight: null,
    });
  }

  rows.sort((a, b) => (a.file + a.title).localeCompare(b.file + b.title));

  const summary = {
    total: rows.length,
    passed: rows.filter((r) => r.classification === 'Consistently Passed').length,
    failed: rows.filter((r) => r.classification === 'Consistently Failed').length,
    flaky: rows.filter((r) => r.classification === 'Flaky').length,
  };

  return { rows, summary };
}
