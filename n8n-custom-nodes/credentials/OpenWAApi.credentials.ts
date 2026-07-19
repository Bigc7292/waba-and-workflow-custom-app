import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

export class OpenWAApi implements ICredentialType {
  name = 'openWaApi';

  displayName = 'OpenWA API';

  documentationUrl = 'https://github.com/open-wa/wa-automate-nodejs';

  properties: INodeProperties[] = [
    {
      displayName: 'Base URL',
      name: 'baseUrl',
      type: 'string',
      default: 'http://localhost:3000',
      required: true,
      description: 'Base URL of your OpenWA API server (e.g., http://localhost:3000)',
      placeholder: 'http://localhost:3000',
    },
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: false,
      description: 'API key for authentication (if enabled on your OpenWA server)',
    },
    {
      displayName: 'Session ID',
      name: 'sessionId',
      type: 'string',
      default: '',
      required: false,
      description: 'Default session ID to use (can be overridden per node)',
    },
    {
      displayName: 'Webhook Secret',
      name: 'webhookSecret',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: false,
      description: 'Secret for verifying webhook signatures',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        Authorization: '=Bearer {{$credentials.apiKey}}',
        'x-session-id': '={{$credentials.sessionId}}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.baseUrl}}',
      url: '/api/health',
      method: 'GET',
      ignoreHttpStatusErrors: true,
    },
    rules: [
      {
        type: 'responseSuccessBody',
        properties: {
          key: 'status',
          value: 'ok',
          message: 'OpenWA API is healthy',
        },
      },
    ],
  };
}