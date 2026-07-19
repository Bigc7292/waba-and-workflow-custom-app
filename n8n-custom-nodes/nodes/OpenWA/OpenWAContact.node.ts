/**
 * OpenWA Contact Node
 * Contact management operations
 */

import type {
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { OpenWAApiClient } from './openwa.api';
import type { Contact } from './openwa.types';

export class OpenWAContact implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'OpenWA Contact',
    name: 'openWaContact',
    icon: 'file:openwa.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"] + " - " + ($parameter["contactId"] || $parameter["phoneNumber"] || "all")}}',
    description: 'Manage WhatsApp contacts via OpenWA API',
    defaults: {
      name: 'OpenWA Contact',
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
          { name: 'Get Contact', value: 'get', description: 'Get a contact by ID or phone number' },
          { name: 'Get All Contacts', value: 'getAll', description: 'Get all contacts' },
          { name: 'Check Number Exists', value: 'checkNumber', description: 'Check if a phone number exists on WhatsApp' },
          { name: 'Get Profile Picture', value: 'getProfilePicture', description: 'Get contact profile picture URL' },
          { name: 'Get About', value: 'getAbout', description: 'Get contact about/info status' },
          { name: 'Block Contact', value: 'block', description: 'Block a contact' },
          { name: 'Unblock Contact', value: 'unblock', description: 'Unblock a contact' },
          { name: 'Get Blocked Contacts', value: 'getBlocked', description: 'Get list of blocked contacts' },
        ],
        default: 'get',
      },
      {
        displayName: 'Session ID',
        name: 'sessionId',
        type: 'string',
        default: '',
        description: 'Session ID to use (overrides credential default)',
        placeholder: 'session_123',
      },
      // Contact ID / Phone Number
      {
        displayName: 'Contact ID / Phone Number',
        name: 'contactId',
        type: 'string',
        required: true,
        default: '',
        description: 'Contact ID (e.g., 15551234567@c.us) or phone number',
        placeholder: '15551234567@c.us',
        displayOptions: {
          show: {
            operation: ['get', 'checkNumber', 'getProfilePicture', 'getAbout', 'block', 'unblock'],
          },
        },
      },
      {
        displayName: 'Phone Number',
        name: 'phoneNumber',
        type: 'string',
        required: true,
        default: '',
        description: 'Phone number in international format (e.g., 15551234567)',
        placeholder: '15551234567',
        displayOptions: {
          show: {
            operation: ['checkNumber'],
          },
        },
      },
      // Get All options
      {
        displayName: 'Return All',
        name: 'returnAll',
        type: 'boolean',
        default: false,
        description: 'Whether to return all contacts or only up to a given limit',
        displayOptions: { show: { operation: ['getAll'] } },
      },
      {
        displayName: 'Limit',
        name: 'limit',
        type: 'number',
        default: 100,
        description: 'Max number of contacts to return',
        typeOptions: { minValue: 1 },
        displayOptions: {
          show: {
            operation: ['getAll'],
            returnAll: [false],
          },
        },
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

        if (sessionId) {
          client.setSessionId(sessionId);
        }

        let result: any;

        switch (operation) {
          case 'get': {
            const contactId = this.getNodeParameter('contactId', i) as string;
            result = await client.getContact(contactId);
            break;
          }

          case 'getAll': {
            const returnAll = this.getNodeParameter('returnAll', i) as boolean;
            const limit = this.getNodeParameter('limit', i) as number;

            if (returnAll) {
              result = await client.getAllContacts();
            } else {
              // For pagination, we'd need to implement it in the API client
              result = await client.getAllContacts();
            }
            break;
          }

          case 'checkNumber': {
            const phoneNumber = this.getNodeParameter('phoneNumber', i) as string;
            // Normalize phone number to contact ID format
            const contactId = phoneNumber.includes('@') ? phoneNumber : `${phoneNumber}@c.us`;
            result = await client.checkNumberStatus(contactId);
            break;
          }

          case 'getProfilePicture': {
            const contactId = this.getNodeParameter('contactId', i) as string;
            result = await client.getProfilePicture(contactId);
            break;
          }

          case 'getAbout': {
            const contactId = this.getNodeParameter('contactId', i) as string;
            // Use getContact to get about info
            result = await client.getContact(contactId);
            break;
          }

          case 'block': {
            const contactId = this.getNodeParameter('contactId', i) as string;
            result = await client.blockContact(contactId);
            break;
          }

          case 'unblock': {
            const contactId = this.getNodeParameter('contactId', i) as string;
            result = await client.unblockContact(contactId);
            break;
          }

          case 'getBlocked': {
            result = await client.getBlockedContacts();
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
          throw new NodeOperationError(this.getNode(), result.error || `Failed to ${operation} contact`, { itemIndex: i });
        }

        const outputData: any = {
          success: true,
          operation,
          ...result.data,
        };

        // For getAll, wrap contacts in array
        if (operation === 'getAll' && Array.isArray(result.data)) {
          outputData.contacts = result.data;
          outputData.count = result.data.length;
        }

        // For checkNumber, extract relevant info
        if (operation === 'checkNumber' && result.data) {
          outputData.number = result.data;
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