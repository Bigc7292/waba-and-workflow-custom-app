/**
 * OpenWA Chat Node
 * Chat management operations
 */

import type {
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { OpenWAApiClient } from './openwa.api';
import type { Chat, ChatListOptions } from './openwa.types';

export class OpenWAChat implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'OpenWA Chat',
    name: 'openWaChat',
    icon: 'file:openwa.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"] + " - " + ($parameter["chatId"] || "all")}}',
    description: 'Manage WhatsApp chats via OpenWA API',
    defaults: {
      name: 'OpenWA Chat',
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
          { name: 'Get Chat', value: 'get', description: 'Get a chat by ID' },
          { name: 'Get All Chats', value: 'getAll', description: 'Get all chats with pagination and filters' },
          { name: 'Archive Chat', value: 'archive', description: 'Archive or unarchive a chat' },
          { name: 'Pin Chat', value: 'pin', description: 'Pin or unpin a chat' },
          { name: 'Mark as Read/Unread', value: 'markRead', description: 'Mark chat as read or unread' },
          { name: 'Delete Chat', value: 'delete', description: 'Delete a chat' },
          { name: 'Clear Messages', value: 'clear', description: 'Clear all messages in a chat' },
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
      // Chat ID
      {
        displayName: 'Chat ID',
        name: 'chatId',
        type: 'string',
        required: true,
        default: '',
        description: 'Chat ID (e.g., 15551234567@c.us or group ID)',
        placeholder: '15551234567@c.us',
        displayOptions: {
          show: {
            operation: ['get', 'archive', 'pin', 'markRead', 'delete', 'clear'],
          },
        },
      },
      // Archive options
      {
        displayName: 'Archive',
        name: 'archive',
        type: 'boolean',
        default: true,
        description: 'Whether to archive (true) or unarchive (false)',
        displayOptions: { show: { operation: ['archive'] } },
      },
      // Pin options
      {
        displayName: 'Pin',
        name: 'pin',
        type: 'boolean',
        default: true,
        description: 'Whether to pin (true) or unpin (false)',
        displayOptions: { show: { operation: ['pin'] } },
      },
      // Mark read options
      {
        displayName: 'Mark as Read',
        name: 'markRead',
        type: 'boolean',
        default: true,
        description: 'Whether to mark as read (true) or unread (false)',
        displayOptions: { show: { operation: ['markRead'] } },
      },
      // Delete options
      {
        displayName: 'Delete Messages',
        name: 'deleteMessages',
        type: 'boolean',
        default: false,
        description: 'Also delete messages in the chat',
        displayOptions: { show: { operation: ['delete'] } },
      },
      // Get All options
      {
        displayName: 'Return All',
        name: 'returnAll',
        type: 'boolean',
        default: false,
        description: 'Whether to return all chats or only up to a given limit',
        displayOptions: { show: { operation: ['getAll'] } },
      },
      {
        displayName: 'Limit',
        name: 'limit',
        type: 'number',
        default: 50,
        description: 'Max number of chats to return',
        typeOptions: { minValue: 1 },
        displayOptions: {
          show: {
            operation: ['getAll'],
            returnAll: [false],
          },
        },
      },
      {
        displayName: 'Only Unread',
        name: 'onlyUnread',
        type: 'boolean',
        default: false,
        description: 'Only return unread chats',
        displayOptions: { show: { operation: ['getAll'] } },
      },
      {
        displayName: 'Only Groups',
        name: 'onlyGroups',
        type: 'boolean',
        default: false,
        description: 'Only return group chats',
        displayOptions: { show: { operation: ['getAll'] } },
      },
      {
        displayName: 'Only Archived',
        name: 'onlyArchived',
        type: 'boolean',
        default: false,
        description: 'Only return archived chats',
        displayOptions: { show: { operation: ['getAll'] } },
      },
      {
        displayName: 'Only Pinned',
        name: 'onlyPinned',
        type: 'boolean',
        default: false,
        description: 'Only return pinned chats',
        displayOptions: { show: { operation: ['getAll'] } },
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
            const chatId = this.getNodeParameter('chatId', i) as string;
            result = await client.getChat(chatId);
            break;
          }

          case 'getAll': {
            const returnAll = this.getNodeParameter('returnAll', i) as boolean;
            const limit = this.getNodeParameter('limit', i) as number;
            const onlyUnread = this.getNodeParameter('onlyUnread', i) as boolean;
            const onlyGroups = this.getNodeParameter('onlyGroups', i) as boolean;
            const onlyArchived = this.getNodeParameter('onlyArchived', i) as boolean;
            const onlyPinned = this.getNodeParameter('onlyPinned', i) as boolean;

            const options: ChatListOptions = {
              limit: returnAll ? undefined : limit,
              onlyUnread,
              onlyGroups,
              onlyArchived,
              onlyPinned,
            };

            result = await client.getAllChats(options);
            break;
          }

          case 'archive': {
            const chatId = this.getNodeParameter('chatId', i) as string;
            const archive = this.getNodeParameter('archive', i) as boolean;
            result = await client.archiveChat(chatId, archive);
            break;
          }

          case 'pin': {
            const chatId = this.getNodeParameter('chatId', i) as string;
            const pin = this.getNodeParameter('pin', i) as boolean;
            result = await client.pinChat(chatId, pin);
            break;
          }

          case 'markRead': {
            const chatId = this.getNodeParameter('chatId', i) as string;
            const read = this.getNodeParameter('markRead', i) as boolean;
            result = await client.markChatAsRead(chatId, read);
            break;
          }

          case 'delete': {
            const chatId = this.getNodeParameter('chatId', i) as string;
            const deleteMessages = this.getNodeParameter('deleteMessages', i) as boolean;
            result = await client.deleteChat(chatId, deleteMessages);
            break;
          }

          case 'clear': {
            const chatId = this.getNodeParameter('chatId', i) as string;
            result = await client.clearChatMessages(chatId);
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
          throw new NodeOperationError(this.getNode(), result.error || `Failed to ${operation} chat`, { itemIndex: i });
        }

        const outputData: any = {
          success: true,
          operation,
          ...result.data,
        };

        // For getAll, wrap chats array
        if (operation === 'getAll' && Array.isArray(result.data)) {
          outputData.chats = result.data;
          outputData.count = result.data.length;
        }

        // For get, the chat is already in result.data
        if (operation === 'get' && result.data) {
          outputData.chat = result.data;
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