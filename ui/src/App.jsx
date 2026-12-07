import { useState } from 'react';
import FileUploader from './components/FileUploader.jsx';
import SummaryCards from './components/SummaryCards.jsx';
import ResultsTable from './components/ResultsTable.jsx';

const TABS = [
  { key: 'Consistently Passed', label: 'Passed Tests' },
  { key: 'Consistently Failed', label: 'Failed Tests' },
  { key: 'Flaky', label: 'Flaky Tests' },
];

export default function App() {
  const [build1, setBuild1] = useState(null);
  const [build2, setBuild2] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState(TABS[0].key);

  async function runAnalysis() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const form = new FormData();
      form.append('build1', build1);
      form.append('build2', build2);
      const res = await fetch('/api/analyze', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed.');
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const rowsForTab = (key) => result?.rows.filter((r) => r.classification === key) ?? [];

  return (
    <div className="app">
      <header className="app-header">
        <h1>Test Execution Analysis</h1>
        <p className="app-subtitle">
          Upload two Playwright JSON reports to compare execution consistency across builds.
        </p>
      </header>

      <section className="upload-section">
        <FileUploader label="Build 1 result (JSON)" file={build1} onChange={setBuild1} />
        <FileUploader label="Build 2 result (JSON)" file={build2} onChange={setBuild2} />
        <button
          className="run-btn"
          disabled={!build1 || !build2 || loading}
          onClick={runAnalysis}
        >
          {loading ? 'Analyzing…' : 'Run Analysis'}
        </button>
      </section>

      {error && <div className="error-banner">{error}</div>}

      {result && (
        <>
          {result.aiError && (
            <div className="warning-banner">
              AI insight step failed ({result.aiError}). Classification below is still computed
              directly from the uploaded JSON reports.
            </div>
          )}
          {result.aiSummary && (
            <div className="ai-summary-banner">
              <strong>AI Summary:</strong> {result.aiSummary}
            </div>
          )}

          <SummaryCards summary={result.summary} />

          <nav className="tabs">
            {TABS.map((t) => (
              <button
                key={t.key}
                className={`tab ${activeTab === t.key ? 'active' : ''}`}
                onClick={() => setActiveTab(t.key)}
              >
                {t.label} ({rowsForTab(t.key).length})
              </button>
            ))}
          </nav>

          <ResultsTable
            rows={rowsForTab(activeTab)}
            exportName={`${activeTab.replace(/\s+/g, '_').toLowerCase()}.csv`}
          />
        </>
      )}
    </div>
  );
}
