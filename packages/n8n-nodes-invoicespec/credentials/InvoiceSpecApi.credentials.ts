import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  Icon,
  INodeProperties,
} from 'n8n-workflow';

export class InvoiceSpecApi implements ICredentialType {
  name = 'invoiceSpecApi';
  displayName = 'InvoiceSpec API';
  icon: Icon = { light: 'file:invoicespec.svg', dark: 'file:invoicespec.svg' };
  documentationUrl = 'https://invoicespec.dev';
  properties: INodeProperties[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      placeholder: 'isk_live_...',
      description:
        'Your InvoiceSpec API key (isk_live_*). Required for XML Auto-Fix and Stripe/Shopify JSON-to-XML conversion. Get your free key and credit packs at https://invoicespec.dev/.',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        'x-api-key': '={{$credentials.apiKey}}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: 'https://invoicespec.dev',
      url: '/api/v1/wallet',
      method: 'GET',
    },
    rules: [
      {
        type: 'responseSuccessBody',
        properties: {
          key: 'paddle_enabled',
          value: true,
          message:
            'Invalid InvoiceSpec API key. Expected a valid isk_live_* key from https://invoicespec.dev/',
        },
      },
    ],
  };
}
