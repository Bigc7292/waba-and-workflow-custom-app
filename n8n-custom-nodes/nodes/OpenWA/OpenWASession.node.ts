/**
 * OpenWA Session Management Node
 * Create, manage, and monitor WhatsApp sessions
 */

import type {
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { OpenWAApiClient } from './openwa.api';
import type { CreateSessionOptions, SessionInfo, SessionStatus } from './openwa.types';

export class OpenWASession implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'OpenWA Session',
    name: 'openWaSession',
    icon: 'file:openwa.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description: 'Manage WhatsApp sessions via OpenWA API',
    defaults: {
      name: 'OpenWA Session',
    },
    usableAsTool: true,
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [
      {
        name: 'openWaApi',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'Create Session', value: 'create', description: 'Create a new WhatsApp session' },
          { name: 'Get Session Status', value: 'getStatus', description: 'Get current session status and info' },
          { name: 'Get All Sessions', value: 'getAll', description: 'List all sessions' },
          { name: 'Get QR Code', value: 'getQR', description: 'Get QR code for authentication' },
          { name: 'Get Pairing Code', value: 'getPairingCode', description: 'Get phone pairing code' },
          { name: 'Logout Session', value: 'logout', description: 'Log out the current session' },
          { name: 'Delete Session', value: 'delete', description: 'Delete the session completely' },
          { name: 'Health Check', value: 'healthCheck', description: 'Check session health and connectivity' },
        ],
        default: 'create',
      },
      {
        displayName: 'Session ID',
        name: 'sessionId',
        type: 'string',
        default: '',
        description: 'Session ID (required for most operations, optional for create)',
        placeholder: 'session_123',
        required: false,
        displayOptions: {
          show: {
            operation: ['getStatus', 'getQR', 'logout', 'delete', 'healthCheck'],
          },
        },
      },
      // Create session options
      {
        displayName: 'Session ID (New)',
        name: 'newSessionId',
        type: 'string',
        required: true,
        default: '',
        description: 'Unique ID for the new session',
        placeholder: 'my_session_1',
        displayOptions: { show: { operation: ['create'] } },
      },
      {
        displayName: 'Auth Strategy',
        name: 'authStrategy',
        type: 'options',
        options: [
          { name: 'QR Code', value: 'qr', description: 'Scan QR code with WhatsApp' },
          { name: 'Phone Pairing', value: 'pairing', description: 'Use phone number pairing code' },
        ],
        default: 'qr',
        description: 'Authentication method for the session',
        displayOptions: { show: { operation: ['create'] } },
      },
      {
        displayName: 'Phone Number',
        name: 'phoneNumber',
        type: 'string',
        default: '',
        description: 'Phone number for pairing (e.g., 15551234567)',
        placeholder: '15551234567',
        displayOptions: {
          show: {
            operation: ['create'],
            authStrategy: ['pairing'],
          },
        },
      },
      {
        displayName: 'Multi-Device',
        name: 'multiDevice',
        type: 'boolean',
        default: true,
        description: 'Use multi-device beta',
        displayOptions: { show: { operation: ['create'] } },
      },
      {
        displayName: 'Headless',
        name: 'headless',
        type: 'boolean',
        default: true,
        description: 'Run browser in headless mode',
        displayOptions: { show: { operation: ['create'] } },
      },
      {
        displayName: 'QR Timeout (ms)',
        name: 'qrTimeout',
        type: 'number',
        default: 60000,
        description: 'Timeout for QR code generation',
        displayOptions: { show: { operation: ['create'] } },
      },
      {
        displayName: 'Restart on Crash',
        name: 'restartOnCrash',
        type: 'boolean',
        default: true,
        description: 'Automatically restart session on crash',
        displayOptions: { show: { operation: ['create'] } },
      },
      {
        displayName: 'Cache Enabled',
        name: 'cacheEnabled',
        type: 'boolean',
        default: true,
        description: 'Enable session caching',
        displayOptions: { show: { operation: ['create'] } },
      },
      // QR Code options
      {
        displayName: 'Format',
        name: 'qrFormat',
        type: 'options',
        options: [
          { name: 'SVG', value: 'svg' },
          { name: 'PNG', value: 'png' },
          { name: 'Base64', value: 'base64' },
          { name: 'Terminal', value: 'terminal' },
        ],
        default: 'svg',
        description: 'QR code image format',
        displayOptions: { show: { operation: ['getQR'] } },
      },
      {
        displayName: 'Small',
        name: 'qrSmall',
        type: 'boolean',
        default: false,
        description: 'Generate smaller QR code',
        displayOptions: { show: { operation: ['getQR'] } },
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];

    for (let i = 0; i < items.length; i++) {
      try {
        const operation = this.getNodeParameter('operation', i) as string;
        const sessionId = this.getNodeParameter('sessionId', i) as string;

        const credentials = await this.getCredentials('openWaApi');
        const client = new OpenWAApiClient(credentials as any);

        if (sessionId && operation !== 'create' && operation !== 'getAll') {
          client.setSessionId(sessionId);
        }

        let result: any;

        switch (operation) {
          case 'create': {
            const newSessionId = this.getNodeParameter('newSessionId', i) as string;
            const authStrategy = this.getNodeParameter('authStrategy', i) as 'qr' | 'pairing';
            const phoneNumber = this.getNodeParameter('phoneNumber', i) as string;
            const multiDevice = this.getNodeParameter('multiDevice', i) as boolean;
            const headless = this.getNodeParameter('headless', i) as boolean;
            const qrTimeout = this.getNodeParameter('qrTimeout', i) as number;
            const restartOnCrash = this.getNodeParameter('restartOnCrash', i) as boolean;
            const cacheEnabled = this.getNodeParameter('cacheEnabled', i) as boolean;

            const options: CreateSessionOptions = {
              sessionId: newSessionId,
              authStrategy,
              phoneNumber: authStrategy === 'pairing' ? phoneNumber : undefined,
              multiDevice,
              headless,
              qrTimeout,
              restartOnCrash,
              cacheEnabled,
            };

            result = await client.createSession(options);
            break;
          }

          case 'getStatus': {
            result = await client.getSessionStatus(sessionId);
            break;
          }

          case 'getAll': {
            result = await client.getAllSessions();
            break;
          }

          case 'getQR': {
            const format = this.getNodeParameter('qrFormat', i) as string;
            const small = this.getNodeParameter('qrSmall', i) as boolean;
            result = await client.getQRCode(sessionId, { format: format as any, small });
            break;
          }

          case 'getPairingCode': {
            const phoneNumber = this.getNodeParameter('phoneNumber', i) as string;
            if (!phoneNumber) {
              throw new NodeOperationError(this.getNode(), 'Phone number is required for pairing code', { itemIndex: i });
            }
            result = await client.getPairingCode({ phoneNumber });
            break;
          }

          case 'logout': {
            result = await client.logoutSession(sessionId);
            break;
          }

          case 'delete': {
            result = await client.deleteSession(sessionId);
            break;
          }

          case 'healthCheck': {
            result = await client.healthCheck(sessionId);
            break;
          }

          default:
            throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, { itemIndex: i });
        }

        if (!result.success) {
          if (this.continueOnFail()) {
            returnData.push({
              json: {
                success: false,
                error: result.error,
                operation,
              },
            });
            continue;
          }
          throw new NodeOperationError(this.getNode(), result.error || `Failed to ${operation} session`, { itemIndex: i });
        }

        const outputData: any = {
          success: true,
          operation,
          ...result.data,
        };

        // For getAll, wrap sessions
        if (operation === 'getAll' && Array.isArray(result.data)) {
          outputData.sessions = result.data;
          outputData.count = result.data.length;
        }

        // For getStatus, the status is in result.data
        if (operation === 'getStatus' && result.data) {
          outputData.session = result.data;
        }

        // For getQR, include QR code data
        if (operation === 'getQR' && result.data) {
          outputData.qrCode = result.data.qrCode;
        }

        // For getPairingCode, include pairing code
        if (operation === 'getPairingCode' && result.data) {
          outputData.pairingCode = result.data.pairingCode;
        }

        returnData.push({ json: outputData });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        if (this.continueOnFail()) {
          returnData.push({
            json: {
              success: false,
              error: errorMessage,
            },
          });
          continue;
        }
        throw error;
      }
    }

    return [returnData];
  }
}