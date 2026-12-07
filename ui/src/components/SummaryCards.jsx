export default function SummaryCards({ summary }) {
  const cards = [
    { label: 'Total Tests', value: summary.total, className: 'card-total' },
    { label: 'Consistently Passed', value: summary.passed, className: 'card-passed' },
    { label: 'Consistently Failed', value: summary.failed, className: 'card-failed' },
    { label: 'Flaky', value: summary.flaky, className: 'card-flaky' },
  ];
  return (
    <div className="summary-cards">
      {cards.map((c) => (
        <div key={c.label} className={`summary-card ${c.className}`}>
          <div className="summary-card-value">{c.value}</div>
          <div className="summary-card-label">{c.label}</div>
        </div>
      ))}
    </div>
  );
}
