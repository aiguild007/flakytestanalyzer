import { useMemo, useState } from 'react';
import { downloadCsv } from '../csv.js';

const COLUMNS = [
  { key: 'title', label: 'Test Case' },
  { key: 'file', label: 'File' },
  { key: 'attempts', label: 'Attempts' },
  { key: 'passes', label: 'Passes' },
  { key: 'fails', label: 'Failures' },
  { key: 'passPct', label: 'Pass %' },
  { key: 'failPct', label: 'Fail %' },
  { key: 'classification', label: 'Classification' },
];

export default function ResultsTable({ rows, exportName }) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState('title');
  const [sortDir, setSortDir] = useState('asc');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = rows;
    if (q) {
      list = list.filter(
        (r) => r.title.toLowerCase().includes(q) || r.file.toLowerCase().includes(q)
      );
    }
    list = [...list].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [rows, search, sortKey, sortDir]);

  function toggleSort(key) {
    if (key === sortKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  return (
    <div className="results-table-wrap">
      <div className="results-toolbar">
        <input
          className="results-search"
          placeholder="Search by test name or file..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button
          className="export-btn"
          onClick={() => downloadCsv(filtered, exportName)}
          disabled={!filtered.length}
        >
          Export CSV
        </button>
      </div>
      {filtered.length === 0 ? (
        <div className="empty-state">No test cases in this category.</div>
      ) : (
        <table className="results-table">
          <thead>
            <tr>
              {COLUMNS.map((c) => (
                <th key={c.key} onClick={() => toggleSort(c.key)}>
                  {c.label}
                  {sortKey === c.key ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
                </th>
              ))}
              <th>AI Insight</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.key}>
                <td>{r.title}</td>
                <td className="muted">{r.file}</td>
                <td>{r.attempts}</td>
                <td>{r.passes}</td>
                <td>{r.fails}</td>
                <td>{r.passPct}%</td>
                <td>{r.failPct}%</td>
                <td>
                  <span className={`badge badge-${r.classification.replace(/\s+/g, '-')}`}>
                    {r.classification}
                  </span>
                </td>
                <td className="insight-cell">{r.insight || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
