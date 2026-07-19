/**
 * OpenWA Send Message Node
 * Send various types of messages via OpenWA API
 */

import type {
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  INodeProperties,
  INodePropertyOptions,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { OpenWAApiClient } from './openwa.api';
import type { SendMessageOptions, MediaInput, MessageOptions } from './openwa.types';

export class OpenWASendMessage implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'OpenWA Send Message',
    name: 'openWaSendMessage',
    icon: 'file:openwa.svg',
    group: ['output'],
    version: 1,
    subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
    description: 'Send WhatsApp messages via OpenWA API',
    defaults: {
      name: 'OpenWA Send Message',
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
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'Text', value: 'text' },
          { name: 'Image', value: 'image' },
          { name: 'Video', value: 'video' },
          { name: 'Audio', value: 'audio' },
          { name: 'Document', value: 'document' },
          { name: 'Location', value: 'location' },
          { name: 'Contact', value: 'contact' },
          { name: 'Sticker', value: 'sticker' },
          { name: 'Reaction', value: 'reaction' },
          { name: 'Button', value: 'button' },
          { name: 'List', value: 'list' },
          { name: 'Template', value: 'template' },
        ],
        default: 'text',
      },
      // Operation (hidden, derived from resource)
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: {
          show: {
            resource: ['text', 'image', 'video', 'audio', 'document', 'location', 'contact', 'sticker', 'reaction', 'button', 'list', 'template'],
          },
        },
        options: [
          { name: 'Send', value: 'send' },
        ],
        default: 'send',
      },
      // Session ID
      {
        displayName: 'Session ID',
        name: 'sessionId',
        type: 'string',
        default: '',
        description: 'Session ID to use (overrides credential default)',
        placeholder: 'session_123',
      },
      // Chat ID / Phone Number
      {
        displayName: 'Chat ID / Phone Number',
        name: 'chatId',
        type: 'string',
        required: true,
        default: '',
        description: 'Chat ID, phone number (e.g., 15551234567@c.us), or group ID',
        placeholder: '15551234567@c.us',
      },
      // Text message
      {
        displayName: 'Text',
        name: 'text',
        type: 'string',
        required: true,
        default: '',
        description: 'Message text',
        displayOptions: {
          show: {
            resource: ['text'],
          },
        },
      },
      // Media (for image, video, audio, document, sticker)
      {
        displayName: 'Media',
        name: 'media',
        type: 'string',
        required: true,
        default: '',
        description: 'Media source: URL, base64 data URL, or binary property name',
        placeholder: 'https://example.com/image.jpg or data:image/jpeg;base64,... or binaryPropertyName',
        displayOptions: {
          show: {
            resource: ['image', 'video', 'audio', 'document', 'sticker'],
          },
        },
      },
      // Caption
      {
        displayName: 'Caption',
        name: 'caption',
        type: 'string',
        default: '',
        description: 'Caption for media messages',
        displayOptions: {
          show: {
            resource: ['image', 'video', 'document'],
          },
        },
      },
      // File name
      {
        displayName: 'File Name',
        name: 'fileName',
        type: 'string',
        default: '',
        description: 'File name for document/media',
        displayOptions: {
          show: {
            resource: ['document', 'video', 'audio', 'image'],
          },
        },
      },
      // MIME type
      {
        displayName: 'MIME Type',
        name: 'mimeType',
        type: 'string',
        default: '',
        description: 'MIME type (auto-detected if not provided)',
        displayOptions: {
          show: {
            resource: ['document', 'video', 'audio', 'image'],
          },
        },
      },
      // Location
      {
        displayName: 'Latitude',
        name: 'latitude',
        type: 'number',
        required: true,
        default: 0,
        description: 'Latitude coordinate',
        typeOptions: { minValue: -90, maxValue: 90 },
        displayOptions: { show: { resource: ['location'] } },
      },
      {
        displayName: 'Longitude',
        name: 'longitude',
        type: 'number',
        required: true,
        default: 0,
        description: 'Longitude coordinate',
        typeOptions: { minValue: -180, maxValue: 180 },
        displayOptions: { show: { resource: ['location'] } },
      },
      {
        displayName: 'Location Name',
        name: 'locationName',
        type: 'string',
        default: '',
        description: 'Location name',
        displayOptions: { show: { resource: ['location'] } },
      },
      {
        displayName: 'Address',
        name: 'address',
        type: 'string',
        default: '',
        description: 'Formatted address',
        displayOptions: { show: { resource: ['location'] } },
      },
      // Contact
      {
        displayName: 'Contact Phone',
        name: 'contactPhone',
        type: 'string',
        required: true,
        default: '',
        description: 'Contact phone number in international format',
        displayOptions: { show: { resource: ['contact'] } },
      },
      {
        displayName: 'Contact First Name',
        name: 'contactFirstName',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['contact'] } },
      },
      {
        displayName: 'Contact Last Name',
        name: 'contactLastName',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['contact'] } },
      },
      {
        displayName: 'Contact Company',
        name: 'contactCompany',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['contact'] } },
      },
      {
        displayName: 'Contact Email',
        name: 'contactEmail',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['contact'] } },
      },
      {
        displayName: 'Contact URL',
        name: 'contactUrl',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['contact'] } },
      },
      {
        displayName: 'Contact Address',
        name: 'contactAddress',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['contact'] } },
      },
      // Sticker options
      {
        displayName: 'Send as Voice',
        name: 'sendAudioAsVoice',
        type: 'boolean',
        default: false,
        description: 'Send audio as voice message',
        displayOptions: { show: { resource: ['audio'] } },
      },
      {
        displayName: 'Send as GIF',
        name: 'sendVideoAsGif',
        type: 'boolean',
        default: false,
        description: 'Send video as GIF',
        displayOptions: { show: { resource: ['video'] } },
      },
      {
        displayName: 'Send as Document',
        name: 'sendMediaAsDocument',
        type: 'boolean',
        default: false,
        description: 'Send media as document instead of native type',
        displayOptions: { show: { resource: ['image', 'video', 'audio'] } },
      },
      {
        displayName: 'Send as Sticker',
        name: 'sendMediaAsSticker',
        type: 'boolean',
        default: false,
        description: 'Convert and send media as sticker',
        displayOptions: { show: { resource: ['image', 'video'] } },
      },
      {
        displayName: 'Sticker Author',
        name: 'stickerAuthor',
        type: 'string',
        default: '',
        description: 'Sticker pack author name',
        displayOptions: { show: { resource: ['sticker'] } },
      },
      {
        displayName: 'Sticker Pack',
        name: 'stickerPack',
        type: 'string',
        default: '',
        description: 'Sticker pack name',
        displayOptions: { show: { resource: ['sticker'] } },
      },
      {
        displayName: 'Sticker Categories',
        name: 'stickerCategories',
        type: 'string',
        default: '',
        description: 'Comma-separated sticker categories',
        displayOptions: { show: { resource: ['sticker'] } },
      },
      // Reaction
      {
        displayName: 'Reaction Emoji',
        name: 'reactionEmoji',
        type: 'string',
        required: true,
        default: '👍',
        description: 'Emoji reaction to send',
        displayOptions: { show: { resource: ['reaction'] } },
      },
      {
        displayName: 'Message ID to React To',
        name: 'messageId',
        type: 'string',
        required: true,
        default: '',
        description: 'ID of the message to react to',
        displayOptions: { show: { resource: ['reaction'] } },
      },
      // Button message
      {
        displayName: 'Button Text',
        name: 'buttonText',
        type: 'string',
        required: true,
        default: '',
        description: 'Main button text',
        displayOptions: { show: { resource: ['button'] } },
      },
      {
        displayName: 'Buttons',
        name: 'buttons',
        type: 'fixedCollection',
        typeOptions: { multipleValues: true },
        default: {},
        options: [
          {
            name: 'buttonItems',
            displayName: 'Buttons',
            values: [
              {
                displayName: 'Button ID',
                name: 'id',
                type: 'string',
                required: true,
                default: '',
              },
              {
                displayName: 'Button Text',
                name: 'text',
                type: 'string',
                required: true,
                default: '',
              },
              {
                displayName: 'Type',
                name: 'type',
                type: 'options',
                options: [
                  { name: 'Reply', value: 'reply' },
                  { name: 'URL', value: 'url' },
                  { name: 'Call', value: 'call' },
                  { name: 'Copy', value: 'copy' },
                ],
                default: 'reply',
              },
              {
                displayName: 'URL',
                name: 'url',
                type: 'string',
                default: '',
                displayOptions: { show: { type: ['url'] } },
              },
              {
                displayName: 'Phone Number',
                name: 'phoneNumber',
                type: 'string',
                default: '',
                displayOptions: { show: { type: ['call'] } },
              },
            ],
          },
        ],
        displayOptions: { show: { resource: ['button'] } },
      },
      // List message
      {
        displayName: 'List Title',
        name: 'listTitle',
        type: 'string',
        required: true,
        default: '',
        description: 'Title of the list message',
        displayOptions: { show: { resource: ['list'] } },
      },
      {
        displayName: 'List Button Text',
        name: 'listButtonText',
        type: 'string',
        required: true,
        default: 'Select Option',
        description: 'Text on the button that opens the list',
        displayOptions: { show: { resource: ['list'] } },
      },
      {
        displayName: 'List Sections',
        name: 'listSections',
        type: 'fixedCollection',
        typeOptions: { multipleValues: true },
        default: {},
        options: [
          {
            name: 'sectionItems',
            displayName: 'Sections',
            values: [
              {
                displayName: 'Section Title',
                name: 'title',
                type: 'string',
                required: true,
                default: '',
              },
              {
                displayName: 'Rows',
                name: 'rows',
                type: 'fixedCollection',
                typeOptions: { multipleValues: true },
                default: {},
                options: [
                  {
                    name: 'rowItems',
                    displayName: 'Rows',
                    values: [
                      {
                        displayName: 'Row ID',
                        name: 'id',
                        type: 'string',
                        required: true,
                        default: '',
                      },
                      {
                        displayName: 'Row Title',
                        name: 'title',
                        type: 'string',
                        required: true,
                        default: '',
                      },
                      {
                        displayName: 'Row Description',
                        name: 'description',
                        type: 'string',
                        default: '',
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
        displayOptions: { show: { resource: ['list'] } },
      },
      // Template
      {
        displayName: 'Template Name',
        name: 'templateName',
        type: 'string',
        required: true,
        default: '',
        description: 'WhatsApp template name',
        displayOptions: { show: { resource: ['template'] } },
      },
      {
        displayName: 'Template Language',
        name: 'templateLanguage',
        type: 'string',
        required: true,
        default: 'en_US',
        description: 'Template language code (e.g., en_US)',
        displayOptions: { show: { resource: ['template'] } },
      },
      {
        displayName: 'Template Parameters',
        name: 'templateParams',
        type: 'fixedCollection',
        typeOptions: { multipleValues: true },
        default: {},
        options: [
          {
            name: 'paramItems',
            displayName: 'Parameters',
            values: [
              {
                displayName: 'Type',
                name: 'type',
                type: 'options',
                options: [
                  { name: 'Text', value: 'text' },
                  { name: 'Currency', value: 'currency' },
                  { name: 'Date Time', value: 'date_time' },
                  { name: 'Image', value: 'image' },
                  { name: 'Document', value: 'document' },
                  { name: 'Video', value: 'video' },
                ],
                default: 'text',
              },
              {
                displayName: 'Text Value',
                name: 'text',
                type: 'string',
                default: '',
                displayOptions: { show: { type: ['text'] } },
              },
              {
                displayName: 'Currency Code',
                name: 'currencyCode',
                type: 'string',
                default: 'USD',
                displayOptions: { show: { type: ['currency'] } },
              },
              {
                displayName: 'Currency Amount (1000x)',
                name: 'currencyAmount',
                type: 'number',
                default: 0,
                displayOptions: { show: { type: ['currency'] } },
              },
              {
                displayName: 'Date Time Fallback',
                name: 'dateTimeFallback',
                type: 'string',
                default: '',
                displayOptions: { show: { type: ['date_time'] } },
              },
              {
                displayName: 'Media URL',
                name: 'mediaUrl',
                type: 'string',
                default: '',
                displayOptions: { show: { type: ['image', 'document', 'video'] } },
              },
              {
                displayName: 'Filename',
                name: 'filename',
                type: 'string',
                default: '',
                displayOptions: { show: { type: ['document'] } },
              },
            ],
          },
        ],
        displayOptions: { show: { resource: ['template'] } },
      },
      // Common message options
      {
        displayName: 'Quoted Message ID',
        name: 'quotedMessageId',
        type: 'string',
        default: '',
        description: 'Message ID to quote/reply to',
      },
      {
        displayName: 'Mentioned IDs',
        name: 'mentionedIds',
        type: 'string',
        default: '',
        description: 'Comma-separated contact IDs to mention (for group messages)',
      },
      {
        displayName: 'Link Preview',
        name: 'linkPreview',
        type: 'boolean',
        default: true,
        description: 'Show link preview for URLs in text',
      },
      // Retry options
      {
        displayName: 'Retry Options',
        name: 'retryOptions',
        type: 'collection',
        placeholder: 'Add Retry Option',
        default: {},
        options: [
          {
            displayName: 'Max Retries',
            name: 'maxRetries',
            type: 'number',
            default: 3,
          },
          {
            displayName: 'Base Delay (ms)',
            name: 'baseDelay',
            type: 'number',
            default: 1000,
          },
          {
            displayName: 'Max Delay (ms)',
            name: 'maxDelay',
            type: 'number',
            default: 30000,
          },
          {
            displayName: 'Backoff Multiplier',
            name: 'backoffMultiplier',
            type: 'number',
            default: 2,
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
        const resource = this.getNodeParameter('resource', i) as string;
        const sessionId = this.getNodeParameter('sessionId', i) as string;
        const chatId = this.getNodeParameter('chatId', i) as string;
        const quotedMessageId = this.getNodeParameter('quotedMessageId', i) as string;
        const mentionedIds = this.getNodeParameter('mentionedIds', i) as string;
        const linkPreview = this.getNodeParameter('linkPreview', i) as boolean;
        const retryOptions = this.getNodeParameter('retryOptions', i) as any;

        const credentials = await this.getCredentials('openWaApi');
        const client = new OpenWAApiClient(credentials as any, retryOptions);

        if (sessionId) {
          client.setSessionId(sessionId);
        }

        const messageOptions: MessageOptions = {
          quotedMessageId: quotedMessageId || undefined,
          mentionedIds: mentionedIds ? mentionedIds.split(',').map(id => id.trim()) : undefined,
          linkPreview,
        };

        let result: any;

        switch (resource) {
          case 'text': {
            const text = this.getNodeParameter('text', i) as string;
            result = await client.sendTextMessage({
              chatId,
              content: text,
              options: messageOptions,
            });
            break;
          }

          case 'image': {
            const media = this.getNodeParameter('media', i) as string;
            const caption = this.getNodeParameter('caption', i) as string;
            const sendAsDocument = this.getNodeParameter('sendMediaAsDocument', i) as boolean;
            const sendAsSticker = this.getNodeParameter('sendMediaAsSticker', i) as boolean;

            const mediaInput: MediaInput = { media, caption };
            messageOptions.sendMediaAsDocument = sendAsDocument;
            messageOptions.sendMediaAsSticker = sendAsSticker;

            result = await client.sendImageMessage({
              chatId,
              content: caption || '',
              options: messageOptions,
            });
            break;
          }

          case 'video': {
            const media = this.getNodeParameter('media', i) as string;
            const caption = this.getNodeParameter('caption', i) as string;
            const sendAsGif = this.getNodeParameter('sendVideoAsGif', i) as boolean;
            const sendAsDocument = this.getNodeParameter('sendMediaAsDocument', i) as boolean;
            const sendAsSticker = this.getNodeParameter('sendMediaAsSticker', i) as boolean;

            messageOptions.sendVideoAsGif = sendAsGif;
            messageOptions.sendMediaAsDocument = sendAsDocument;
            messageOptions.sendMediaAsSticker = sendAsSticker;

            result = await client.sendVideoMessage({
              chatId,
              content: caption || '',
              options: messageOptions,
            });
            break;
          }

          case 'audio': {
            const media = this.getNodeParameter('media', i) as string;
            const sendAsVoice = this.getNodeParameter('sendAudioAsVoice', i) as boolean;

            messageOptions.sendAudioAsVoice = sendAsVoice;

            result = await client.sendAudioMessage({
              chatId,
              content: '',
              options: messageOptions,
            });
            break;
          }

          case 'document': {
            const media = this.getNodeParameter('media', i) as string;
            const caption = this.getNodeParameter('caption', i) as string;
            const fileName = this.getNodeParameter('fileName', i) as string;
            const mimeType = this.getNodeParameter('mimeType', i) as string;

            const mediaInput: MediaInput = { media, caption, fileName, mimetype: mimeType };

            result = await client.sendDocumentMessage({
              chatId,
              content: caption || '',
              options: messageOptions,
            });
            break;
          }

          case 'location': {
            const latitude = this.getNodeParameter('latitude', i) as number;
            const longitude = this.getNodeParameter('longitude', i) as number;
            const name = this.getNodeParameter('locationName', i) as string;
            const address = this.getNodeParameter('address', i) as string;

            result = await client.sendLocationMessage({
              chatId,
              content: '',
              options: {
                ...messageOptions,
              },
            });
            break;
          }

          case 'contact': {
            const contactPhone = this.getNodeParameter('contactPhone', i) as string;
            const firstName = this.getNodeParameter('contactFirstName', i) as string;
            const lastName = this.getNodeParameter('contactLastName', i) as string;
            const company = this.getNodeParameter('contactCompany', i) as string;
            const email = this.getNodeParameter('contactEmail', i) as string;
            const url = this.getNodeParameter('contactUrl', i) as string;
            const address = this.getNodeParameter('contactAddress', i) as string;

            result = await client.sendContactMessage({
              chatId,
              content: '',
              options: messageOptions,
            });
            break;
          }

          case 'sticker': {
            const media = this.getNodeParameter('media', i) as string;
            const author = this.getNodeParameter('stickerAuthor', i) as string;
            const pack = this.getNodeParameter('stickerPack', i) as string;
            const categories = this.getNodeParameter('stickerCategories', i) as string;

            messageOptions.stickerAuthor = author || undefined;
            messageOptions.stickerPack = pack || undefined;
            messageOptions.stickerCategories = categories ? categories.split(',').map(c => c.trim()) : undefined;

            result = await client.sendStickerMessage({
              chatId,
              content: '',
              options: messageOptions,
            });
            break;
          }

          case 'reaction': {
            const emoji = this.getNodeParameter('reactionEmoji', i) as string;
            const messageId = this.getNodeParameter('messageId', i) as string;

            result = await client.sendReactionMessage({
              chatId,
              content: emoji,
              options: {
                ...messageOptions,
              },
            });
            break;
          }

          case 'button': {
            const buttonText = this.getNodeParameter('buttonText', i) as string;
            const buttons = this.getNodeParameter('buttons.buttonItems', i) as any[];

            const formattedButtons = buttons.map(btn => ({
              id: btn.id,
              text: btn.text,
              type: btn.type,
              url: btn.url,
              phoneNumber: btn.phoneNumber,
            }));

            messageOptions.buttons = formattedButtons;

            result = await client.sendButtonMessage({
              chatId,
              content: buttonText,
              options: messageOptions,
            });
            break;
          }

          case 'list': {
            const title = this.getNodeParameter('listTitle', i) as string;
            const buttonText = this.getNodeParameter('listButtonText', i) as string;
            const sections = this.getNodeParameter('listSections.sectionItems', i) as any[];

            const formattedSections = sections.map(section => ({
              title: section.title,
              rows: section.rows?.rowItems?.map((row: any) => ({
                id: row.id,
                title: row.title,
                description: row.description,
              })) || [],
            }));

            messageOptions.sections = formattedSections;

            result = await client.sendListMessage({
              chatId,
              content: title,
              options: messageOptions,
            });
            break;
          }

          case 'template': {
            const name = this.getNodeParameter('templateName', i) as string;
            const language = this.getNodeParameter('templateLanguage', i) as string;
            const params = this.getNodeParameter('templateParams.paramItems', i) as any[];

            const components = params.map(param => {
              const component: any = { type: 'body', parameters: [] };
              switch (param.type) {
                case 'text':
                  component.parameters.push({ type: 'text', text: param.text });
                  break;
                case 'currency':
                  component.parameters.push({
                    type: 'currency',
                    currency: { fallback_value: param.text || '', code: param.currencyCode, amount_1000: param.currencyAmount },
                  });
                  break;
                case 'date_time':
                  component.parameters.push({ type: 'date_time', date_time: { fallback_value: param.dateTimeFallback } });
                  break;
                case 'image':
                case 'document':
                case 'video':
                  component.parameters.push({ type: param.type, [param.type]: { link: param.mediaUrl } });
                  if (param.filename) component.parameters[0][param.type].filename = param.filename;
                  break;
              }
              return component;
            });

            messageOptions.templateParams = { name, language, components };

            result = await client.sendTemplateMessage({
              chatId,
              content: '',
              options: messageOptions,
            });
            break;
          }

          default:
            throw new NodeOperationError(this.getNode(), `Unknown resource: ${resource}`, { itemIndex: i });
        }

        if (!result.success) {
          throw new NodeOperationError(this.getNode(), result.error || 'Failed to send message', { itemIndex: i });
        }

        returnData.push({
          json: {
            success: true,
            messageId: result.data?.id,
            ack: result.data?.ack,
            timestamp: result.data?.timestamp,
            resource,
            chatId,
          },
        });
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