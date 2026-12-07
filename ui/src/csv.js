export function downloadCsv(rows, filename) {
  if (!rows.length) return;
  const headers = [
    'Test Case',
    'File',
    'Attempts',
    'Passes',
    'Failures',
    'Pass %',
    'Fail %',
    'Classification',
  ];
  const lines = [headers.join(',')];
  for (const r of rows) {
    const cells = [
      r.title,
      r.file,
      r.attempts,
      r.passes,
      r.fails,
      r.passPct,
      r.failPct,
      r.classification,
    ].map(csvEscape);
    lines.push(cells.join(','));
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csvEscape(value) {
  const s = String(value ?? '');
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
