import type {
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  IDataObject,
  JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const API_BASE = 'https://invoicespec.dev';

export class InvoiceSpec implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'InvoiceSpec (EU E-Invoicing)',
    name: 'invoiceSpec',
    icon: { light: 'file:invoicespec.svg', dark: 'file:invoicespec.svg' },
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description:
      'Validate, auto-fix & convert EU 2026 B2B e-invoices (Peppol BIS 3.0, EN 16931, XRechnung 3.0, ZUGFeRD 2.3, Factur-X, KSeF, FatturaPA) + live EU Peppol Directory lookup & 1,156+ Schematron rules.',
    defaults: {
      name: 'InvoiceSpec',
    },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    usableAsTool: true,
    credentials: [
      {
        name: 'invoiceSpecApi',
        required: false,
      },
    ],
    properties: [
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        options: [
          {
            name: 'Check Wallet & Quota Balance',
            value: 'checkBalance',
            description:
              'Check remaining one-time credits and monthly subscription quota for your isk_live_* API key (Free)',
            action: 'Check wallet and quota balance',
          },
          {
            name: 'Convert ERP / Stripe / Shopify JSON to XML',
            value: 'convertErpJson',
            description:
              'Convert Stripe, Shopify, or generic ERP invoice JSON into compliant Peppol BIS 3.0 (UBL 2.1) or ZUGFeRD 2.3 (CII) XML',
            action: 'Convert ERP JSON to XML',
          },
          {
            name: 'Live EU Peppol Directory Lookup',
            value: 'peppolLookup',
            description:
              'Search the official EU Peppol Directory by company name, VAT ID, or Peppol ID and get ready-to-paste EndpointID XML (Free)',
            action: 'Look up a peppol participant',
          },
          {
            name: 'Search 1,156+ EU Schematron Rules',
            value: 'searchRules',
            description:
              'Query EN 16931, Peppol, XRechnung, ZUGFeRD, Factur-X, KSeF, and FatturaPA validation error codes and XPaths (Free)',
            action: 'Search schematron validation rules',
          },
          {
            name: 'Validate & Auto-Fix XML',
            value: 'validateFixXml',
            description:
              'Validate an EU XML e-invoice against EN 16931 / Peppol / XRechnung / ZUGFeRD / Factur-X / KSeF and return auto-remediated XML',
            action: 'Validate and fix invoice XML',
          },
        ],
        default: 'peppolLookup',
      },

      // --- Validate & Auto-Fix XML fields ---
      {
        displayName: 'Invoice XML',
        name: 'xml',
        type: 'string',
        typeOptions: { rows: 8 },
        required: true,
        default: '',
        placeholder: '<?xml version="1.0" encoding="UTF-8"?><Invoice ...>...</Invoice>',
        description:
          'Raw UBL 2.1, UN/CEFACT CII (ZUGFeRD/Factur-X), KSeF FA(2), or FatturaPA XML payload',
        displayOptions: {
          show: {
            operation: ['validateFixXml'],
          },
        },
      },
      {
        displayName: 'Compliance Standard',
        name: 'standard',
        type: 'options',
        required: true,
        options: [
          { name: 'Belgium — Peppol B2B 2026', value: 'peppol-belgium-b2b' },
          { name: 'France — Factur-X 1.07 (CII)', value: 'factur-x' },
          { name: 'Germany — XRechnung 3.0', value: 'xrechnung-3-0' },
          { name: 'Germany — ZUGFeRD 2.3 (CII)', value: 'zugferd-2-3' },
          { name: 'Italy — FatturaPA 1.2', value: 'fatturapa-1-2' },
          { name: 'Peppol BIS Billing 3.0 (UBL 2.1)', value: 'peppol-bis-3' },
          { name: 'Poland — KSeF FA(2)', value: 'ksef-fa-2' },
          { name: 'Romania — RO E-Factura CIUS-RO', value: 'ro-efactura-cius' },
        ],
        default: 'peppol-bis-3',
        description: 'Target EU e-invoicing compliance standard',
        displayOptions: {
          show: {
            operation: ['validateFixXml'],
          },
        },
      },

      // --- Convert ERP / Stripe / Shopify JSON fields ---
      {
        displayName: 'Target XML Format',
        name: 'targetFormat',
        type: 'options',
        required: true,
        options: [
          { name: 'Peppol BIS 3.0 (UBL 2.1)', value: 'peppol-ubl' },
          { name: 'ZUGFeRD 2.3 / Factur-X (UN/CEFACT CII)', value: 'zugferd-cii' },
        ],
        default: 'peppol-ubl',
        description: 'Output EU e-invoice XML syntax',
        displayOptions: {
          show: {
            operation: ['convertErpJson'],
          },
        },
      },
      {
        displayName: 'ERP / Stripe / Shopify Invoice JSON',
        name: 'erpJson',
        type: 'json',
        required: true,
        default:
          '{\n  "object": "invoice",\n  "number": "STRP-2026-0841",\n  "currency": "eur",\n  "created": 1763374500,\n  "seller": {\n    "name": "Apex Commerce Europe GmbH",\n    "vat_id": "DE298765432",\n    "street": "Maximilianstraße 18",\n    "city": "München",\n    "postal_code": "80539",\n    "country": "DE",\n    "email": "billing@apex-commerce.example"\n  },\n  "customer_name": "EuroTech Procurement BV",\n  "customer_email": "ap@eurotech.example",\n  "customer_tax_ids": [{ "type": "eu_vat", "value": "BE0844125890" }],\n  "customer_address": {\n    "line1": "Avenue Louise 54",\n    "city": "Brussels",\n    "postal_code": "1050",\n    "country": "BE"\n  },\n  "subtotal": 100000,\n  "tax": 21000,\n  "total": 121000,\n  "amount_due": 121000,\n  "lines": {\n    "data": [\n      {\n        "id": "il_1",\n        "description": "Cloud Compliance Platform Subscription",\n        "quantity": 1,\n        "unit_amount_excluding_tax": 100000,\n        "amount_excluding_tax": 100000,\n        "tax_rates": [{ "percentage": 21.0 }]\n      }\n    ]\n  }\n}',
        description:
          'Complete Stripe, Shopify, or generic ERP invoice JSON object (must include real seller & buyer VAT IDs — InvoiceSpec never fabricates tax IDs)',
        displayOptions: {
          show: {
            operation: ['convertErpJson'],
          },
        },
      },
      {
        displayName: 'Additional Options',
        name: 'additionalOptions',
        type: 'collection',
        placeholder: 'Add Option',
        default: {},
        displayOptions: {
          show: {
            operation: ['validateFixXml', 'convertErpJson'],
          },
        },
        options: [
          {
            displayName: 'Idempotency Key',
            name: 'operationId',
            type: 'string',
            default: '',
            placeholder: 'Auto-generated per execution & item to prevent duplicate charges on retry',
            description:
              'Optional custom operation_id (max 96 chars). Leave empty to automatically bind idempotency to this n8n execution + item index.',
          },
        ],
      },

      // --- Peppol Lookup fields ---
      {
        displayName: 'Company Name, VAT ID, or Peppol ID',
        name: 'peppolQuery',
        type: 'string',
        required: true,
        default: 'Siemens',
        placeholder: 'Siemens or DE815546023',
        description: 'Search query for the official EU Peppol Directory (min 2 characters)',
        displayOptions: {
          show: {
            operation: ['peppolLookup'],
          },
        },
      },
      {
        displayName: 'Additional Filters',
        name: 'peppolFilters',
        type: 'collection',
        placeholder: 'Add Filter',
        default: {},
        displayOptions: {
          show: {
            operation: ['peppolLookup'],
          },
        },
        options: [
          {
            displayName: 'Country Code',
            name: 'country',
            type: 'string',
            default: '',
            placeholder: 'DE, BE, FR, NL, PL',
            description: 'Optional 2-letter ISO country code filter',
          },
        ],
      },

      // --- Search Schematron Rules fields ---
      {
        displayName: 'Limit',
        name: 'limit',
        type: 'number',
        typeOptions: { minValue: 10, maxValue: 250 },
        default: 50,
        description: 'Max number of results to return',
        displayOptions: {
          show: {
            operation: ['searchRules'],
          },
        },
      },
      {
        displayName: 'Search Filters',
        name: 'rulesFilters',
        type: 'collection',
        placeholder: 'Add Filter',
        default: {},
        displayOptions: {
          show: {
            operation: ['searchRules'],
          },
        },
        options: [
          {
            displayName: 'Filter by Standard',
            name: 'rulesStandard',
            type: 'options',
            options: [
              { name: 'All Standards', value: 'ALL' },
              { name: 'Factur-X 1.07 (FR)', value: 'factur-x' },
              { name: 'FatturaPA 1.2 (IT)', value: 'fatturapa-1-2' },
              { name: 'KSeF FA(2) (PL)', value: 'ksef-fa-2' },
              { name: 'Peppol Belgium B2B 2026 (BE)', value: 'peppol-belgium-b2b' },
              { name: 'Peppol BIS 3.0', value: 'peppol-bis-3' },
              { name: 'RO E-Factura CIUS-RO (RO)', value: 'ro-efactura-cius' },
              { name: 'XRechnung 3.0 (DE)', value: 'xrechnung-3-0' },
              { name: 'ZUGFeRD 2.3 (DE)', value: 'zugferd-2-3' },
            ],
            default: 'ALL',
          },
          {
            displayName: 'Search Query',
            name: 'rulesQuery',
            type: 'string',
            default: 'BR-CO-15',
            placeholder: 'BR-CO-15, PEPPOL-EN16931-R008, EndpointID',
            description: 'Rule code, keyword, or XPath fragment',
          },
        ],
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];

    for (let i = 0; i < items.length; i++) {
      try {
        const operation = this.getNodeParameter('operation', i) as string;
        let responseData: IDataObject;

        if (operation === 'peppolLookup') {
          const q = (this.getNodeParameter('peppolQuery', i) as string).trim();
          const filters = this.getNodeParameter('peppolFilters', i, {}) as IDataObject;
          const country = String(filters.country || '')
            .trim()
            .toUpperCase();
          const qs: IDataObject = { q };
          if (/^[A-Z]{2}$/.test(country)) {
            qs.country = country;
          }

          responseData = (await this.helpers.httpRequest({
            method: 'GET',
            url: `${API_BASE}/api/v1/peppol-lookup`,
            qs,
            json: true,
          })) as IDataObject;
        } else if (operation === 'searchRules') {
          const limit = this.getNodeParameter('limit', i, 50) as number;
          const filters = this.getNodeParameter('rulesFilters', i, {}) as IDataObject;
          const q = String(filters.rulesQuery ?? '').trim();
          const standard = String(filters.rulesStandard || 'ALL');
          const qs: IDataObject = { standard, limit };
          if (q) qs.q = q;

          responseData = (await this.helpers.httpRequest({
            method: 'GET',
            url: `${API_BASE}/api/v1/rules`,
            qs,
            json: true,
          })) as IDataObject;
        } else if (operation === 'checkBalance') {
          responseData = (await this.helpers.httpRequestWithAuthentication.call(
            this,
            'invoiceSpecApi',
            {
              method: 'GET',
              url: `${API_BASE}/api/v1/wallet`,
              json: true,
            }
          )) as IDataObject;
        } else if (operation === 'validateFixXml') {
          const xml = this.getNodeParameter('xml', i) as string;
          const standard = this.getNodeParameter('standard', i, 'peppol-bis-3') as string;
          const additional = this.getNodeParameter('additionalOptions', i, {}) as IDataObject;
          const customOpId = String(additional.operationId || '').trim();
          const execId = this.getExecutionId?.() || 'manual';
          const operationId = (customOpId || `n8n:${execId}:${i}:validate:${standard}`).slice(0, 96);

          responseData = (await this.helpers.httpRequestWithAuthentication.call(
            this,
            'invoiceSpecApi',
            {
              method: 'POST',
              url: `${API_BASE}/api/v1/normalize`,
              headers: {
                'Content-Type': 'application/json',
              },
              body: {
                xml,
                standard,
                operation_id: operationId,
                page_slug: 'n8n-community-node',
              },
              json: true,
            }
          )) as IDataObject;
        } else if (operation === 'convertErpJson') {
          const targetFormat = this.getNodeParameter('targetFormat', i, 'peppol-ubl') as string;
          const rawErpJson = this.getNodeParameter('erpJson', i);
          const erpJson =
            typeof rawErpJson === 'string' ? JSON.parse(rawErpJson) : rawErpJson;
          const additional = this.getNodeParameter('additionalOptions', i, {}) as IDataObject;
          const customOpId = String(additional.operationId || '').trim();
          const execId = this.getExecutionId?.() || 'manual';
          const operationId = (customOpId || `n8n:${execId}:${i}:convert:${targetFormat}`).slice(0, 96);

          responseData = (await this.helpers.httpRequestWithAuthentication.call(
            this,
            'invoiceSpecApi',
            {
              method: 'POST',
              url: `${API_BASE}/api/v1/normalize`,
              headers: {
                'Content-Type': 'application/json',
              },
              body: {
                action: 'convert_json',
                target_format: targetFormat,
                erp_json: erpJson,
                operation_id: operationId,
                page_slug: 'n8n-community-node',
              },
              json: true,
            }
          )) as IDataObject;
        } else {
          throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, {
            itemIndex: i,
          });
        }

        returnData.push({
          json: responseData,
          pairedItem: { item: i },
        });
      } catch (error) {
        if (this.continueOnFail()) {
          returnData.push({
            json: {
              error: error instanceof Error ? error.message : String(error),
            },
            pairedItem: { item: i },
          });
          continue;
        }
        throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
      }
    }

    return [returnData];
  }
}
