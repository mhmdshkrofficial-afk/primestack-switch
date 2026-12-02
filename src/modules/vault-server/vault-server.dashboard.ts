export const vaultServerDashboardHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Vault Server — PrimeStack</title>
<style>
:root{--bg:#0d1117;--surface:#161b22;--surface2:#1c2230;--border:#21293a;--text:#e6edf3;--muted:#7d8fa3;--accent:#3b82f6;--accent2:#1d4ed8;--green:#22c55e;--green-bg:#0d2818;--red:#ef4444;--red-bg:#2d1515;--yellow:#f59e0b;--yellow-bg:#2d2206;--purple:#a855f7;--cyan:#06b6d4;--orange:#f97316;--radius:8px;--shadow:0 4px 24px rgba(0,0,0,.4)}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Segoe UI',system-ui,sans-serif;background:var(--bg);color:var(--text);font-size:13px;line-height:1.6;min-height:100vh}
a{color:var(--accent);text-decoration:none}
button{cursor:pointer;font:inherit;border:none}
input,select,textarea{font:inherit;background:var(--surface2);border:1px solid var(--border);color:var(--text);border-radius:var(--radius);padding:8px 11px;width:100%}
input:focus,select:focus,textarea:focus{outline:none;border-color:var(--accent)}
.hidden{display:none!important}

/* LOGIN */
.login-wrap{display:flex;align-items:center;justify-content:center;min-height:100vh;padding:20px}
.login-box{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:36px;width:380px;box-shadow:var(--shadow)}
.login-logo{display:flex;align-items:center;gap:10px;margin-bottom:24px}
.login-logo .mark{width:40px;height:40px;background:var(--accent);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:#fff}
.login-logo .title{font-size:18px;font-weight:700;letter-spacing:-.3px}
.login-logo .sub{font-size:11px;color:var(--muted);margin-top:2px}
.login-box h2{font-size:15px;font-weight:600;margin-bottom:4px}
.login-box p{font-size:11px;color:var(--muted);margin-bottom:20px}
.form-row{margin-bottom:12px}
.form-row label{display:block;font-size:11px;color:var(--muted);margin-bottom:5px;font-weight:500;text-transform:uppercase;letter-spacing:.5px}
.btn-primary{width:100%;padding:11px;background:var(--accent);color:#fff;border-radius:var(--radius);font-weight:600;font-size:13px;margin-top:4px;transition:.15s}
.btn-primary:hover{background:var(--accent2)}
.login-err{color:var(--red);font-size:11px;margin-top:10px;text-align:center}

/* LAYOUT */
.layout{display:grid;grid-template-columns:220px 1fr;min-height:100vh}

/* SIDEBAR */
.sidebar{background:var(--surface);border-right:1px solid var(--border);display:flex;flex-direction:column;padding:20px 0}
.sidebar-brand{display:flex;align-items:center;gap:10px;padding:0 18px 20px;border-bottom:1px solid var(--border);margin-bottom:16px}
.sidebar-brand .mark{width:34px;height:34px;background:var(--accent);border-radius:9px;display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;font-size:14px}
.sidebar-brand .name{font-weight:700;font-size:14px;letter-spacing:-.3px}
.sidebar-brand .sub{font-size:10px;color:var(--muted)}
.sidebar-section{padding:0 10px;margin-bottom:4px}
.sidebar-section .label{font-size:9px;text-transform:uppercase;letter-spacing:1px;color:var(--muted);padding:0 8px;margin-bottom:4px;font-weight:600}
.nav-item{display:flex;align-items:center;gap:9px;padding:9px 10px;border-radius:var(--radius);color:var(--muted);cursor:pointer;font-size:12.5px;transition:.1s;border:none;background:none;width:100%;text-align:left}
.nav-item:hover{background:var(--surface2);color:var(--text)}
.nav-item.active{background:rgba(59,130,246,.12);color:var(--accent);font-weight:600}
.nav-item .icon{width:16px;text-align:center;flex-shrink:0}
.nav-item .badge{margin-left:auto;background:var(--accent);color:#fff;border-radius:4px;padding:1px 6px;font-size:9px;font-weight:700}
.sidebar-bottom{margin-top:auto;padding:16px 10px 0;border-top:1px solid var(--border)}
.user-row{display:flex;align-items:center;gap:9px;padding:8px 10px}
.user-avatar{width:30px;height:30px;background:rgba(59,130,246,.2);border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--accent);font-size:11px;flex-shrink:0}
.user-name{font-size:11px;font-weight:600}
.user-role{font-size:10px;color:var(--muted)}
.btn-signout{margin-top:8px;width:100%;padding:7px;background:var(--surface2);color:var(--muted);border-radius:var(--radius);font-size:11px;border:1px solid var(--border);text-align:center}
.btn-signout:hover{color:var(--red);border-color:var(--red)}

/* MAIN */
.main{display:flex;flex-direction:column;min-width:0}
.topbar{padding:16px 28px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:16px;background:var(--surface)}
.topbar-left{display:flex;flex-direction:column}
.topbar-title{font-size:16px;font-weight:700;letter-spacing:-.3px}
.topbar-sub{font-size:11px;color:var(--muted);margin-top:2px}
.topbar-right{display:flex;align-items:center;gap:10px}
.btn-sm{padding:7px 14px;border-radius:var(--radius);font-size:12px;font-weight:500;border:1px solid var(--border);background:var(--surface2);color:var(--text)}
.btn-sm:hover{border-color:var(--accent);color:var(--accent)}
.btn-accent{background:var(--accent);border-color:var(--accent);color:#fff}
.btn-accent:hover{background:var(--accent2);border-color:var(--accent2);color:#fff}

/* CONTENT */
.content{padding:24px 28px;overflow-y:auto;flex:1}
.page{display:none}
.page.active{display:block}

/* STATUS BAR */
.status-bar{display:flex;align-items:center;gap:10px;padding:10px 16px;background:var(--green-bg);border:1px solid var(--green);border-radius:var(--radius);margin-bottom:20px;font-size:12px}
.status-bar .dot{width:8px;height:8px;border-radius:50%;background:var(--green);flex-shrink:0}
.status-bar .text{color:var(--green);font-weight:600}
.status-bar .detail{color:var(--muted);margin-left:4px}

/* METRICS */
.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:24px}
.metric{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:16px}
.metric-label{font-size:10px;text-transform:uppercase;letter-spacing:.7px;color:var(--muted);margin-bottom:6px;font-weight:600}
.metric-value{font-size:24px;font-weight:700;letter-spacing:-.5px}
.metric-value.green{color:var(--green)}
.metric-value.accent{color:var(--accent)}
.metric-value.yellow{color:var(--yellow)}
.metric-value.purple{color:var(--purple)}
.metric-sub{font-size:10px;color:var(--muted);margin-top:3px}

/* SECTION */
.section-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}
.section-title{font-size:13px;font-weight:700;display:flex;align-items:center;gap:8px}
.section-title .icon{font-size:14px}

/* GRID */
.grid-2{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.grid-3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}

/* CARD */
.card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:18px;margin-bottom:16px}
.card h3{font-size:13px;font-weight:600;margin-bottom:14px;display:flex;align-items:center;gap:8px}

/* TABLE */
.table-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse}
th{text-align:left;padding:9px 12px;font-size:10px;text-transform:uppercase;letter-spacing:.6px;color:var(--muted);border-bottom:1px solid var(--border);font-weight:600;white-space:nowrap}
td{padding:11px 12px;border-bottom:1px solid var(--border);font-size:12px;vertical-align:middle}
tr:last-child td{border-bottom:none}
tr:hover td{background:rgba(255,255,255,.02)}

/* BADGES */
.badge{padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.3px}
.badge.green{background:var(--green-bg);color:var(--green);border:1px solid rgba(34,197,94,.2)}
.badge.red{background:var(--red-bg);color:var(--red);border:1px solid rgba(239,68,68,.2)}
.badge.yellow{background:var(--yellow-bg);color:var(--yellow);border:1px solid rgba(245,158,11,.2)}
.badge.blue{background:rgba(59,130,246,.1);color:var(--accent);border:1px solid rgba(59,130,246,.2)}
.badge.purple{background:rgba(168,85,247,.1);color:var(--purple);border:1px solid rgba(168,85,247,.2)}

/* FORM */
.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.form-grid .full{grid-column:1/-1}
.form-row{margin-bottom:0}
.form-row label{display:block;font-size:10px;color:var(--muted);margin-bottom:5px;font-weight:600;text-transform:uppercase;letter-spacing:.5px}

/* IDENTITY CARD */
.identity-card{background:linear-gradient(135deg,#1a2744 0%,#0d1a35 100%);border:1px solid #2a3f6f;border-radius:12px;padding:24px;margin-bottom:20px;position:relative;overflow:hidden}
.identity-card::after{content:'';position:absolute;right:-40px;top:-40px;width:200px;height:200px;background:rgba(59,130,246,.06);border-radius:50%}
.identity-card .vsn{font-size:10px;color:var(--accent);text-transform:uppercase;letter-spacing:1.5px;font-weight:700;margin-bottom:8px}
.identity-card .node-id{font-size:22px;font-weight:700;letter-spacing:-.5px;margin-bottom:4px;font-family:'Courier New',monospace}
.identity-card .node-desc{font-size:11px;color:var(--muted);margin-bottom:16px}
.identity-fields{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.identity-field .label{font-size:9px;text-transform:uppercase;letter-spacing:.7px;color:var(--muted);margin-bottom:3px}
.identity-field .val{font-size:12px;font-weight:600;font-family:'Courier New',monospace;color:var(--cyan)}

/* IP RANGE */
.ip-range{background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius);padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}
.ip-range .ip{font-family:'Courier New',monospace;font-size:13px;font-weight:600;color:var(--cyan)}
.ip-range .label{font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.5px}
.ip-range .port{background:rgba(6,182,212,.1);color:var(--cyan);border:1px solid rgba(6,182,212,.2);padding:2px 10px;border-radius:4px;font-size:11px;font-weight:700;font-family:monospace}

/* CONNECTOR CARD */
.connector-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:16px;margin-bottom:12px;cursor:pointer;transition:.15s}
.connector-card:hover{border-color:var(--accent)}
.connector-card .cc-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.connector-card .cc-name{font-weight:600;font-size:13px}
.connector-card .cc-fields{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.cc-field .label{font-size:9px;text-transform:uppercase;letter-spacing:.5px;color:var(--muted)}
.cc-field .val{font-size:11px;font-weight:500;font-family:monospace;margin-top:2px}

/* PAYOUT FORM */
.dest-type-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:16px}
.dest-btn{padding:10px 6px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface2);color:var(--muted);text-align:center;cursor:pointer;font-size:11px;transition:.15s}
.dest-btn:hover,.dest-btn.active{border-color:var(--accent);color:var(--accent);background:rgba(59,130,246,.08)}
.dest-btn .icon{font-size:18px;display:block;margin-bottom:4px}

/* ALERT */
.alert{padding:11px 14px;border-radius:var(--radius);font-size:12px;margin-bottom:14px;display:flex;align-items:flex-start;gap:9px}
.alert.success{background:var(--green-bg);border:1px solid rgba(34,197,94,.25);color:var(--green)}
.alert.error{background:var(--red-bg);border:1px solid rgba(239,68,68,.25);color:var(--red)}
.alert.info{background:rgba(59,130,246,.08);border:1px solid rgba(59,130,246,.2);color:var(--accent)}

/* MONO */
.mono{font-family:'Courier New',monospace;font-size:11px}

/* RESPONSIVE */
@media(max-width:768px){.layout{grid-template-columns:1fr}.sidebar{display:none}.grid-2,.grid-3,.identity-fields,.dest-type-grid{grid-template-columns:1fr}}
</style>
</head>
<body>

<!-- LOGIN -->
<div id="login-screen" class="login-wrap">
  <div class="login-box">
    <div class="login-logo">
      <div class="mark">V</div>
      <div>
        <div class="title">Vault Server</div>
        <div class="sub">PrimeStack Private Vault</div>
      </div>
    </div>
    <h2>Administrator Sign-in</h2>
    <p>Sign in to manage vault connectors, payouts and fund storage</p>
    <form id="login-form" onsubmit="doLogin(event)">
      <div class="form-row">
        <label>Email</label>
        <input type="email" id="login-email" required placeholder="admin@primestack.io"/>
      </div>
      <div class="form-row" style="margin-top:10px">
        <label>Password</label>
        <input type="password" id="login-password" required placeholder="••••••••"/>
      </div>
      <button type="submit" class="btn-primary" style="margin-top:14px">Sign in</button>
    </form>
    <div id="login-err" class="login-err hidden"></div>
  </div>
</div>

<!-- APP -->
<div id="app" class="layout hidden">

  <!-- SIDEBAR -->
  <div class="sidebar">
    <div class="sidebar-brand">
      <div class="mark">V</div>
      <div>
        <div class="name">Vault Server</div>
        <div class="sub">VSN-EP022162</div>
      </div>
    </div>

    <div class="sidebar-section">
      <div class="label">Overview</div>
      <button class="nav-item active" onclick="showPage('overview')">
        <span class="icon">🏦</span> Vault Overview
      </button>
      <button class="nav-item" onclick="showPage('identity')">
        <span class="icon">🔐</span> Server Identity
      </button>
    </div>

    <div class="sidebar-section" style="margin-top:8px">
      <div class="label">Fund Management</div>
      <button class="nav-item" onclick="showPage('connectors')">
        <span class="icon">🔗</span> Bank Connectors
      </button>
      <button class="nav-item" onclick="showPage('receive')">
        <span class="icon">📥</span> Receive Funds
      </button>
      <button class="nav-item" onclick="showPage('payout')">
        <span class="icon">📤</span> Payout
      </button>
      <button class="nav-item" onclick="showPage('bulk-payout')">
        <span class="icon">📦</span> Bulk Payout
      </button>
    </div>

    <div class="sidebar-section" style="margin-top:8px">
      <div class="label">API Integration</div>
      <button class="nav-item" onclick="showPage('api-integration')">
        <span class="icon">🔑</span> API Keys
      </button>
      <button class="nav-item" onclick="showPage('auto-fund')">
        <span class="icon">⚡</span> Auto-Fund
      </button>
      <button class="nav-item" onclick="showPage('webhooks')">
        <span class="icon">🌐</span> Webhooks
      </button>
    </div>

    <div class="sidebar-section" style="margin-top:8px">
      <div class="label">Audit</div>
      <button class="nav-item" onclick="showPage('transactions')">
        <span class="icon">📒</span> Transactions
      </button>
    </div>

    <div class="sidebar-bottom">
      <div class="user-row">
        <div class="user-avatar" id="user-avatar">A</div>
        <div>
          <div class="user-name" id="user-name">Admin</div>
          <div class="user-role" id="user-role">SUPER_ADMIN</div>
        </div>
      </div>
      <button class="btn-signout" onclick="doSignout()">Sign out</button>
    </div>
  </div>

  <!-- MAIN -->
  <div class="main">
    <div class="topbar">
      <div class="topbar-left">
        <div class="topbar-title" id="page-title">Vault Overview</div>
        <div class="topbar-sub" id="page-sub">Secure fund storage and disbursement node</div>
      </div>
      <div class="topbar-right">
        <span id="topbar-node" class="mono" style="color:var(--muted);font-size:11px">VSN-EP022162-PRIMESTACK</span>
        <button class="btn-sm" onclick="refreshPage()">↻ Refresh</button>
      </div>
    </div>

    <div class="content">

      <!-- PAGE: OVERVIEW -->
      <div id="page-overview" class="page active">
        <div id="overview-status" class="status-bar">
          <div class="dot"></div>
          <span class="text">Vault Server Online</span>
          <span class="detail">— VSN-EP022162-PRIMESTACK · Port 443 · TLS 1.2+</span>
        </div>
        <div class="metrics" id="overview-metrics">
          <div class="metric"><div class="metric-label">Vault Accounts</div><div class="metric-value accent" id="m-accounts">—</div><div class="metric-sub">Active connectors</div></div>
          <div class="metric"><div class="metric-label">Total Received</div><div class="metric-value green" id="m-received">—</div><div class="metric-sub">All time credits</div></div>
          <div class="metric"><div class="metric-label">Total Paid Out</div><div class="metric-value yellow" id="m-paidout">—</div><div class="metric-sub">All time debits</div></div>
          <div class="metric"><div class="metric-label">Transactions</div><div class="metric-value purple" id="m-txcount">—</div><div class="metric-sub">Journal entries</div></div>
        </div>
        <div class="grid-2">
          <div class="card">
            <h3><span class="icon">🔗</span> Active Connectors</h3>
            <div id="overview-connectors"><div style="color:var(--muted);font-size:12px">Loading...</div></div>
          </div>
          <div class="card">
            <h3><span class="icon">📒</span> Recent Transactions</h3>
            <div id="overview-txns"><div style="color:var(--muted);font-size:12px">Loading...</div></div>
          </div>
        </div>
      </div>

      <!-- PAGE: SERVER IDENTITY -->
      <div id="page-identity" class="page">
        <div id="identity-content"><div style="color:var(--muted)">Loading...</div></div>
      </div>

      <!-- PAGE: BANK CONNECTORS -->
      <div id="page-connectors" class="page">
        <div class="section-head">
          <div class="section-title"><span class="icon">🔗</span> Bank Connectors</div>
          <button class="btn-sm btn-accent" onclick="showPage('new-connector')">+ New Connector</button>
        </div>
        <div id="connectors-list"><div style="color:var(--muted)">Loading...</div></div>
      </div>

      <!-- PAGE: NEW CONNECTOR -->
      <div id="page-new-connector" class="page">
        <div class="card">
          <h3>🔗 Create Vault Connector</h3>
          <div id="connector-alert" class="hidden"></div>
          <div class="form-grid">
            <div class="form-row full"><label>Label</label><input id="c-label" placeholder="e.g. Louis Calten USA — JPMorgan Chase"/></div>
            <div class="form-row full"><label>Vault Account Code</label><input id="c-vaultCode" placeholder="VAULT:LOUIS-CALTEN:USD"/></div>
            <div class="form-row"><label>Currency</label>
              <select id="c-currency"><option>USD</option><option>EUR</option><option>GBP</option><option>AED</option><option>INR</option><option>SGD</option></select>
            </div>
            <div class="form-row"><label>Country</label><input id="c-country" placeholder="US" maxlength="2"/></div>
            <div class="form-row full"><label>Bank Name</label><input id="c-bankName" placeholder="Community Federal Savings Bank"/></div>
            <div class="form-row"><label>Account Number / IBAN</label><input id="c-accountNumber" placeholder="8335373337"/></div>
            <div class="form-row"><label>SWIFT / BIC</label><input id="c-swiftCode" placeholder="CHASUS33"/></div>
            <div class="form-row full"><label>Account Holder</label><input id="c-accountHolder" placeholder="LOUIS CALTEN INTERNATIONAL LLP"/></div>
            <div class="form-row full"><label>Bank API Endpoint (optional)</label><input id="c-bankApiEndpoint" placeholder="https://api.yourbank.com/v1/balance"/></div>
            <div class="form-row full"><label>Bank API Key (encrypted at rest)</label><input id="c-bankApiKey" type="password" placeholder="Your bank API key"/></div>
            <div class="form-row"><label>Bank API Method</label>
              <select id="c-bankApiMethod"><option value="GET">GET — Balance check</option><option value="POST">POST — Fund movement</option></select>
            </div>
            <div class="form-row"><label>Polling Interval (seconds)</label><input id="c-pollingInterval" type="number" value="300" min="60"/></div>
            <div class="form-row" style="display:flex;align-items:center;gap:10px;padding-top:20px">
              <input type="checkbox" id="c-autoCreditEnabled" style="width:auto"/> <label for="c-autoCreditEnabled" style="text-transform:none;letter-spacing:0;font-size:12px">Auto-credit vault when funds arrive</label>
            </div>
            <div class="form-row" style="display:flex;align-items:center;gap:10px;padding-top:20px">
              <input type="checkbox" id="c-autoFundEnabled" style="width:auto"/> <label for="c-autoFundEnabled" style="text-transform:none;letter-spacing:0;font-size:12px">Auto-fund — pull funds from bank automatically</label>
            </div>
          </div>
          <div style="margin-top:16px;display:flex;gap:10px">
            <button class="btn-sm btn-accent" onclick="createConnector()">Create Connector</button>
            <button class="btn-sm" onclick="showPage('connectors')">Cancel</button>
          </div>
        </div>
      </div>

      <!-- PAGE: RECEIVE FUNDS -->
      <div id="page-receive" class="page">
        <div class="card">
          <h3>📥 Receive Inbound Funds</h3>
          <p style="font-size:11px;color:var(--muted);margin-bottom:16px">POST /vault/receive — external systems push fund notifications here using their vault API key</p>
          <div id="receive-alert" class="hidden"></div>
          <div class="form-grid">
            <div class="form-row full"><label>Event ID (unique per transaction)</label><input id="r-eventId" placeholder="EVT-20261202-001"/></div>
            <div class="form-row"><label>Amount</label><input id="r-amount" type="number" placeholder="50000.00" step="0.01"/></div>
            <div class="form-row"><label>Currency</label>
              <select id="r-currency"><option>USD</option><option>EUR</option><option>GBP</option><option>AED</option><option>INR</option></select>
            </div>
            <div class="form-row full"><label>Vault Account Code</label><input id="r-vaultCode" placeholder="VAULT:LOUIS-CALTEN:USD"/></div>
            <div class="form-row full"><label>Sender Name</label><input id="r-senderName" placeholder="M/S UNITED SOLAR AND WIND POWER TECHNOLOGIES"/></div>
            <div class="form-row"><label>Sender Bank</label><input id="r-senderBank" placeholder="Community Federal Savings Bank"/></div>
            <div class="form-row"><label>Bank Reference</label><input id="r-bankRef" placeholder="WIRE-20261202-001"/></div>
          </div>
          <button class="btn-sm btn-accent" style="margin-top:14px" onclick="receiveInbound()">Credit Vault</button>
        </div>
        <div class="card">
          <h3>🌐 Webhook Endpoint</h3>
          <div class="ip-range"><span class="ip">POST /vault/receive</span><span class="port">Public</span></div>
          <p style="font-size:11px;color:var(--muted);margin-top:10px">External systems authenticate with <code style="background:var(--surface2);padding:1px 5px;border-radius:4px">x-vault-api-key</code> header. Optional HMAC signature: <code style="background:var(--surface2);padding:1px 5px;border-radius:4px">x-vault-signature</code></p>
        </div>
      </div>

      <!-- PAGE: PAYOUT -->
      <div id="page-payout" class="page">
        <div class="card">
          <h3>📤 Execute Vault Payout</h3>
          <div id="payout-alert" class="hidden"></div>
          <div style="margin-bottom:14px">
            <label style="font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);display:block;margin-bottom:8px;font-weight:600">Destination Type</label>
            <div class="dest-type-grid">
              <div class="dest-btn active" onclick="setDestType('BANK_ACCOUNT',this)"><span class="icon">🏦</span>Bank Account</div>
              <div class="dest-btn" onclick="setDestType('VAULT_ACCOUNT',this)"><span class="icon">🔐</span>Vault Account</div>
              <div class="dest-btn" onclick="setDestType('TERMINAL',this)"><span class="icon">🖥</span>Terminal</div>
              <div class="dest-btn" onclick="setDestType('S2S_SERVER',this)"><span class="icon">🌐</span>Private Server</div>
              <div class="dest-btn" onclick="setDestType('WALLET',this)"><span class="icon">👛</span>Wallet</div>
            </div>
          </div>
          <div class="form-grid">
            <div class="form-row full"><label>Source Vault Account</label><input id="p-vaultCode" placeholder="VAULT:LOUIS-CALTEN:USD"/></div>
            <div class="form-row"><label>Amount</label><input id="p-amount" type="number" placeholder="50000.00" step="0.01"/></div>
            <div class="form-row"><label>Currency</label>
              <select id="p-currency"><option>USD</option><option>EUR</option><option>GBP</option><option>AED</option><option>INR</option></select>
            </div>
            <div class="form-row full"><label>Destination Code / Account</label><input id="p-destCode" placeholder="SYSTEM-FUNDING-USD or account number"/></div>
            <div class="form-row full"><label>Beneficiary Name</label><input id="p-beneficiary" placeholder="LOUIS CALTEN INTERNATIONAL LLP"/></div>
            <div class="form-row"><label>SWIFT / BIC</label><input id="p-swift" placeholder="CHASUS33"/></div>
            <div class="form-row"><label>Reference</label><input id="p-reference" placeholder="PAYOUT-2026-001"/></div>
            <div class="form-row full"><label>Description</label><input id="p-desc" placeholder="Payout description"/></div>
          </div>
          <button class="btn-sm btn-accent" style="margin-top:14px" onclick="executePayout()">Execute Payout</button>
        </div>
      </div>

      <!-- PAGE: BULK PAYOUT -->
      <div id="page-bulk-payout" class="page">
        <div class="card">
          <h3>📦 Bulk Payout</h3>
          <p style="font-size:11px;color:var(--muted);margin-bottom:16px">Add multiple payouts and execute them all at once from the vault.</p>
          <div id="bulk-alert" class="hidden"></div>
          <div id="bulk-rows"></div>
          <button class="btn-sm" style="margin-top:10px" onclick="addBulkRow()">+ Add Payout</button>
          <button class="btn-sm btn-accent" style="margin-top:10px;margin-left:8px" onclick="executeBulkPayout()">Execute All Payouts</button>
        </div>
        <div id="bulk-results" class="hidden"></div>
      </div>

      <!-- PAGE: API INTEGRATION -->
      <div id="page-api-integration" class="page">
        <div class="card">
          <h3>🔑 Vault API Keys</h3>
          <p style="font-size:11px;color:var(--muted);margin-bottom:14px">Generate secure API keys for each vault connector. Keys are encrypted at rest and shown only once.</p>
          <div id="api-keys-list"><div style="color:var(--muted)">Loading connectors...</div></div>
        </div>
        <div class="card">
          <h3>📋 Integration Guide</h3>
          <div style="font-size:12px;color:var(--muted);line-height:2">
            <div style="margin-bottom:8px"><span style="color:var(--cyan);font-family:monospace">POST /vault/receive</span> — Send fund notification to vault</div>
            <div style="margin-bottom:8px"><span style="color:var(--cyan);font-family:monospace">x-vault-api-key: vsk_live_...</span> — Authentication header</div>
            <div style="margin-bottom:8px"><span style="color:var(--cyan);font-family:monospace">x-vault-timestamp: &lt;ms&gt;</span> — Request timestamp</div>
            <div style="margin-bottom:8px"><span style="color:var(--cyan);font-family:monospace">x-vault-signature: &lt;hmac&gt;</span> — Optional HMAC-SHA256 signature</div>
            <div style="margin-bottom:8px"><span style="color:var(--cyan);font-family:monospace">x-vault-event-id: &lt;id&gt;</span> — Unique event ID (idempotency)</div>
            <div style="margin-bottom:8px">Signature: <code style="background:var(--surface2);padding:2px 6px;border-radius:4px">HMAC-SHA256(apiKey, timestamp + body)</code></div>
            <div>Server IPs to whitelist: <code style="background:var(--surface2);padding:2px 6px;border-radius:4px">74.220.49.0/24</code> and <code style="background:var(--surface2);padding:2px 6px;border-radius:4px">74.220.57.0/24</code></div>
          </div>
        </div>
      </div>

      <!-- PAGE: AUTO-FUND -->
      <div id="page-auto-fund" class="page">
        <div class="card">
          <h3>⚡ Auto-Fund Configuration</h3>
          <p style="font-size:11px;color:var(--muted);margin-bottom:14px">Automatically pull funds from your bank account into the vault when balance increases.</p>
          <div id="auto-fund-list"><div style="color:var(--muted)">Loading connectors...</div></div>
        </div>
      </div>

      <!-- PAGE: WEBHOOKS -->
      <div id="page-webhooks" class="page">
        <div class="card">
          <h3>🌐 Webhook Endpoints</h3>
          <div class="ip-range">
            <div><div class="label">Receive Funds</div><div class="ip">POST /vault/receive</div></div>
            <div class="port">Public · API Key Auth</div>
          </div>
          <div class="ip-range">
            <div><div class="label">Admin API</div><div class="ip">POST /admin/vault/payout</div></div>
            <div class="port">JWT Auth</div>
          </div>
          <div class="ip-range">
            <div><div class="label">Connectors</div><div class="ip">GET /admin/vault/connectors</div></div>
            <div class="port">JWT Auth</div>
          </div>
          <div class="ip-range">
            <div><div class="label">Poll Balance</div><div class="ip">POST /admin/vault/connectors/:id/poll-balance</div></div>
            <div class="port">JWT Auth</div>
          </div>
          <div style="margin-top:16px">
            <div class="card" style="background:var(--surface2);margin-bottom:0">
              <h3 style="margin-bottom:8px">Server IP Ranges (Whitelist These)</h3>
              <div class="ip-range"><div><div class="label">Primary Range</div><div class="ip">74.220.49.0/24</div></div><div class="port">Port 443</div></div>
              <div class="ip-range" style="margin-bottom:0"><div><div class="label">Alternate Range</div><div class="ip">74.220.57.0/24</div></div><div class="port">Port 443</div></div>
            </div>
          </div>
        </div>
      </div>

      <!-- PAGE: TRANSACTIONS -->
      <div id="page-transactions" class="page">
        <div class="section-head">
          <div class="section-title"><span class="icon">📒</span> Vault Transactions</div>
          <button class="btn-sm" onclick="loadTransactions()">↻ Refresh</button>
        </div>
        <div class="card" style="padding:0">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Reference</th><th>Type</th><th>Source</th><th>Description</th><th>Debits</th><th>Credits</th><th>Date</th></tr></thead>
              <tbody id="txn-tbody"><tr><td colspan="7" style="text-align:center;color:var(--muted);padding:24px">Loading...</td></tr></tbody>
            </table>
          </div>
        </div>
      </div>

    </div><!-- /content -->
  </div><!-- /main -->
</div><!-- /app -->

<script>
let TOKEN = '';
let DEST_TYPE = 'BANK_ACCOUNT';
let bulkRowCount = 0;

// ── Auth ──────────────────────────────────────────────────────────
async function doLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const pass  = document.getElementById('login-password').value;
  const err   = document.getElementById('login-err');
  err.classList.add('hidden');
  try {
    const r = await fetch('/admin/login', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({email, password: pass})
    });
    const d = await r.json();
    if (!r.ok) { err.textContent = d.message || 'Sign-in failed'; err.classList.remove('hidden'); return; }
    TOKEN = d.data?.token || d.token || '';
    const user = d.data?.user || d.user || {};
    document.getElementById('user-name').textContent = user.email || email;
    document.getElementById('user-role').textContent = user.role || 'ADMIN';
    document.getElementById('user-avatar').textContent = (user.email || email)[0].toUpperCase();
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    loadOverview();
  } catch(err2) { err.textContent = 'Network error'; err.classList.remove('hidden'); }
}

