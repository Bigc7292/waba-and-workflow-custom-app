import type {
  IHookFunctions,
  INodeType,
  INodeTypeDescription,
  IWebhookFunctions,
  IWebhookResponseData,
  IDataObject,
  INodePropertyOptions,
  NodeOperationError,
} from 'n8n-workflow';
import { NodeOperationError as N8nNodeOperationError } from 'n8n-workflow';

import { OpenWAApiClient } from './openwa.api';
import type {
  OpenWAEventType,
  OpenWAApiCredentials,
} from './openwa.types';

export class OpenWATrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'OpenWA Trigger',
    name: 'openWaTrigger',
    icon: 'file:openwa.svg',
    group: ['trigger'],
    version: 1,
    subtitle: '={{$parameter["event"]}}',
    description: 'Trigger workflows on WhatsApp events via OpenWA webhooks',
    defaults: {
      name: 'OpenWA Trigger',
    },
    inputs: [],
    outputs: ['main'],
    credentials: [
      {
        name: 'openWaApi',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Session ID',
        name: 'sessionId',
        type: 'string',
        default: '',
        description: 'Session ID to listen to (overrides default from credentials)',
        placeholder: 'my-session',
      },
      {
        displayName: 'Events',
        name: 'events',
        type: 'multiOptions',
        options: [
          { name: 'All Events', value: 'all' },
          { name: 'Message Received', value: 'message.received' },
          { name: 'Message Sent', value: 'message.sent' },
          { name: 'Message ACK', value: 'message.ack' },
          { name: 'Chat New', value: 'chat.new' },
          { name: 'Contact New', value: 'contact.new' },
          { name: 'Group New', value: 'group.new' },
          { name: 'Group Participants Changed', value: 'group.participants.changed' },
          { name: 'Session Status', value: 'session.status' },
          { name: 'Device Battery', value: 'device.battery' },
          { name: 'Device Charging', value: 'device.charging' },
          { name: 'QR Updated', value: 'qr.updated' },
          { name: 'State Changed', value: 'state.changed' },
        ],
        default: ['all'],
        description: 'Events to listen for',
      },
      {
        displayName: 'Message Types',
        name: 'messageTypes',
        type: 'multiOptions',
        options: [
          { name: 'Chat', value: 'chat' },
          { name: 'Image', value: 'image' },
          { name: 'Video', value: 'video' },
          { name: 'Audio', value: 'audio' },
          { name: 'Document', value: 'document' },
          { name: 'Location', value: 'location' },
          { name: 'Contact', value: 'vcard' },
          { name: 'Sticker', value: 'sticker' },
          { name: 'Reaction', value: 'reaction' },
          { name: 'Buttons Response', value: 'buttons_response' },
          { name: 'List Response', value: 'list_response' },
          { name: 'Template', value: 'template' },
        ],
        default: [],
        description: 'Filter by message types (empty = all)',
        displayOptions: {
          show: {
            events: ['message.received', 'message.sent', 'any'],
          },
        },
      },
      {
        displayName: 'Chat Types',
        name: 'chatTypes',
        type: 'multiOptions',
        options: [
          { name: 'Individual', value: 'individual' },
          { name: 'Group', value: 'group' },
        ],
        default: [],
        description: 'Filter by chat type',
        displayOptions: {
          show: {
            events: ['message.received', 'message.sent', 'any'],
          },
        },
      },
      {
        displayName: 'From Me',
        name: 'fromMe',
        type: 'options',
        options: [
          { name: 'All', value: 'all' },
          { name: 'Incoming Only', value: 'incoming' },
          { name: 'Outgoing Only', value: 'outgoing' },
        ],
        default: 'all',
        description: 'Filter by message direction',
        displayOptions: {
          show: {
            events: ['message.received', 'message.sent', 'any'],
          },
        },
      },
      {
        displayName: 'Include Content',
        name: 'includeContent',
        type: 'boolean',
        default: true,
        description: 'Whether to include full message content in output',
      },
      {
        displayName: 'Verify Signature',
        name: 'verifySignature',
        type: 'boolean',
        default: true,
        description: 'Verify webhook signature for security',
        displayOptions: {
          show: {
            events: ['message.received', 'message.sent', 'any'],
          },
        },
      },
    ],
  };

  webhookMethods = {
    default: {
      async checkExists(this: IHookFunctions): Promise<boolean> {
        const webhookUrl = this.getNodeWebhookUrl('default') as string;
        const credentials = await this.getCredentials('openWaApi');
        const client = new OpenWAApiClient(credentials as any);

        try {
          const response = await client.request<{ success: boolean; data: any[] }>('GET', `/api/webhooks?url=${encodeURIComponent(webhookUrl)}`);
          const success = response.success === true;
          const result = (success && response.data && Array.isArray(response.data) && response.data.length > 0) ? true : false;
          return result;
        } catch {
          return false;
        }
      },

      async create(this: IHookFunctions): Promise<boolean> {
        const webhookUrl = this.getNodeWebhookUrl('default') as string;
        const credentials = await this.getCredentials('openWaApi');
        const client = new OpenWAApiClient(credentials as any);

        const eventsRaw = this.getNodeParameter('events') as string[];
        const events = Array.isArray(eventsRaw) ? eventsRaw : [eventsRaw];
        const sessionId = this.getNodeParameter('sessionId') as string;

        const webhookData = {
          url: webhookUrl,
          events: events.includes('all') ? 'all' : events,
          sessionId: sessionId || credentials.sessionId,
        };

        try {
          const response = await client.request('POST', '/api/webhooks', webhookData);
          return response.success;
        } catch {
          return false;
        }
      },

      async delete(this: IHookFunctions): Promise<boolean> {
        const webhookUrl = this.getNodeWebhookUrl('default') as string;
        const credentials = await this.getCredentials('openWaApi');
        const client = new OpenWAApiClient(credentials as any);

        try {
          const listResponse = await client.request('GET', `/api/webhooks?url=${encodeURIComponent(webhookUrl)}`);
          if (listResponse.success && listResponse.data && Array.isArray(listResponse.data)) {
            for (const webhook of listResponse.data) {
              await client.request('DELETE', `/api/webhooks/${webhook.id}`);
            }
          }
          return true;
        } catch {
          return false;
        }
      },
    },
  };

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    const body = this.getBodyData() as any;
    const headerData = this.getHeaderData() as any;
    const credentials = await this.getCredentials('openWaApi');
    const client = new OpenWAApiClient(credentials as any);

    const verifySignature = this.getNodeParameter('verifySignature', true) as boolean;
    if (verifySignature && credentials.webhookSecret) {
      const signature = headerData['x-webhook-signature'] as string;
      const payload = JSON.stringify(body);
      if (!client.verifyWebhookSignature(payload, signature)) {
        return {
          workflowData: [[{ json: { error: 'Invalid webhook signature' } }]],
          noWebhookResponse: true,
        };
      }
    }

    const webhookEvent = body.event as string;
    const allowedEventsRaw = this.getNodeParameter('events') as string[];
    const allowedEvents = Array.isArray(allowedEventsRaw) ? allowedEventsRaw : [allowedEventsRaw];

    if (!allowedEvents.includes('all') && !allowedEvents.includes(webhookEvent)) {
      return {
        noWebhookResponse: true,
      };
    }

    const sessionId = this.getNodeParameter('sessionId') as string;
    if (sessionId && body.sessionId !== sessionId) {
      return {
        noWebhookResponse: true,
      };
    }

    const includeContent = this.getNodeParameter('includeContent', true) as boolean;

    let outputData: IDataObject = {
      event: webhookEvent,
      sessionId: body.sessionId,
      webhookId: body.webhookId,
      timestamp: body.timestamp,
      payload: body.payload,
    };

    if (webhookEvent === 'message.received' || webhookEvent === 'message.sent' || webhookEvent === 'message.deleted') {
      const message = body.payload as any;
      const messageTypes = this.getNodeParameter('messageTypes', []) as string[];
      const chatTypes = this.getNodeParameter('chatTypes', []) as string[];
      const fromMe = this.getNodeParameter('fromMe', 'all') as string;

      if (messageTypes.length > 0 && !messageTypes.includes(message.type)) {
        return { noWebhookResponse: true };
      }

      if (chatTypes.length > 0) {
        const isGroup = message.isGroupMsg || message.chat?.isGroup;
        const chatType = isGroup ? 'group' : 'individual';
        if (!chatTypes.includes(chatType)) {
          return { noWebhookResponse: true };
        }
      }

      if (fromMe !== 'all') {
        const isFromMe = message.fromMe || message.self === 'out';
        if ((fromMe === 'incoming' && isFromMe) || (fromMe === 'outgoing' && !isFromMe)) {
          return { noWebhookResponse: true };
        }
      }

      if (!includeContent) {
        outputData = {
          ...outputData,
          payload: {
            id: message.id,
            type: message.type,
            from: message.from,
            to: message.to,
            chatId: message.chatId,
            timestamp: message.timestamp,
            fromMe: message.fromMe,
            isGroupMsg: message.isGroupMsg,
          },
        };
      }
    }

    return {
      workflowData: [[{ json: outputData }]],
    };
  }
}