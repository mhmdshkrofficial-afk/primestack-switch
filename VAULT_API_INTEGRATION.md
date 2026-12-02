# Vault API Integration for Terminals

## Overview

The Vault API Integration allows companies to:

1. **Secure Fund Storage** - Funds stored in vault, not exposed to external systems
2. **Bank Server Integration** - Connect to bank servers via API keys
3. **Automatic Fund Pulling** - System automatically pulls funds from bank on its own
4. **Multi-destination Payouts** - Pay to any destination: terminals, vaults, banks, wallets, private servers

## Features

### Secure Fund Storage
- Funds stored in secure vault accounts
- Vault balances tracked independently of bank accounts
- Audit trail of all movements
- Encrypted bank API keys at rest

### Bank Server Integration
- API key authentication to bank servers
- Support for GET (balance) and POST (fund movement) requests
- Custom JSON request body templates with placeholders
- Encrypted bank credentials stored securely

### Automatic Fund Movement
- **Auto-Fund Enabled**: System automatically pulls funds from bank when balance increases
- **Auto-Credit Enabled**: System auto-credits vault when funds arrive via webhook
- **Polling**: Configurable interval to check bank balance
- **Outbound Payments**: Direct payout to any destination without manual intervention

## New Routes

### Base Path: `/terminals/:terminalId/vault`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/status` | Check vault connection status for terminal |
| POST | `/connectors` | Create vault connector (link bank account) |
| GET | `/connectors` | List all vault connectors |
| GET | `/connectors/:id` | Get specific connector details |
| PATCH | `/connectors/:id` | Update connector settings |
| POST | `/connectors/:id/generate-key` | Generate vault API key |
| POST | `/connectors/:id/enable-auto-fund` | Enable automatic fund pulling from bank |
| POST | `/connectors/:id/disable-auto-fund` | Disable automatic fund pulling |
| POST | `/connectors/:id/auto-fund` | Execute manual auto-fund pull |
| POST | `/connectors/:id/poll-balance` | Poll bank API for real-time balance |
| POST | `/payout` | Execute single payout from vault |
| POST | `/payout/bulk` | Execute multiple payouts in one request |
| GET | `/transactions` | Get vault transaction history |

## Request/Response Examples

### 1. Check Vault Status

```http
GET /terminals/TERMINAL-001/vault/status
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "terminalId": "TERMINAL-001",
    "merchantId": "MERCHANT-001",
    "vaultConnected": true,
    "connectors": [
      {
        "id": "conn_123",
        "label": "Louis Calten USA - JPMorgan Chase",
        "vaultAccountCode": "VAULT:LOUIS-CALTEN:USD",
        "bankName": "JPMorgan Chase",
        "accountNumber": "****8337",
        "currency": "USD",
        "status": "ACTIVE",
        "autoFundEnabled": true
      }
    ]
  }
}
```

### 2. Create Vault Connector with Auto-Fund

```http
POST /terminals/TERMINAL-001/vault/connectors
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "label": "Louis Calten USA - JPMorgan Chase",
  "vaultAccountCode": "VAULT:LOUIS-CALTEN:USD",
  "currency": "USD",
  "bankName": "JPMorgan Chase",
  "accountNumber": "8335373337",
  "swiftCode": "CHASUS33",
  "accountHolder": "LOUIS CALTEN INTERNATIONAL LLP",
  "country": "US",
  "bankApiEndpoint": "https://api.bank.com/v1/balance",
  "bankApiKey": "your_bank_api_key_here",
  "bankApiMethod": "GET",
  "bankApiBody": "",
  "pollingIntervalSeconds": 300,
  "autoCreditEnabled": true,
  "autoFundEnabled": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "conn_123",
    "label": "Louis Calten USA - JPMorgan Chase",
    "vaultAccountCode": "VAULT:LOUIS-CALTEN:USD",
    "currency": "USD",
    "bankName": "JPMorgan Chase",
    "accountNumber": "8335373337",
    "status": "ACTIVE",
    "autoFundEnabled": true,
    "apiKeyId": "VK-1234567890ABCDEF",
    "createdAt": "2026-12-01T17:00:00Z",
    "updatedAt": "2026-12-01T17:00:00Z"
  }
}
```