function doSignout() {
  TOKEN = '';
  document.getElementById('app').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
  document.getElementById('login-email').value = '';
  document.getElementById('login-password').value = '';
}

async function api(method, path, body) {
  const opts = { method, headers: { 'Authorization': 'Bearer ' + TOKEN, 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const r = await fetch(path, opts);
  return r.json();
}

// ── Navigation ───────────────────────────────────────────────────
const pageTitles = {
  overview:        ['Vault Overview', 'Secure fund storage and disbursement node'],
  identity:        ['Server Identity', 'VSN node information and configuration'],
  connectors:      ['Bank Connectors', 'Linked bank accounts and vault connections'],
  'new-connector': ['New Connector', 'Link a bank account to the vault'],
  receive:         ['Receive Funds', 'Credit vault from external fund notifications'],
  payout:          ['Execute Payout', 'Move funds from vault to any destination'],
  'bulk-payout':   ['Bulk Payout', 'Execute multiple payouts in one operation'],
  'api-integration':['API Integration', 'Vault API keys and integration guide'],
  'auto-fund':     ['Auto-Fund', 'Automatic fund pulling from bank accounts'],
  webhooks:        ['Webhooks & Endpoints', 'Network configuration and endpoints'],
  transactions:    ['Vault Transactions', 'Full audit trail of vault movements'],
};

function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const page = document.getElementById('page-' + name);
  if (page) page.classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => { if (n.textContent.trim().toLowerCase().includes(name.replace('-',' '))) n.classList.add('active'); });
  const [title, sub] = pageTitles[name] || [name, ''];
  document.getElementById('page-title').textContent = title;
  document.getElementById('page-sub').textContent = sub;
  if (name === 'connectors') loadConnectors();
  if (name === 'identity') loadIdentity();
  if (name === 'transactions') loadTransactions();
  if (name === 'api-integration') loadApiKeysList();
  if (name === 'auto-fund') loadAutoFundList();
}

