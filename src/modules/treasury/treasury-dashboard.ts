import { enhanceAdminHtml } from "../../shared/admin-ui.js";

type TreasuryConnectionSanitized = {
  id: string;
  endpointUrl: string;
  apiKeyMasked: string;
  secretKeyMasked: string;
  publicKey: string | null;
  status: string;
  updatedAt: Date;
} | null;

export function renderTreasuryDashboard(conn: TreasuryConnectionSanitized): string {
  const configured = conn !== null;
  const statusBadge = configured
    ? (conn.status === "ACTIVE"
        ? `<span class="badge badge-green">● Active</span>`
        : `<span class="badge badge-red">● Disabled</span>`)
    : `<span class="badge badge-yellow">● Not configured</span>`;

  const lastUpdated = configured
    ? `Last updated ${new Date(conn.updatedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}`
    : "No configuration saved yet";

  const currentValues = configured ? `
    <div class="current-config card">
      <div class="cc-header">
        <span class="cc-title">Current Configuration</span>
        ${statusBadge}
        <span class="cc-updated">${lastUpdated}</span>
      </div>
      <div class="cc-fields">
        <div class="cc-field">
          <div class="label">Server Endpoint URL</div>
          <div class="val mono">${escapeHtml(conn.endpointUrl)}</div>
        </div>
        <div class="cc-field">
          <div class="label">API Key</div>
          <div class="val mono masked">${escapeHtml(conn.apiKeyMasked)}</div>
        </div>
        <div class="cc-field">
          <div class="label">Secret Key</div>
          <div class="val mono masked">${escapeHtml(conn.secretKeyMasked)}</div>
        </div>
        <div class="cc-field cc-field--full">
          <div class="label">Public Key (PEM)</div>
          <div class="val mono small">${conn.publicKey ? escapeHtml(conn.publicKey.slice(0, 64)) + "…" : "<span class='muted'>Not configured</span>"}</div>
        </div>
      </div>
      <div class="cc-actions">
        <button class="btn-ping" onclick="pingConnection()">🔗 Test Connection</button>
        <span id="ping-result" class="ping-result"></span>
      </div>
    </div>` : `
    <div class="current-config card unconfigured">
      <div class="cc-header">
        <span class="cc-title">Current Configuration</span>
        ${statusBadge}
      </div>
      <p class="muted" style="margin:12px 0 0">No treasury connection has been saved yet. Use the form below to configure one.</p>
    </div>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Treasury Connection | PrimeStack</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{font-family:"Public Sans",system-ui,sans-serif;background:var(--bg,#eef3f8);color:var(--text,#1b1b1b);font-size:14px;line-height:1.55;padding:28px 20px 60px}
  h1{font-size:22px;font-weight:700;letter-spacing:-.02em;margin-bottom:4px}
  h2{font-size:16px;font-weight:700;margin-bottom:14px;letter-spacing:-.01em}
  .sub{color:var(--muted,#71767a);font-size:12px;margin-bottom:28px}
  .wrap{max-width:760px;margin:0 auto}
  .card{background:var(--panel,#fff);border:1px solid var(--border,#dfe1e2);border-radius:12px;padding:20px 22px;box-shadow:0 1px 4px rgba(11,31,58,.06)}
  .card+.card,.current-config+.card{margin-top:20px}
  .cc-header{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap}
  .cc-title{font-weight:700;font-size:14px;flex:1}
  .cc-updated{color:var(--muted,#71767a);font-size:11px;margin-left:auto}
  .cc-fields{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  @media(max-width:600px){.cc-fields{grid-template-columns:1fr}}
  .cc-field--full{grid-column:1/-1}
  .cc-field .label{font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.7px;color:var(--muted,#71767a);margin-bottom:4px}
  .cc-field .val{font-size:13px;font-weight:600;word-break:break-all}
  .cc-field .val.mono{font-family:"JetBrains Mono","Fira Code",monospace;font-size:12px}
  .cc-field .val.masked{color:var(--accent,#005ea2);letter-spacing:.05em}
  .cc-field .val.small{font-size:11px;white-space:pre-wrap;max-height:60px;overflow:hidden}
  .cc-actions{margin-top:16px;display:flex;align-items:center;gap:12px}
  .unconfigured{border-style:dashed}
  .badge{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:600;letter-spacing:.3px}
  .badge-green{background:#dcfce7;color:#15803d}
  .badge-red{background:#fee2e2;color:#b91c1c}
  .badge-yellow{background:#fef9c3;color:#854d0e}
  .muted{color:var(--muted,#71767a)}
  .form-section{margin-top:20px}
  .form-section .form-title{font-weight:700;font-size:14px;margin-bottom:16px;padding-bottom:10px;border-bottom:1.5px solid var(--border,#dfe1e2)}
  .fields{display:grid;gap:14px}
  .field-group{display:flex;flex-direction:column;gap:5px}
  .field-group label{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.6px;color:var(--muted,#71767a)}
  .field-group input,.field-group textarea{width:100%;padding:8px 10px;border:1px solid var(--border,#dfe1e2);border-radius:7px;font-size:13px;font-family:inherit;background:var(--panel,#fff);color:var(--text,#1b1b1b);transition:border-color .15s}
  .field-group input:focus,.field-group textarea:focus{outline:none;border-color:var(--accent,#005ea2)}
  .field-group textarea{font-family:"JetBrains Mono","Fira Code",monospace;font-size:11px;resize:vertical;min-height:90px}
  .field-hint{font-size:11px;color:var(--muted,#71767a);margin-top:2px}
  .actions{margin-top:18px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  button{cursor:pointer;border:1px solid var(--border,#dfe1e2);border-radius:7px;padding:7px 16px;font-size:12px;font-weight:600;font-family:inherit;background:var(--panel,#fff);color:var(--text,#1b1b1b);transition:all .15s}
  button:hover{background:var(--raised,#f8f9fa);border-color:var(--accent,#005ea2)}
  .btn-primary{background:var(--accent,#005ea2);color:#fff;border-color:var(--accent,#005ea2)}
  .btn-primary:hover{background:#004680;border-color:#004680}
  .btn-ping{background:#f0f9ff;color:#0369a1;border-color:#bae6fd}
  .btn-ping:hover{background:#e0f2fe}
  .ping-result{font-size:12px;font-weight:600}
  .ping-ok{color:#15803d}
  .ping-fail{color:#b91c1c}
  .notice{padding:10px 14px;border-radius:7px;font-size:12px;margin-top:12px;border:1px solid}
  .notice.success{background:#dcfce7;border-color:#86efac;color:#15803d}
  .notice.error{background:#fee2e2;border-color:#fca5a5;color:#b91c1c}
  #form-result{display:none}
  .page-header{margin-bottom:24px}
  .page-header .breadcrumb{font-size:12px;color:var(--muted,#71767a);margin-bottom:8px}
  .page-header .breadcrumb a{color:var(--accent,#005ea2);text-decoration:none}
  .page-header .breadcrumb a:hover{text-decoration:underline}
</style>
</head>
<body>
<div class="wrap">
  <div class="page-header">
    <div class="breadcrumb"><a href="/admin">Command Center</a> › Treasury</div>
    <h1>🏦 Treasury Connection</h1>
    <p class="sub">Configure the external treasury API endpoint, authentication keys, and verify connectivity.</p>
  </div>

  ${currentValues}

  <div class="form-section card">
    <div class="form-title">${configured ? "Update Connection" : "Configure Connection"}</div>
    <form id="conn-form" onsubmit="saveConnection(event)">
      <div class="fields">
        <div class="field-group">
          <label for="endpointUrl">Server Endpoint URL *</label>
          <input id="endpointUrl" name="endpointUrl" type="url" required placeholder="https://treasury.yourbank.com/api"
            value="${configured ? escapeHtml(conn!.endpointUrl) : ""}" autocomplete="off" spellcheck="false"/>
          <span class="field-hint">Must be HTTPS. Base URL only — do not include paths.</span>
        </div>
        <div class="field-group">
          <label for="apiKey">API Key *</label>
          <input id="apiKey" name="apiKey" type="password" required placeholder="${configured ? "Enter new value to rotate" : "Your API key (min 8 chars)"}"
            autocomplete="new-password" spellcheck="false"/>
          <span class="field-hint">${configured ? "Leave blank to keep the current API key." : "Issued by your treasury provider."}</span>
        </div>
        <div class="field-group">
          <label for="secretKey">Secret Key *</label>
          <input id="secretKey" name="secretKey" type="password" required placeholder="${configured ? "Enter new value to rotate" : "Your HMAC signing secret (min 16 chars)"}"
            autocomplete="new-password" spellcheck="false"/>
          <span class="field-hint">${configured ? "Leave blank to keep the current secret key." : "Used to sign outgoing requests."}</span>
        </div>
        <div class="field-group" style="grid-column:1/-1">
          <label for="publicKey">Public Key (PEM) — optional</label>
          <textarea id="publicKey" name="publicKey" placeholder="-----BEGIN PUBLIC KEY-----&#10;…&#10;-----END PUBLIC KEY-----"
            spellcheck="false">${configured && conn!.publicKey ? escapeHtml(conn!.publicKey) : ""}</textarea>
          <span class="field-hint">RSA or EC public key used to verify signed responses from the treasury server. Leave blank if not required.</span>
        </div>
      </div>
      <div class="actions">
        <button type="submit" class="btn-primary" id="save-btn">💾 Save Configuration</button>
        <span id="form-result"></span>
      </div>
    </form>
  </div>
</div>

<script>
async function saveConnection(e) {
  e.preventDefault();
  const btn = document.getElementById('save-btn');
  const result = document.getElementById('form-result');
  btn.disabled = true;
  btn.textContent = 'Saving…';
  result.style.display = 'none';

  const form = e.target;
  const body = {
    endpointUrl: form.endpointUrl.value.trim(),
    apiKey:      form.apiKey.value,
    secretKey:   form.secretKey.value,
    publicKey:   form.publicKey.value.trim() || undefined,
  };

  // If rotating: only send fields that were filled
  if (!body.apiKey) delete body.apiKey;
  if (!body.secretKey) delete body.secretKey;

  try {
    const token = document.cookie.match(/ps_admin_token=([^;]+)/)?.[1]
      || localStorage.getItem('ps_admin_token') || '';
    const res = await fetch('/treasury/connection', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (res.ok) {
      result.className = 'notice success';
      result.textContent = '✓ Treasury connection saved successfully.';
      result.style.display = 'block';
      setTimeout(() => location.reload(), 1200);
    } else {
      result.className = 'notice error';
      result.textContent = '✗ ' + (data?.error?.message || data?.message || 'Save failed');
      result.style.display = 'block';
    }
  } catch (err) {
    result.className = 'notice error';
    result.textContent = '✗ Network error — ' + err.message;
    result.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.textContent = '💾 Save Configuration';
  }
}

async function pingConnection() {
  const el = document.getElementById('ping-result');
  el.className = 'ping-result';
  el.textContent = 'Testing…';
  try {
    const token = document.cookie.match(/ps_admin_token=([^;]+)/)?.[1]
      || localStorage.getItem('ps_admin_token') || '';
    const res = await fetch('/treasury/connection/ping', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token },
    });
    const d = await res.json();
    const data = d?.data ?? d;
    if (data?.reachable) {
      el.className = 'ping-result ping-ok';
      el.textContent = '✓ Reachable · ' + data.latencyMs + 'ms (HTTP ' + data.statusCode + ')';
    } else {
      el.className = 'ping-result ping-fail';
      el.textContent = '✗ Unreachable · ' + (data?.error || 'No response');
    }
  } catch(err) {
    el.className = 'ping-result ping-fail';
    el.textContent = '✗ Error · ' + err.message;
  }
}
</script>
</body>
</html>`;

  return enhanceAdminHtml(html);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