### 3. Enable Auto-Fund

```http
POST /terminals/TERMINAL-001/vault/connectors/conn_123/enable-auto-fund
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "conn_123",
    "label": "Louis Calten USA - JPMorgan Chase",
    "vaultAccountCode": "VAULT:LOUIS-CALTEN:USD",
    "currency": "USD",
    "autoFundEnabled": true,
    "bankName": "JPMorgan Chase",
    "accountNumber": "8335373337"
  }
}
```

### 4. Execute Auto-Fund (Manual Pull)

```http
POST /terminals/TERMINAL-001/vault/connectors/conn_123/auto-fund
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "connectorId": "conn_123",
    "label": "Louis Calten USA - JPMorgan Chase",
    "action": "POLLED",
    "amount": null,
    "currency": "USD",
    "bankResponse": {"balance": "50000.00"},
    "vaultCredit": false,
    "journalEntryRef": null,
    "error": null,
    "executedAt": "2026-12-02T10:30:00Z"
  }
}
```

### 5. Execute Single Payout

```http
POST /terminals/TERMINAL-001/vault/payout
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "sourceVaultCode": "VAULT:LOUIS-CALTEN:USD",
  "amount": "50000.00",
  "currency": "USD",
  "destinationType": "BANK_ACCOUNT",
  "destinationCode": "SYSTEM-FUNDING-USD",
  "beneficiaryName": "LOUIS CALTEN INTERNATIONAL LLP",
  "swiftCode": "CHASUS33",
  "reference": "PAYOUT-2026-001",
  "description": "Payout to Louis Calten bank account"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "reference": "VBP-20261201-ABC123",
    "journalEntryRef": "JE-VBP-20261201-ABC123",
    "amount": "50000.0000",
    "currency": "USD",
    "sourceVaultCode": "VAULT:LOUIS-CALTEN:USD",
    "destinationCode": "SYSTEM-FUNDING-USD",
    "destinationType": "BANK_ACCOUNT"
  }
}
```

### 6. Execute Bulk Payouts

```http
POST /terminals/TERMINAL-001/vault/payout/bulk
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "payouts": [
    {
      "sourceVaultCode": "VAULT:LOUIS-CALTEN:USD",
      "amount": "25000.00",
      "currency": "USD",
      "destinationType": "BANK_ACCOUNT",
      "destinationCode": "SYSTEM-FUNDING-USD",
      "beneficiaryName": "LOUIS CALTEN INTERNATIONAL LLP",
      "swiftCode": "CHASUS33",
      "reference": "PAYOUT-2026-001",
      "description": "First payout"
    },
    {
      "sourceVaultCode": "VAULT:LOUIS-CALTEN:USD",
      "amount": "25000.00",
      "currency": "USD",
      "destinationType": "TERMINAL",
      "destinationCode": "TERMINAL-002",
      "reference": "PAYOUT-2026-002",
      "description": "Fund to another terminal"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "total": 2,
    "success": 2,
    "errors": 0,
    "results": [
      {
        "reference": "VBP-20261201-ABC123",
        "journalEntryRef": "JE-VBP-20261201-ABC123",
        "amount": "25000.0000",
        "currency": "USD",
        "sourceVaultCode": "VAULT:LOUIS-CALTEN:USD",
        "destinationCode": "SYSTEM-FUNDING-USD",
        "destinationType": "BANK_ACCOUNT"
      },
      {
        "reference": "VBP-20261201-DEF456",
        "journalEntryRef": "JE-VBP-20261201-DEF456",
        "amount": "25000.0000",
        "currency": "USD",
        "sourceVaultCode": "VAULT:LOUIS-CALTEN:USD",
        "destinationCode": "TERMINAL-002",
        "destinationType": "TERMINAL"
      }
    ]
  }
}
```

## Destination Types

