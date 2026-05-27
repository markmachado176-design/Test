import SidePanel from './SidePanel.jsx';
import { currentEmail, tenants } from './sampleData.js';

// The whole app is just a single side panel rendered inside a phone-like frame.
// In Outlook, this whole panel would be embedded as a task pane — same code, different host.
export default function App() {
  // Look up the tenant whose email matches the sender of the current email.
  const tenant = tenants.find((t) => t.email === currentEmail.from);

  return (
    <div className="page">
      <div className="panel-frame">
        <SidePanel currentEmail={currentEmail} tenant={tenant} />
      </div>
    </div>
  );
}
