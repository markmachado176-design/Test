import { detectTopics } from './topicDetection.js';
import { detectAllRisks, buildSuggestedResponsePoints } from './riskEngine.js';

// Helper: pretty-print a date string like "2026-05-26" as "May 26, 2026".
function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

// Helper: turn a fired-flag's sourceRefs (ids) back into prior-email objects
// so we can show their subject + date inline.
function resolveSources(sourceRefs, tenant) {
  if (!sourceRefs || sourceRefs.length === 0) return [];
  return sourceRefs
    .map((id) => tenant.priorEmails.find((e) => e.id === id))
    .filter(Boolean);
}

// ---------- The main side panel ----------
export default function SidePanel({ currentEmail, tenant }) {
  // If we couldn't match the sender to any tenant, show a friendly fallback.
  if (!tenant) {
    return (
      <div className="panel">
        <h1 className="panel-title">Tenant Context Assistant</h1>
        <div className="card">
          <p>No tenant record matched the sender <strong>{currentEmail.from}</strong>.</p>
        </div>
      </div>
    );
  }

  // Run the detection pipeline once per render.
  const topics = detectTopics(currentEmail.body);
  const flags = detectAllRisks(currentEmail, tenant);
  const responsePoints = buildSuggestedResponsePoints(flags, tenant);

  return (
    <div className="panel">
      <h1 className="panel-title">Tenant Context Assistant</h1>
      <p className="panel-sub">Mockup · Milestone 1 · sample data only</p>

      <CurrentEmailCard email={currentEmail} />
      <TenantCard tenant={tenant} />
      <ContextAlertCard topics={topics} tenant={tenant} />
      <HistoryCard tenant={tenant} />
      <SuggestedResponseCard points={responsePoints} />
      <RiskFlagsCard flags={flags} tenant={tenant} />

      <footer className="footnote">
        These insights are informational only. They are not legal conclusions or recommendations.
        Always review source emails before acting.
      </footer>
    </div>
  );
}

// ---------- Section 1: Current Email ----------
function CurrentEmailCard({ email }) {
  return (
    <section className="card">
      <h2 className="card-title">Current Email</h2>
      <div className="row"><span className="label">From</span><span>{email.fromName} &lt;{email.from}&gt;</span></div>
      <div className="row"><span className="label">Subject</span><span>{email.subject}</span></div>
      <div className="row"><span className="label">Received</span><span>{formatDate(email.receivedAt)}</span></div>
      <p className="email-body">{email.body}</p>
    </section>
  );
}

// ---------- Section 2: Tenant Match ----------
function TenantCard({ tenant }) {
  return (
    <section className="card">
      <h2 className="card-title">Tenant Match</h2>
      <div className="row"><span className="label">Tenant</span><span>{tenant.name}</span></div>
      <div className="row"><span className="label">Property</span><span>{tenant.property}</span></div>
      <div className="row"><span className="label">Unit</span><span>{tenant.unit}</span></div>
      <div className="row"><span className="label">Lease</span><span>{tenant.leaseStatus} · ends {formatDate(tenant.leaseEndDate)}</span></div>
      <div className="row"><span className="label">Balance</span><span className={tenant.currentBalance > 0 ? 'balance-due' : ''}>${tenant.currentBalance.toLocaleString()}</span></div>
      <div className="row"><span className="label">Last payment</span><span>{formatDate(tenant.lastPaymentDate)}</span></div>
    </section>
  );
}

// ---------- Section 3: Context Alert ----------
function ContextAlertCard({ topics, tenant }) {
  // Find which detected topics also appear in the tenant's prior emails.
  const priorTags = new Set(tenant.priorEmails.map((e) => e.topicTag));
  const overlap = topics.filter((t) => priorTags.has(t));

  if (overlap.length === 0) {
    return (
      <section className="card card-alert card-alert-soft">
        <h2 className="card-title">Context Alert</h2>
        <p>Email does not appear to overlap with prior tenant communication topics in the last 12 months.</p>
      </section>
    );
  }

  // Build a plain-English sentence summarizing the overlap.
  const priorMonths = Array.from(new Set(
    tenant.priorEmails
      .filter((e) => overlap.includes(e.topicTag))
      .map((e) => new Date(e.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }))
  ));
  const topicList = overlap.join(' and ').toLowerCase();

  return (
    <section className="card card-alert">
      <h2 className="card-title">Context Alert</h2>
      <p>
        This email appears related to prior {topicList} discussions from {priorMonths.join(' / ')}.
        {' '}{tenant.name} previously{' '}
        {overlap.includes('Financial hardship') && 'requested temporary rent flexibility'}
        {overlap.includes('Financial hardship') && overlap.includes('Payment plan') && ' and '}
        {overlap.includes('Payment plan') && 'discussed a payment schedule'}
        {!overlap.includes('Financial hardship') && !overlap.includes('Payment plan') && 'raised the same topic'}
        .
      </p>
    </section>
  );
}

// ---------- Section 4: Communication History ----------
function HistoryCard({ tenant }) {
  // Only show prior emails within the last 12 months.
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - 1);
  const recent = tenant.priorEmails
    .filter((e) => new Date(e.date) >= cutoff)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <section className="card">
      <h2 className="card-title">Relevant Communication History</h2>
      {recent.length === 0 && <p>No prior emails in the last 12 months.</p>}
      {recent.map((e) => (
        <div key={e.id} className="history-item">
          <div className="history-head">
            <span className="history-date">{formatDate(e.date)}</span>
            <span className="chip">{e.topicTag}</span>
          </div>
          <div className="history-subject">{e.subject}</div>
          <div className="history-from">From: {e.fromName}</div>
          <div className="history-summary">{e.summary}</div>
        </div>
      ))}
    </section>
  );
}

// ---------- Section 5: Suggested Response Points ----------
function SuggestedResponseCard({ points }) {
  return (
    <section className="card">
      <h2 className="card-title">Suggested Response Points</h2>
      <div className="warning-banner">
        Review carefully before responding. The assistant does not send anything automatically.
      </div>
      <ul className="bullets">
        {points.map((p, i) => <li key={i}>{p}</li>)}
      </ul>
    </section>
  );
}

// ---------- Section 6: Risk Flags ----------
function RiskFlagsCard({ flags, tenant }) {
  return (
    <section className="card">
      <h2 className="card-title">Risk Flags</h2>
      <div className="warning-banner">
        These flags are informational. They are not legal conclusions or recommendations.
        Always review the source emails before acting.
      </div>
      {flags.length === 0 && <p>No risk flags raised for this email.</p>}
      {flags.map((flag) => {
        const sources = resolveSources(flag.sourceRefs, tenant);
        return (
          <details key={flag.id} className="risk-card" open={flag.severity === 'Critical' || flag.severity === 'High'}>
            <summary className="risk-summary">
              <span className={`pill pill-${flag.severity.toLowerCase()}`}>{flag.severity}</span>
              <span className="risk-category">{flag.category}</span>
              <span className="risk-confidence">{flag.confidence}</span>
            </summary>
            <div className="risk-body">
              <p>{flag.explanation}</p>
              <div className="risk-meta">
                <span className="label">Domain</span> <span>{flag.domain}</span>
                <span className="label">Attention</span> <span>{flag.attentionLevel}</span>
              </div>
              {sources.length > 0 && (
                <div className="risk-sources">
                  <div className="label">Sources</div>
                  {sources.map((s) => (
                    <div key={s.id} className="risk-source">
                      <span className="history-date">{formatDate(s.date)}</span> — {s.subject}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </details>
        );
      })}
    </section>
  );
}