| Type | Description | Example Destination Code |
|------|-------------|-------------------------|
| `BANK_ACCOUNT` | Pay to external bank account | `SYSTEM-FUNDING-USD` |
| `VAULT_ACCOUNT` | Pay to another vault account | `VAULT:MERCHANT-002:USD` |
| `S2S_SERVER` | Pay to another vault server | `S2S:OUTGOING:USD` |
| `TERMINAL` | Pay to terminal account | `TERMINAL-002` |
| `WALLET` | Pay to wallet | `WALLET:001` |

## Vault Identity Endpoint

Get the vault server identity for integration documentation:

```http
GET /admin/vault/identity
Authorization: Bearer <admin_jwt_token>
```

**Response:**
```json
{
  "nodeId": "VSN-EP022162-PRIMESTACK",
  "version": "1.0.0",
  "terminalId": "EP022162",
  "msn": "PSM-4AA182A2",
  "merchantId": "100000000036000",
  "serverIps": ["74.220.49.0/24", "74.220.57.0/24"],
  "receiveEndpoint": "/vault/receive",
  "apiKeyHeader": "x-vault-api-key",
  "signatureHeader": "x-vault-signature",
  "description": "PrimeStack Private Vault Server — secure fund receiving and disbursement node"
}
```

## Security Features

1. **API Key Management**: API keys are encrypted at rest and never returned in list operations
2. **Terminal Context**: All operations require valid terminal context and merchant ownership
3. **Authentication**: All routes require JWT authentication with appropriate roles
4. **Account Masking**: Account numbers are masked in responses (shows only last 4 digits)
5. **Bank Credentials**: Bank API keys encrypted with AES-256

## Auto-Fund Flow

### Automatic Mode (Enabled)
```
1. Vault connector has autoFundEnabled = true
2. System polls bank API at configured interval (pollingIntervalSeconds)
3. Bank API returns current balance
4. If balance > previous balance, system auto-credits vault
5. Ledger entry created with journal reference
```

### Manual Mode (Disabled)
```
1. User calls /auto-fund endpoint manually
2. System polls bank API
3. User reviews balance before proceeding
4. User can manually trigger vault credit
```

## Files Added/Modified

| File | Purpose |
|------|---------|
| `src/modules/terminal/terminal.routes.vault.ts` | New vault API integration routes |
| `src/modules/terminal/terminal.module.ts` | Registered vault integration routes |
| `src/modules/vault-server/vault-server.types.ts` | Added auto-fund fields |
| `src/modules/vault-server/vault-server.service.ts` | Added autoFundFromBank() method |
| `VAULT_API_INTEGRATION.md` | This documentation |

## Integration Flow

### Step 1: Create Vault Connector
- Link your bank account to the vault
- Provide bank API credentials (optional for polling)
- Enable `autoFundEnabled` for automatic pulls

### Step 2: Generate Vault API Key
- Generate a vault API key for programmatic access
- Store the key securely (will only be shown once)

### Step 3: Enable Auto-Fund
- Call `enable-auto-fund` or set `autoFundEnabled: true` on creation
- System will automatically pull funds at configured interval

### Step 4: Execute Payouts
- Use vault API key to authenticate payout requests
- Execute single or bulk payouts from the vault
- Funds pulled from vault, not directly from bank

## Bank API Request Template

For POST requests, use placeholders in `bankApiBody`:

| Placeholder | Value |
|-------------|-------|
| `{{vaultAccount}}` | Vault account code |
| `{{bankAccount}}` | Bank account number |
| `{{currency}}` | Currency code |
| `{{connectorId}}` | Vault connector ID |

**Example JSON Body:**
```json
{
  "requestType": "fundMovement",
  "accountNumber": "{{bankAccount}}",
  "currency": "{{currency}}",
  "vaultTarget": "{{vaultAccount}}",
  "connectorId": "{{connectorId}}"
}
```

## Rate Limits

- 100 requests per minute per terminal
- 10 bulk payouts per minute per terminal
- 5 auto-fund calls per minute per connector
