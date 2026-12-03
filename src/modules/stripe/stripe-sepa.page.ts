import { config } from "../../config/index.js";

/**
 * SEPA Direct Debit Collection Page
 *
 * Served at GET /stripe/sepa
 * Customers open this in a browser, enter their IBAN and authorise the mandate.
 * On success the browser calls POST /stripe/sepa/create-intent, then confirms
 * via Stripe.js — Stripe fires payment_intent.succeeded to /stripe/webhook.
 */
export function sepaCollectionPage(): string {
  const pubKey        = config.stripe.publishableKey || "";
  const receivingIban = "DE96 2022 0800 0029 3844 95";
  const receivingBic  = config.stripe.receivingBic;
  const receivingName = config.stripe.receivingName;
  const receivingBank = config.stripe.receivingBank;
  const configured    = Boolean(pubKey);

  return /* html */`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>SEPA Direct Debit — PrimeStack</title>
  <script src="https://js.stripe.com/v3/"></script>
  <style>
    /* ── Reset & base ─────────────────────────────────────────── */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --blue:       #2563eb;
      --blue-light: #3b82f6;
      --blue-pale:  #eff6ff;
      --blue-mid:   #bfdbfe;
      --text:       #111827;
      --muted:      #6b7280;
      --border:     #e5e7eb;
      --bg:         #f9fafb;
      --white:      #ffffff;
      --red:        #dc2626;
      --red-bg:     #fef2f2;
      --red-border: #fecaca;
      --green:      #16a34a;
      --green-bg:   #f0fdf4;
      --green-border:#bbf7d0;
      --amber-bg:   #fffbeb;
      --amber-border:#fde68a;
      --amber-text: #92400e;
      --radius:     10px;
      --shadow:     0 4px 24px rgba(0,0,0,.08);
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      font-size: 14px;
      line-height: 1.5;
    }

    /* ── Page shell ───────────────────────────────────────────── */
    .page-wrap {
      width: 100%;
      max-width: 500px;
      display: flex;
      flex-direction: column;
      gap: 0;
    }

    /* ── Header ───────────────────────────────────────────────── */
    .page-header {
      text-align: center;
      margin-bottom: 24px;
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 10px;
    }

    .brand-mark {
      width: 40px;
      height: 40px;
      background: var(--blue);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-weight: 800;
      font-size: 18px;
      letter-spacing: -1px;
      flex-shrink: 0;
    }

    .brand-name {
      font-size: 20px;
      font-weight: 800;
      color: var(--text);
      letter-spacing: -0.5px;
    }

    .brand-name span { color: var(--blue); }

    .page-title {
      font-size: 15px;
      font-weight: 600;
      color: var(--text);
      margin-bottom: 4px;
    }

    .page-subtitle {
      font-size: 12px;
      color: var(--muted);
    }

    /* ── Card ─────────────────────────────────────────────────── */
    .card {
      background: var(--white);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 32px;
      box-shadow: var(--shadow);
    }

    /* ── Receiving account box ────────────────────────────────── */
    .receiving-box {
      background: var(--blue-pale);
      border: 1px solid var(--blue-mid);
      border-radius: var(--radius);
      padding: 16px 18px;
      margin-bottom: 28px;
    }

    .receiving-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--blue);
      margin-bottom: 10px;
    }

    .receiving-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 16px;
    }

    .receiving-field .rf-label {
      font-size: 10px;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 2px;
    }

    .receiving-field .rf-value {
      font-size: 12px;
      font-weight: 700;
      font-family: 'SF Mono', 'Fira Code', monospace;
      color: var(--text);
      word-break: break-all;
    }

    /* ── Section divider ──────────────────────────────────────── */
    .section-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .section-title::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--border);
    }

    /* ── Form fields ──────────────────────────────────────────── */
    .form-row {
      margin-bottom: 16px;
    }

    .form-row.half-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      color: var(--text);
      margin-bottom: 6px;
    }

    label .req {
      color: var(--red);
      margin-left: 2px;
    }

    input[type="text"],
    input[type="email"],
    input[type="number"] {
      width: 100%;
      padding: 10px 13px;
      border: 1.5px solid var(--border);
      border-radius: var(--radius);
      font-size: 14px;
      font-family: inherit;
      color: var(--text);
      background: var(--white);
      outline: none;
      transition: border-color 0.15s, box-shadow 0.15s;
      -moz-appearance: textfield;
    }

    input[type="number"]::-webkit-outer-spin-button,
    input[type="number"]::-webkit-inner-spin-button { -webkit-appearance: none; }

    input:focus {
      border-color: var(--blue);
      box-shadow: 0 0 0 3px rgba(37,99,235,.1);
    }

    input::placeholder { color: #9ca3af; }

    /* Amount row */
    .amount-wrap {
      position: relative;
    }

    .amount-wrap .currency-label {
      position: absolute;
      right: 13px;
      top: 50%;
      transform: translateY(-50%);
      font-size: 13px;
      font-weight: 700;
      color: var(--blue);
      pointer-events: none;
    }

    .amount-wrap input { padding-right: 50px; }

    /* ── Stripe IBAN element ───────────────────────────────────── */
    #stripe-iban-element {
      padding: 10px 13px;
      border: 1.5px solid var(--border);
      border-radius: var(--radius);
      background: var(--white);
      min-height: 42px;
      transition: border-color 0.15s, box-shadow 0.15s;
    }

    #stripe-iban-element.StripeElement--focus {
      border-color: var(--blue);
      box-shadow: 0 0 0 3px rgba(37,99,235,.1);
    }

    #stripe-iban-element.StripeElement--invalid {
      border-color: var(--red);
    }

    .iban-hint {
      font-size: 11px;
      color: var(--muted);
      margin-top: 5px;
    }

    /* ── Mandate notice ───────────────────────────────────────── */
    .mandate-box {
      background: var(--amber-bg);
      border: 1px solid var(--amber-border);
      border-radius: var(--radius);
      padding: 14px 16px;
      font-size: 11.5px;
      line-height: 1.65;
      color: var(--amber-text);
      margin: 20px 0;
    }

    .mandate-box strong { color: #78350f; }

    /* ── Error / success ──────────────────────────────────────── */
    .alert {
      display: none;
      padding: 11px 14px;
      border-radius: var(--radius);
      font-size: 13px;
      margin-bottom: 14px;
    }

    .alert.error {
      background: var(--red-bg);
      border: 1px solid var(--red-border);
      color: var(--red);
    }

    .alert.success-banner {
      background: var(--green-bg);
      border: 1px solid var(--green-border);
      color: var(--green);
    }

    /* ── Submit button ────────────────────────────────────────── */
    .submit-btn {
      width: 100%;
      padding: 13px;
      background: var(--blue);
      color: #fff;
      border: none;
      border-radius: var(--radius);
      font-size: 15px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: background 0.15s, transform 0.15s, box-shadow 0.15s;
    }

    .submit-btn:hover:not(:disabled) {
      background: #1d4ed8;
      transform: translateY(-1px);
      box-shadow: 0 6px 20px rgba(37,99,235,.3);
    }

    .submit-btn:disabled {
      background: #93c5fd;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }

    .spinner {
      display: none;
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255,255,255,.35);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 0.65s linear infinite;
      flex-shrink: 0;
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    /* ── Success state ────────────────────────────────────────── */
    .success-screen {
      display: none;
      text-align: center;
      padding: 12px 0;
    }

    .success-icon {
      width: 64px;
      height: 64px;
      background: var(--green-bg);
      border: 2px solid var(--green-border);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
      margin: 0 auto 16px;
    }

    .success-screen h2 {
      font-size: 18px;
      font-weight: 700;
      color: var(--green);
      margin-bottom: 8px;
    }

    .success-screen p {
      font-size: 13px;
      color: var(--muted);
      line-height: 1.6;
      margin-bottom: 16px;
    }

    .ref-badge {
      display: inline-block;
      background: #f0fdf4;
      border: 1px solid var(--green-border);
      border-radius: 6px;
      padding: 6px 14px;
      font-family: 'SF Mono', 'Fira Code', monospace;
      font-size: 12px;
      color: #166534;
    }

    /* ── Footer ───────────────────────────────────────────────── */
    .page-footer {
      text-align: center;
      margin-top: 20px;
      font-size: 11px;
      color: var(--muted);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }

    .stripe-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: var(--white);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 3px 8px;
      font-size: 11px;
      color: var(--muted);
    }

    .stripe-badge svg { flex-shrink: 0; }

    /* ── Unconfigured warning ─────────────────────────────────── */
    .config-warning {
      background: var(--red-bg);
      border: 1px solid var(--red-border);
      border-radius: var(--radius);
      padding: 14px 16px;
      font-size: 12px;
      color: var(--red);
      margin-bottom: 16px;
    }

    @media (max-width: 480px) {
      .card { padding: 24px 20px; }
      .receiving-grid { grid-template-columns: 1fr; }
      .form-row.half-row { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>

<div class="page-wrap">

  <!-- Header -->
  <div class="page-header">
    <div class="brand">
      <div class="brand-mark">PS</div>
      <div class="brand-name">Prime<span>Stack</span></div>
    </div>
    <div class="page-title">SEPA Direct Debit Payment</div>
    <div class="page-subtitle">Secure bank-to-bank collection · Authorise once, funds arrive in 1–3 business days</div>
  </div>

  <!-- Card -->
  <div class="card">

    <!-- Receiving account -->
    <div class="receiving-box">
      <div class="receiving-label">Funds received by</div>
      <div class="receiving-grid">
        <div class="receiving-field">
          <div class="rf-label">Account name</div>
          <div class="rf-value">${receivingName}</div>
        </div>
        <div class="receiving-field">
          <div class="rf-label">Bank</div>
          <div class="rf-value">${receivingBank}</div>
        </div>
        <div class="receiving-field">
          <div class="rf-label">IBAN</div>
          <div class="rf-value">${receivingIban}</div>
        </div>
        <div class="receiving-field">
          <div class="rf-label">BIC / SWIFT</div>
          <div class="rf-value">${receivingBic}</div>
        </div>
      </div>
    </div>

    ${!configured ? `
    <div class="config-warning">
      ⚠ Stripe is not configured. Add <code>STRIPE_PUBLISHABLE_KEY</code> to your environment variables.
    </div>
    ` : ""}

    <!-- Payment form -->
    <div id="payment-form">

      <div class="section-title">Your details</div>

      <div class="form-row half-row">
        <div>
          <label for="sender-name">Full name <span class="req">*</span></label>
          <input id="sender-name" type="text" placeholder="John Smith" autocomplete="name"/>
        </div>
        <div>
          <label for="sender-email">Email address <span class="req">*</span></label>
          <input id="sender-email" type="email" placeholder="john@example.com" autocomplete="email"/>
        </div>
      </div>

      <div class="section-title">Payment</div>

      <div class="form-row">
        <label for="amount">Amount <span class="req">*</span></label>
        <div class="amount-wrap">
          <input id="amount" type="number" placeholder="500.00" min="1.00" step="0.01"/>
          <span class="currency-label">EUR</span>
        </div>
      </div>

      <div class="form-row">
        <label for="stripe-iban-element">Your IBAN <span class="req">*</span></label>
        <div id="stripe-iban-element"></div>
        <div class="iban-hint">Supported: all 36 SEPA countries (EU, EEA + UK)</div>
      </div>

      <div class="form-row">
        <label for="reference">Payment reference</label>
        <input id="reference" type="text" placeholder="Invoice number, contract ID, purpose…"/>
      </div>

      <!-- Mandate disclosure -->
      <div class="mandate-box">
        <strong>SEPA Direct Debit Mandate —</strong> By providing your IBAN and confirming this payment,
        you authorise <strong>${receivingName}</strong> and Stripe, our payment service provider, to send
        instructions to your bank to debit your account in accordance with those instructions.
        You are entitled to a refund from your bank under its terms and conditions. A refund must be
        claimed within <strong>8 weeks</strong> from the date your account was debited.
      </div>

      <div id="error-alert" class="alert error"></div>

      <button class="submit-btn" id="pay-btn" onclick="submitPayment()" ${!configured ? "disabled" : ""}>
        <span id="btn-label">${configured ? "Authorise SEPA Direct Debit" : "Stripe not configured"}</span>
        <div class="spinner" id="btn-spinner"></div>
      </button>

    </div>

    <!-- Success screen -->
    <div class="success-screen" id="success-screen">
      <div class="success-icon">✓</div>
      <h2>Payment authorised</h2>
      <p>
        Your SEPA Direct Debit mandate has been authorised successfully.<br/>
        Funds will be collected within <strong>1–3 business days</strong> and
        credited to the platform.
      </p>
      <div class="ref-badge" id="success-ref"></div>
    </div>

  </div>

  <!-- Footer -->
  <div class="page-footer">
    <span>Secured &amp; processed by</span>
    <span class="stripe-badge">
      <svg width="34" height="14" viewBox="0 0 60 25" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M28.3 11.5c0-3.8-1.8-6.8-5.3-6.8-3.5 0-5.6 3-5.6 6.7 0 4.4 2.5 6.7 6.1 6.7 1.7 0 3.1-.4 4.1-1v-2.9c-1 .5-2.1.8-3.5.8-1.4 0-2.6-.5-2.7-2.1h6.9c0-.2 0-.9 0-1.4zm-7-1.4c0-1.5.9-2.2 1.8-2.2.9 0 1.7.7 1.7 2.2h-3.5zM13.6 4.7c-1.4 0-2.3.6-2.8 1.1l-.2-.9H7.4V23l3.7-.8V18c.5.4 1.3.9 2.5.9 2.5 0 4.8-2 4.8-6.3-.1-4-2.4-5.9-4.8-5.9zm-.8 9.1c-.8 0-1.3-.3-1.7-.7V9c.4-.4.9-.7 1.7-.7 1.3 0 2.2 1.5 2.2 2.8 0 1.3-.8 2.7-2.2 2.7zM6.3 3.8L2.6 4.6V1.9l3.7-.8v2.7zM2.6 5h3.7v12.5H2.6V5zM38.6 6.1l-.2-1.4h-3.1v12.5h3.7v-8.5c.9-1.1 2.3-.9 2.8-.8V4.7c-.6-.1-2.4-.3-3.2 1.4zM46 2.3l-3.7.8v13.1H46V2.3zM52.1 7.3c-1.1 0-1.7.5-1.7 1.3 0 .9.9 1.3 2 1.8 1.7.7 3.6 1.5 3.6 4 0 2.5-2 4-5.1 4-1.4 0-2.9-.3-4.2-.9V14c1.3.7 2.7 1 3.9 1 1.2 0 1.8-.4 1.8-1.2 0-.9-.9-1.3-2-1.8-1.7-.7-3.5-1.6-3.5-4 0-2.3 1.9-3.8 4.9-3.8 1.3 0 2.7.3 3.9.8v3.3c-1.3-.7-2.6-1-3.6-1z" fill="#635bff"/>
      </svg>
      Stripe
    </span>
    <span>· SEPA Direct Debit</span>
  </div>

</div>

<script>
${configured ? `
(function () {
  const stripe   = Stripe(${JSON.stringify(pubKey)});
  const elements = stripe.elements();

  const ibanEl = elements.create('iban', {
    supportedCountries: ['SEPA'],
    placeholderCountry: 'DE',
    style: {
      base: {
        fontSize:        '14px',
        fontFamily:      "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        color:           '#111827',
        '::placeholder': { color: '#9ca3af' },
      },
      invalid: { color: '#dc2626' },
    },
  });
  ibanEl.mount('#stripe-iban-element');

  window.submitPayment = async function () {
    const name      = document.getElementById('sender-name').value.trim();
    const email     = document.getElementById('sender-email').value.trim();
    const amountRaw = parseFloat(document.getElementById('amount').value);
    const reference = document.getElementById('reference').value.trim();

    clearError();

    if (!name)                        return showError('Full name is required.');
    if (!email || !email.includes('@')) return showError('A valid email address is required.');
    if (!amountRaw || amountRaw < 1)  return showError('Amount must be at least €1.00.');

    const amountCents = Math.round(amountRaw * 100);
    setBusy(true);

    try {
      // Step 1 — create PaymentIntent on the server
      const intentRes = await fetch('/stripe/sepa/create-intent', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ amount: amountCents, senderName: name, senderEmail: email, reference }),
      });
      const intentData = await intentRes.json();

      if (!intentRes.ok || !intentData.data?.clientSecret) {
        setBusy(false);
        return showError(
          intentData.message ||
          intentData.data?.error?.message ||
          'Could not create payment. Please try again.'
        );
      }

      // Step 2 — confirm in the browser (mandate authorisation)
      const { error, paymentIntent } = await stripe.confirmSepaDebitPayment(
        intentData.data.clientSecret,
        {
          payment_method: {
            sepa_debit:      ibanEl,
            billing_details: { name, email },
          },
        },
      );

      if (error) {
        setBusy(false);
        return showError(error.message || 'Payment failed — please check your IBAN and try again.');
      }

      // Step 3 — show success
      document.getElementById('payment-form').style.display   = 'none';
      document.getElementById('success-screen').style.display = 'block';
      document.getElementById('success-ref').textContent =
        'Reference: ' + (reference || paymentIntent.id || 'confirmed');

    } catch (err) {
      setBusy(false);
      showError('A network error occurred. Please check your connection and try again.');
    }
  };

  function showError(msg) {
    const el = document.getElementById('error-alert');
    el.textContent    = msg;
    el.style.display  = 'block';
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function clearError() {
    const el = document.getElementById('error-alert');
    el.style.display = 'none';
    el.textContent   = '';
  }

  function setBusy(busy) {
    const btn     = document.getElementById('pay-btn');
    const label   = document.getElementById('btn-label');
    const spinner = document.getElementById('btn-spinner');
    btn.disabled          = busy;
    label.style.display   = busy ? 'none'  : 'inline';
    spinner.style.display = busy ? 'block' : 'none';
  }
})();
` : `
// Stripe publishable key not set
document.getElementById('stripe-iban-element').innerHTML =
  '<div style="padding:10px;font-size:12px;color:#dc2626;">Stripe is not configured — set STRIPE_PUBLISHABLE_KEY.</div>';
`}
</script>

</body>
</html>`;
}