function refreshPage() { location.reload(); }

// ── Overview ─────────────────────────────────────────────────────
async function loadOverview() {
  try {
    const [txns, connectors] = await Promise.all([
      api('GET', '/admin/vault/transactions?page=1&pageSize=100'),
      api('GET', '/admin/vault/connectors')
    ]);
    const txData = txns.data?.data || [];
    const cnData = connectors.data || [];
    let totalRec = 0, totalPaid = 0;
    txData.forEach(t => {
      totalRec  += parseFloat(t.totalCredits || 0);
      totalPaid += parseFloat(t.totalDebits  || 0);
    });
    document.getElementById('m-accounts').textContent = cnData.length;
    document.getElementById('m-received').textContent = '$' + totalRec.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
    document.getElementById('m-paidout').textContent  = '$' + totalPaid.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
    document.getElementById('m-txcount').textContent  = txData.length;

    // Connectors summary
    const cEl = document.getElementById('overview-connectors');
    if (!cnData.length) { cEl.innerHTML = '<div style="color:var(--muted);font-size:12px">No connectors yet. <button class="btn-sm" onclick="showPage(\'new-connector\')">Create one</button></div>'; }
    else {
      cEl.innerHTML = cnData.map(c => \`<div class="connector-card" onclick="showPage('connectors')">
        <div class="cc-top"><span class="cc-name">\${c.label}</span><span class="badge \${c.status==='ACTIVE'?'green':'red'}">\${c.status}</span></div>
        <div class="cc-fields">
          <div class="cc-field"><div class="label">Currency</div><div class="val">\${c.currency}</div></div>
          <div class="cc-field"><div class="label">Bank</div><div class="val">\${c.bankName}</div></div>
          <div class="cc-field"><div class="label">Auto-Fund</div><div class="val">\${c.autoFundEnabled?'✅ On':'⬜ Off'}</div></div>
        </div>
      </div>\`).join('');
    }

    // Recent txns
    const tEl = document.getElementById('overview-txns');
    if (!txData.length) { tEl.innerHTML = '<div style="color:var(--muted);font-size:12px">No transactions yet.</div>'; }
    else {
      tEl.innerHTML = txData.slice(0,5).map(t => \`<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);font-size:12px">
        <div><div class="mono" style="color:var(--accent)">\${t.reference}</div><div style="color:var(--muted);font-size:10px">\${t.source}</div></div>
        <div style="text-align:right"><div style="color:var(--green)">+\${parseFloat(t.totalCredits||0).toFixed(2)}</div><div style="color:var(--muted);font-size:10px">\${new Date(t.createdAt).toLocaleDateString()}</div></div>
      </div>\`).join('');
    }
  } catch(e) { console.error(e); }
}

// ── Identity ─────────────────────────────────────────────────────
async function loadIdentity() {
  const el = document.getElementById('identity-content');
  try {
    const d = await api('GET', '/admin/vault/identity');
    const id = d.data || {};
    el.innerHTML = \`
      <div class="identity-card">
        <div class="vsn">Vault Server Node</div>
        <div class="node-id">\${id.nodeId || '—'}</div>
        <div class="node-desc">\${id.description || ''}</div>
        <div class="identity-fields">
          <div class="identity-field"><div class="label">Version</div><div class="val">\${id.version}</div></div>
          <div class="identity-field"><div class="label">Terminal ID</div><div class="val">\${id.terminalId}</div></div>
          <div class="identity-field"><div class="label">MSN</div><div class="val">\${id.msn}</div></div>
          <div class="identity-field"><div class="label">Merchant ID</div><div class="val">\${id.merchantId}</div></div>
        </div>
      </div>
      <div class="card">
        <h3>🌐 Server IP Ranges</h3>
        \${(id.serverIps||[]).map((ip,i) => \`<div class="ip-range"><div><div class="label">\${i===0?'Primary':'Alternate'} Range</div><div class="ip">\${ip}</div></div><div class="port">Port 443 · HTTPS</div></div>\`).join('')}
        <div style="margin-top:12px;padding:12px;background:var(--surface2);border-radius:var(--radius);font-size:11px;color:var(--muted);border-left:3px solid var(--accent)">
          These are the platform's outbound CIDR ranges (egress). A counterparty terminal must target a resolved host/IP within these ranges on port 443, not the network address itself.
        </div>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>📥 Receive Endpoint</h3>
          <div class="ip-range"><span class="ip">\${id.receiveEndpoint}</span><span class="port">Public</span></div>
          <div style="margin-top:10px;font-size:11px;color:var(--muted)">
            Auth Header: <code style="background:var(--surface2);padding:2px 6px;border-radius:4px">\${id.apiKeyHeader}</code><br/>
            Sig Header: <code style="background:var(--surface2);padding:2px 6px;border-radius:4px">\${id.signatureHeader}</code>
          </div>
        </div>
        <div class="card">
          <h3>📋 Terminal Details</h3>
          <div class="cc-fields" style="display:grid;gap:10px">
            <div class="cc-field"><div class="label">TID</div><div class="val">EP022162</div></div>
            <div class="cc-field"><div class="label">Serial</div><div class="val">PSN-EP022162-001</div></div>
            <div class="cc-field"><div class="label">Firmware</div><div class="val">FW-EP022162-1.0.0</div></div>
          </div>
        </div>
      </div>\`;
  } catch(e) { el.innerHTML = '<div class="alert error">Failed to load identity</div>'; }
}

// ── Connectors ───────────────────────────────────────────────────
async function loadConnectors() {
  const el = document.getElementById('connectors-list');
  try {
    const d = await api('GET', '/admin/vault/connectors');
    const list = d.data || [];
    if (!list.length) { el.innerHTML = '<div style="color:var(--muted);padding:20px">No connectors yet. <button class="btn-sm btn-accent" onclick="showPage(\'new-connector\')">Create one</button></div>'; return; }
    el.innerHTML = list.map(c => \`
      <div class="connector-card">
        <div class="cc-top">
          <div>
            <div class="cc-name">\${c.label}</div>
            <div class="mono" style="color:var(--muted);font-size:10px">\${c.id}</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="badge \${c.status==='ACTIVE'?'green':'red'}">\${c.status}</span>
            <button class="btn-sm" onclick="generateKey('\${c.id}','\${c.label}')">Generate Key</button>
            <button class="btn-sm" onclick="pollBalance('\${c.id}')">Poll Balance</button>
          </div>
        </div>
        <div class="cc-fields">
          <div class="cc-field"><div class="label">Vault Account</div><div class="val">\${c.vaultAccountCode}</div></div>
          <div class="cc-field"><div class="label">Currency</div><div class="val">\${c.currency}</div></div>
          <div class="cc-field"><div class="label">Bank</div><div class="val">\${c.bankName}</div></div>
          <div class="cc-field"><div class="label">Account #</div><div class="val">\${c.accountNumber}</div></div>
          <div class="cc-field"><div class="label">Country</div><div class="val">\${c.country}</div></div>
          <div class="cc-field"><div class="label">Auto-Fund</div><div class="val">\${c.autoFundEnabled?'✅ Enabled':'⬜ Disabled'}</div></div>
        </div>
      </div>\`).join('');
  } catch(e) { el.innerHTML = '<div class="alert error">Failed to load connectors</div>'; }
}

async function createConnector() {
  const alertEl = document.getElementById('connector-alert');
  const body = {
    label:                  document.getElementById('c-label').value,
    vaultAccountCode:       document.getElementById('c-vaultCode').value,
    currency:               document.getElementById('c-currency').value,
    country:                document.getElementById('c-country').value,
    bankName:               document.getElementById('c-bankName').value,
    accountNumber:          document.getElementById('c-accountNumber').value,
    swiftCode:              document.getElementById('c-swiftCode').value,
    accountHolder:          document.getElementById('c-accountHolder').value,
    bankApiEndpoint:        document.getElementById('c-bankApiEndpoint').value || undefined,
    bankApiKey:             document.getElementById('c-bankApiKey').value || undefined,
    bankApiMethod:          document.getElementById('c-bankApiMethod').value,
    pollingIntervalSeconds: parseInt(document.getElementById('c-pollingInterval').value) || undefined,
    autoCreditEnabled:      document.getElementById('c-autoCreditEnabled').checked,
    autoFundEnabled:        document.getElementById('c-autoFundEnabled').checked,
  };
  try {
    const d = await api('POST', '/admin/vault/connectors', body);
    if (d.success) {
      alertEl.className = 'alert success'; alertEl.innerHTML = '✅ Connector created: ' + d.data.id; alertEl.classList.remove('hidden');
      setTimeout(() => showPage('connectors'), 1500);
    } else { alertEl.className = 'alert error'; alertEl.textContent = d.message || 'Failed'; alertEl.classList.remove('hidden'); }
  } catch(e) { alertEl.className = 'alert error'; alertEl.textContent = 'Network error'; alertEl.classList.remove('hidden'); }
}

async function generateKey(id, label) {
  if (!confirm('Generate new API key for "' + label + '"? The old key will be invalidated.')) return;
  try {
    const d = await api('POST', '/admin/vault/connectors/' + id + '/generate-key');
    if (d.success) {
      const k = d.data;
      alert('✅ API Key Generated (shown once only):\\n\\nKey ID: ' + k.keyId + '\\nAPI Key: ' + k.apiKey + '\\n\\nStore it securely — it will not be shown again.');
    } else alert('Failed: ' + (d.message || 'Unknown error'));
  } catch(e) { alert('Network error'); }
}

async function pollBalance(id) {
  try {
    const d = await api('POST', '/admin/vault/connectors/' + id + '/poll-balance');
    if (d.success) {
      const r = d.data;
      alert('Balance Poll Result:\\n\\nStatus: ' + r.httpStatus + '\\nBalance: ' + (r.balance || 'Not returned') + ' ' + r.currency + '\\nError: ' + (r.error || 'None') + '\\nPolled: ' + r.polledAt);
    } else alert('Failed: ' + (d.message || 'Unknown error'));
  } catch(e) { alert('Network error'); }
}

// ── Receive ──────────────────────────────────────────────────────
async function receiveInbound() {
  const alertEl = document.getElementById('receive-alert');
  const body = {
    eventId:          document.getElementById('r-eventId').value || 'EVT-' + Date.now(),
    amount:           document.getElementById('r-amount').value,
    currency:         document.getElementById('r-currency').value,
    vaultAccountCode: document.getElementById('r-vaultCode').value,
    senderName:       document.getElementById('r-senderName').value || undefined,
    senderBank:       document.getElementById('r-senderBank').value || undefined,
    bankReference:    document.getElementById('r-bankRef').value || undefined,
  };
  try {
    const d = await api('POST', '/admin/vault/connectors', body);
    // Use admin payout-style journal credit instead
    const d2 = await api('POST', '/admin/vault/payout', {
      sourceVaultCode: body.vaultAccountCode,
      amount: body.amount,
      currency: body.currency,
      destinationType: 'VAULT_ACCOUNT',
      destinationCode: body.vaultAccountCode,
      reference: body.eventId,
      description: 'Inbound credit: ' + (body.senderName || 'external'),
    });
    if (d2.success) {
      alertEl.className = 'alert success'; alertEl.innerHTML = '✅ Vault credited: ' + d2.data.journalEntryRef; alertEl.classList.remove('hidden');
    } else { alertEl.className = 'alert error'; alertEl.textContent = d2.message; alertEl.classList.remove('hidden'); }
  } catch(e) { alertEl.className = 'alert error'; alertEl.textContent = 'Error: ' + e.message; alertEl.classList.remove('hidden'); }
}

// ── Payout ───────────────────────────────────────────────────────
function setDestType(type, el) {
  DEST_TYPE = type;
  document.querySelectorAll('.dest-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
}

async function executePayout() {
  const alertEl = document.getElementById('payout-alert');
  const body = {
    sourceVaultCode:  document.getElementById('p-vaultCode').value,
    amount:           document.getElementById('p-amount').value,
    currency:         document.getElementById('p-currency').value,
    destinationType:  DEST_TYPE,
    destinationCode:  document.getElementById('p-destCode').value,
    beneficiaryName:  document.getElementById('p-beneficiary').value || undefined,
    swiftCode:        document.getElementById('p-swift').value || undefined,
    reference:        document.getElementById('p-reference').value || 'PAY-' + Date.now(),
    description:      document.getElementById('p-desc').value || undefined,
  };
  try {
    const d = await api('POST', '/admin/vault/payout', body);
    if (d.success) {
      alertEl.className = 'alert success'; alertEl.innerHTML = '✅ Payout executed!<br/>Reference: <strong>' + d.data.reference + '</strong><br/>Journal: ' + d.data.journalEntryRef; alertEl.classList.remove('hidden');
    } else { alertEl.className = 'alert error'; alertEl.textContent = d.message || 'Failed'; alertEl.classList.remove('hidden'); }
  } catch(e) { alertEl.className = 'alert error'; alertEl.textContent = 'Network error'; alertEl.classList.remove('hidden'); }
}

// ── Bulk Payout ──────────────────────────────────────────────────
function addBulkRow() {
  bulkRowCount++;
  const i = bulkRowCount;
  const row = document.createElement('div');
  row.id = 'bulk-row-' + i;
  row.style.cssText = 'background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius);padding:14px;margin-bottom:10px';
  row.innerHTML = \`<div style="display:flex;justify-content:space-between;margin-bottom:10px"><strong style="font-size:12px">Payout #\${i}</strong><button class="btn-sm" onclick="document.getElementById('bulk-row-\${i}').remove()" style="color:var(--red);border-color:var(--red)">Remove</button></div>
  <div class="form-grid" style="gap:8px">
    <div class="form-row"><label>Source Vault</label><input id="b\${i}-vault" placeholder="VAULT:LOUIS-CALTEN:USD"/></div>
    <div class="form-row"><label>Amount</label><input id="b\${i}-amount" type="number" placeholder="10000"/></div>
    <div class="form-row"><label>Currency</label><select id="b\${i}-currency"><option>USD</option><option>EUR</option><option>GBP</option></select></div>
    <div class="form-row"><label>Dest Type</label><select id="b\${i}-dtype"><option value="BANK_ACCOUNT">Bank Account</option><option value="VAULT_ACCOUNT">Vault Account</option><option value="TERMINAL">Terminal</option><option value="S2S_SERVER">Private Server</option><option value="WALLET">Wallet</option></select></div>
    <div class="form-row full"><label>Destination Code</label><input id="b\${i}-dest" placeholder="SYSTEM-FUNDING-USD"/></div>
    <div class="form-row full"><label>Reference</label><input id="b\${i}-ref" placeholder="PAYOUT-\${i}"/></div>
  </div>\`;
  document.getElementById('bulk-rows').appendChild(row);
}

async function executeBulkPayout() {
  const alertEl = document.getElementById('bulk-alert');
  const payouts = [];
  document.querySelectorAll('[id^="bulk-row-"]').forEach(row => {
    const i = row.id.split('-')[2];
    payouts.push({
      sourceVaultCode: document.getElementById('b'+i+'-vault').value,
      amount:          document.getElementById('b'+i+'-amount').value,
      currency:        document.getElementById('b'+i+'-currency').value,
      destinationType: document.getElementById('b'+i+'-dtype').value,
      destinationCode: document.getElementById('b'+i+'-dest').value,
      reference:       document.getElementById('b'+i+'-ref').value || 'BULK-'+Date.now()+'-'+i,
    });
  });
  if (!payouts.length) { alertEl.className = 'alert error'; alertEl.textContent = 'Add at least one payout row'; alertEl.classList.remove('hidden'); return; }
  try {
    const results = [];
    const errors = [];
    for (let idx = 0; idx < payouts.length; idx++) {
      const d = await api('POST', '/admin/vault/payout', payouts[idx]);
      if (d.success) results.push(d.data); else errors.push({ index: idx+1, error: d.message });
    }
    const resEl = document.getElementById('bulk-results');
    resEl.classList.remove('hidden');
    resEl.innerHTML = \`<div class="card">
      <h3>📊 Bulk Payout Results</h3>
      <div style="display:flex;gap:16px;margin-bottom:14px">
        <div class="metric" style="flex:1"><div class="metric-label">Total</div><div class="metric-value accent">\${payouts.length}</div></div>
        <div class="metric" style="flex:1"><div class="metric-label">Success</div><div class="metric-value green">\${results.length}</div></div>
        <div class="metric" style="flex:1"><div class="metric-label">Errors</div><div class="metric-value \${errors.length?'red':'green'}">\${errors.length}</div></div>
      </div>
      \${results.map(r => '<div style="padding:8px;background:var(--green-bg);border-radius:6px;margin-bottom:6px;font-size:11px;color:var(--green)">✅ ' + r.reference + ' — ' + r.amount + ' ' + r.currency + '</div>').join('')}
      \${errors.map(e => '<div style="padding:8px;background:var(--red-bg);border-radius:6px;margin-bottom:6px;font-size:11px;color:var(--red)">❌ Payout #' + e.index + ': ' + e.error + '</div>').join('')}
    </div>\`;
    alertEl.className = 'alert success'; alertEl.textContent = results.length + ' of ' + payouts.length + ' payouts executed successfully'; alertEl.classList.remove('hidden');
  } catch(e) { alertEl.className = 'alert error'; alertEl.textContent = 'Network error'; alertEl.classList.remove('hidden'); }
}

// ── API Keys List ────────────────────────────────────────────────
async function loadApiKeysList() {
  const el = document.getElementById('api-keys-list');
  try {
    const d = await api('GET', '/admin/vault/connectors');
    const list = d.data || [];
    if (!list.length) { el.innerHTML = '<div style="color:var(--muted)">No connectors. <button class="btn-sm btn-accent" onclick="showPage(\'new-connector\')">Create one first</button></div>'; return; }
    el.innerHTML = list.map(c => \`<div style="display:flex;align-items:center;justify-content:space-between;padding:12px;background:var(--surface2);border-radius:var(--radius);margin-bottom:8px">
      <div>
        <div style="font-weight:600;font-size:12px">\${c.label}</div>
        <div class="mono" style="color:var(--muted);margin-top:2px">Key ID: \${c.apiKeyId || 'None generated'}</div>
      </div>
      <button class="btn-sm btn-accent" onclick="generateKey('\${c.id}','\${c.label}')">Generate New Key</button>
    </div>\`).join('');
  } catch(e) { el.innerHTML = '<div class="alert error">Failed to load</div>'; }
}

// ── Auto-Fund List ────────────────────────────────────────────────
async function loadAutoFundList() {
  const el = document.getElementById('auto-fund-list');
  try {
    const d = await api('GET', '/admin/vault/connectors');
    const list = d.data || [];
    if (!list.length) { el.innerHTML = '<div style="color:var(--muted)">No connectors found.</div>'; return; }
    el.innerHTML = list.map(c => \`<div style="display:flex;align-items:center;justify-content:space-between;padding:14px;background:var(--surface2);border-radius:var(--radius);margin-bottom:10px">
      <div>
        <div style="font-weight:600;font-size:12px">\${c.label}</div>
        <div style="font-size:11px;color:var(--muted);margin-top:3px">\${c.bankName} · \${c.currency} · Polling: \${c.pollingIntervalSeconds||'N/A'}s</div>
        <div style="margin-top:6px">
          <span class="badge \${c.autoFundEnabled?'green':'yellow'}">\${c.autoFundEnabled?'⚡ Auto-Fund ON':'⬜ Auto-Fund OFF'}</span>
          <span class="badge blue" style="margin-left:6px">\${c.autoCreditEnabled?'Auto-Credit ON':'Auto-Credit OFF'}</span>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <button class="btn-sm \${c.autoFundEnabled?'':'btn-accent'}" onclick="toggleAutoFund('\${c.id}',\${c.autoFundEnabled})">\${c.autoFundEnabled?'Disable Auto-Fund':'Enable Auto-Fund'}</button>
        <button class="btn-sm" onclick="triggerAutoFund('\${c.id}')">▶ Run Now</button>
      </div>
    </div>\`).join('');
  } catch(e) { el.innerHTML = '<div class="alert error">Failed to load</div>'; }
}

async function toggleAutoFund(id, currentState) {
  try {
    const path = '/admin/vault/connectors/' + id + (currentState ? '/disable-auto-fund' : '/enable-auto-fund');
    const d = await api('POST', path);
    if (d.success) loadAutoFundList(); else alert('Failed: ' + (d.message||'Unknown'));
  } catch(e) { alert('Network error'); }
}

async function triggerAutoFund(id) {
  try {
    const d = await api('POST', '/admin/vault/connectors/' + id + '/poll-balance');
    if (d.success) alert('Auto-fund triggered.\\nStatus: ' + d.data.httpStatus + '\\nBalance: ' + (d.data.balance||'—') + '\\nError: ' + (d.data.error||'None'));
    else alert('Failed: ' + (d.message||'Unknown'));
  } catch(e) { alert('Network error'); }
}

// ── Transactions ──────────────────────────────────────────────────
async function loadTransactions() {
  const tbody = document.getElementById('txn-tbody');
  try {
    const d = await api('GET', '/admin/vault/transactions?page=1&pageSize=50');
    const list = d.data?.data || [];
    if (!list.length) { tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:24px">No transactions found</td></tr>'; return; }
    tbody.innerHTML = list.map(t => \`<tr>
      <td class="mono" style="color:var(--accent)">\${t.reference}</td>
      <td><span class="badge blue">\${t.entryType}</span></td>
      <td><span class="badge purple">\${t.source}</span></td>
      <td style="color:var(--muted);max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">\${t.description||'—'}</td>
      <td style="color:var(--red)">\${parseFloat(t.totalDebits||0).toFixed(2)}</td>
      <td style="color:var(--green)">\${parseFloat(t.totalCredits||0).toFixed(2)}</td>
      <td style="color:var(--muted)">\${new Date(t.createdAt).toLocaleString()}</td>
    </tr>\`).join('');
  } catch(e) { tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--red);padding:16px">Failed to load</td></tr>'; }
}

// Init bulk with one row
addBulkRow();
</script>
</body>
</html>`;
