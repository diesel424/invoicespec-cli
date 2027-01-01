# n8n-nodes-invoicespec

Official **n8n Community Node** for **EU 2026 B2B E-Invoicing Compliance** powered by [InvoiceSpec](https://invoicespec.dev).

Automate **Peppol BIS 3.0**, **EN 16931**, **XRechnung 3.0**, **ZUGFeRD 2.3**, **Factur-X 1.07**, **Polish KSeF FA(2)**, **Italian FatturaPA**, and **Romanian RO e-Factura** directly inside your n8n workflows — plus AI Agent tool support (`usableAsTool: true`).

## Installation

### Inside n8n (1-Click Community Nodes)
1. Open your n8n instance → **Settings** → **Community Nodes**
2. Click **Install a community node**
3. Enter `n8n-nodes-invoicespec` and click **Install**

### Manual npm installation
```bash
npm install n8n-nodes-invoicespec
```

## Operations

| Operation | Description | Credits |
| :--- | :--- | :--- |
| **Validate & Auto-Fix XML** | Validates EU XML invoices against EN 16931 & national Schematron rules and returns both detected issues and auto-remediated XML (`remediatedXml`). | 1 Credit |
| **Convert ERP / Stripe / Shopify JSON to XML** | Converts Stripe, Shopify, or ERP invoice JSON directly into compliant **Peppol BIS 3.0 (UBL 2.1)** or **ZUGFeRD 2.3 / Factur-X (CII)** XML. | 1 Credit |
| **Live EU Peppol Directory Lookup** | Searches the official `directory.peppol.eu` registry by company name, VAT ID, or Peppol ID and returns ready-to-paste `<cbc:EndpointID>` UBL XML snippets. | **Free** |
| **Search 1,156+ EU Schematron Rules** | Queries EN 16931, Peppol, XRechnung, ZUGFeRD, Factur-X, KSeF, and FatturaPA error codes with exact XPath locations. | **Free** |
| **Check Wallet & Quota Balance** | Returns remaining one-time credits and monthly subscription quota for your `isk_live_*` key. | **Free** |

### Retry-Safe Idempotency
Every paid operation automatically attaches an `operation_id` bound to your n8n execution and item index (or a custom idempotency key), ensuring retries after network timeouts never double-charge your balance.

## Usage Example: Validate & Auto-Fix XML

This worked example validates a Peppol BIS Billing 3.0 XML invoice with a missing `CustomizationID` and returns both the validation report and the auto-remediated XML (`remediatedXml`).

### 1. Node Parameters
- **Credential to connect with:** `InvoiceSpec API` (your `isk_live_*` API key)
- **Operation:** `Validate & Auto-Fix XML`
- **Compliance Standard:** `Peppol BIS Billing 3.0 (UBL 2.1)` (`peppol-bis-3`)
- **Invoice XML:**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2">
  <cbc:ID>INV-2026-0042</cbc:ID>
  <cbc:IssueDate>2026-12-15</cbc:IssueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="EUR">100.00</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="EUR">100.00</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="EUR">119.00</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="EUR">119.00</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
</Invoice>
```

### 2. Sample Output (Abbreviated)
```json
{
  "ok": true,
  "standard": "peppol-bis-3",
  "is_valid": true,
  "fatal_count": 0,
  "warning_count": 0,
  "fixed_rules": ["PEPPOL-EN16931-R004", "BR-01"],
  "remediatedXml": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<Invoice xmlns=\"urn:oasis:names:specification:ubl:schema:xsd:Invoice-2\" ...>\n  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0</cbc:CustomizationID>\n  <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>\n  <cbc:ID>INV-2026-0042</cbc:ID>\n  ...\n</Invoice>",
  "remaining_credits": 49
}
```

You can pass `{{ $json.remediatedXml }}` directly into n8n's **Convert to File** node (`application/xml`) to email or archive the compliant e-invoice, or attach the **InvoiceSpec** node to an **AI Agent** as a tool (`usableAsTool: true`).

## Credentials

1. Visit [https://invoicespec.dev](https://invoicespec.dev) to get your `isk_live_*` API key — one-time credit packs start at **€5 / 10 credits** (`Quick Fix`), **€15 / 50 credits** (`Starter`), **€39 / 200 credits** (`Professional`), or monthly subscriptions from **€29/mo** (`Developer`, 300 ops/mo).
2. In n8n, create a new **InvoiceSpec API** credential and paste your `isk_live_*` API key.
3. *(Note: **Live EU Peppol Directory Lookup** and **Search Schematron Rules** work out of the box even without credentials.)*

## Also Available On
- **Web Validator & Docs:** https://invoicespec.dev
- **RapidAPI Hub:** https://rapidapi.com/Diesel-th-y4wyKr/api/eu-e-invoicing-validator-peppol-api
- **Apify Store:** https://apify.com/ripened_motif/eu-einvoice-validator-peppol-api

## License
MIT
