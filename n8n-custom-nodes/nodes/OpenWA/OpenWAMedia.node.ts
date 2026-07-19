import type {
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  INodePropertyOptions,
  NodeOperationError,
} from 'n8n-workflow';
import { NodeOperationError as N8nNodeOperationError } from 'n8n-workflow';

import { OpenWAApiClient } from './openwa.api';
import type {
  MediaInfo,
  MediaUploadResult,
  UploadMediaOptions,
  DownloadMediaOptions,
} from './openwa.types';

function getMimeType(format: string): string {
  const mimeTypes: Record<string, string> = {
    jpeg: 'image/jpeg',
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    mp4: 'video/mp4',
    gif: 'image/gif',
    webm: 'video/webm',
    mp3: 'audio/mpeg',
    ogg: 'audio/ogg',
    pdf: 'application/pdf',
  };
  return mimeTypes[format.toLowerCase()] || 'application/octet-stream';
}

export class OpenWAMedia implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'OpenWA Media',
    name: 'openWaMedia',
    icon: 'file:openwa.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description: 'Handle media operations with OpenWA (download, upload, convert, info)',
    defaults: {
      name: 'OpenWA Media',
    },
    inputs: ['main'],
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
        description: 'Session ID to use (overrides default from credentials)',
        placeholder: 'my-session',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        options: [
          {
            name: 'Download Media',
            value: 'download',
            description: 'Download media from a message',
            action: 'Download media from a message',
          },
          {
            name: 'Get Media Info',
            value: 'getInfo',
            description: 'Get information about media without downloading',
            action: 'Get media info',
          },
          {
            name: 'Upload Media',
            value: 'upload',
            description: 'Upload media to OpenWA for sending',
            action: 'Upload media',
          },
          {
            name: 'Convert Media',
            value: 'convert',
            description: 'Convert media to different format',
            action: 'Convert media',
          },
        ],
        default: 'download',
      },
      {
        displayName: 'Message ID',
        name: 'messageId',
        type: 'string',
        default: '',
        required: true,
        description: 'ID of the message containing the media',
        displayOptions: {
          show: {
            operation: ['download', 'getInfo'],
          },
        },
      },
      {
        displayName: 'Output Path',
        name: 'outputPath',
        type: 'string',
        default: '',
        description: 'Path to save downloaded media (optional)',
        displayOptions: {
          show: {
            operation: ['download'],
          },
        },
      },
      {
        displayName: 'Media Source',
        name: 'mediaSource',
        type: 'options',
        options: [
          {
            name: 'URL',
            value: 'url',
            description: 'Download media from a URL',
          },
          {
            name: 'Base64',
            value: 'base64',
            description: 'Upload Base64 encoded media',
          },
          {
            name: 'Binary Property',
            value: 'binary',
            description: 'Upload from a binary property',
          },
        ],
        default: 'url',
        displayOptions: {
          show: {
            operation: ['upload'],
          },
        },
      },
      {
        displayName: 'Media URL',
        name: 'mediaUrl',
        type: 'string',
        default: '',
        required: true,
        description: 'URL of the media to upload',
        displayOptions: {
          show: {
            operation: ['upload'],
            mediaSource: ['url'],
          },
        },
      },
      {
        displayName: 'Base64 Data',
        name: 'base64Data',
        type: 'string',
        typeOptions: {
          password: true,
        },
        default: '',
        required: true,
        description: 'Base64 encoded media data',
        displayOptions: {
          show: {
            operation: ['upload'],
            mediaSource: ['base64'],
          },
        },
      },
      {
        displayName: 'Binary Property Name',
        name: 'binaryPropertyName',
        type: 'string',
        default: 'data',
        required: true,
        description: 'Name of the binary property containing the media',
        displayOptions: {
          show: {
            operation: ['upload', 'convert'],
            mediaSource: ['binary'],
          },
        },
      },
      {
        displayName: 'File Name',
        name: 'fileName',
        type: 'string',
        default: '',
        description: 'File name for the uploaded media (optional)',
        displayOptions: {
          show: {
            operation: ['upload'],
          },
        },
      },
      {
        displayName: 'MIME Type',
        name: 'mimeType',
        type: 'string',
        default: '',
        description: 'MIME type of the media (e.g., image/jpeg, video/mp4)',
        displayOptions: {
          show: {
            operation: ['upload'],
          },
        },
      },
      {
        displayName: 'Convert Source',
        name: 'convertSource',
        type: 'options',
        options: [
          {
            name: 'URL',
            value: 'url',
            description: 'Download and convert from URL',
          },
          {
            name: 'Base64',
            value: 'base64',
            description: 'Convert Base64 encoded media',
          },
          {
            name: 'Binary Property',
            value: 'binary',
            description: 'Convert from a binary property',
          },
        ],
        default: 'url',
        displayOptions: {
          show: {
            operation: ['convert'],
          },
        },
      },
      {
        displayName: 'Convert URL',
        name: 'convertUrl',
        type: 'string',
        default: '',
        required: true,
        description: 'URL of the media to convert',
        displayOptions: {
          show: {
            operation: ['convert'],
            convertSource: ['url'],
          },
        },
      },
      {
        displayName: 'Convert Base64',
        name: 'convertBase64',
        type: 'string',
        typeOptions: { password: true },
        default: '',
        required: true,
        description: 'Base64 encoded media to convert',
        displayOptions: {
          show: {
            operation: ['convert'],
            convertSource: ['base64'],
          },
        },
      },
      {
        displayName: 'Convert Binary Property',
        name: 'convertBinaryProperty',
        type: 'string',
        default: 'data',
        required: true,
        description: 'Name of the binary property containing the media to convert',
        displayOptions: {
          show: {
            operation: ['convert'],
            convertSource: ['binary'],
          },
        },
      },
      {
        displayName: 'Target Format',
        name: 'targetFormat',
        type: 'options',
        options: [
          { name: 'JPEG', value: 'jpeg' },
          { name: 'PNG', value: 'png' },
          { name: 'WebP', value: 'webp' },
          { name: 'MP4', value: 'mp4' },
          { name: 'GIF', value: 'gif' },
          { name: 'WebM', value: 'webm' },
          { name: 'MP3', value: 'mp3' },
          { name: 'OGG', value: 'ogg' },
          { name: 'PDF', value: 'pdf' },
        ],
        default: 'png',
        required: true,
        description: 'Format to convert the media to',
        displayOptions: {
          show: {
            operation: ['convert'],
          },
        },
      },
      {
        displayName: 'Quality',
        name: 'quality',
        type: 'number',
        default: 80,
        description: 'Output quality (1-100)',
        typeOptions: { minValue: 1, maxValue: 100 },
        displayOptions: {
          show: {
            operation: ['convert'],
          },
        },
      },
      {
        displayName: 'Width',
        name: 'width',
        type: 'number',
        default: 0,
        description: 'Target width (0 = keep original)',
        displayOptions: {
          show: {
            operation: ['convert'],
          },
        },
      },
      {
        displayName: 'Height',
        name: 'height',
        type: 'number',
        default: 0,
        description: 'Target height (0 = keep original)',
        displayOptions: {
          show: {
            operation: ['convert'],
          },
        },
      },
      {
        displayName: 'FPS',
        name: 'fps',
        type: 'number',
        default: 0,
        description: 'Target FPS for video (0 = keep original)',
        displayOptions: {
          show: {
            operation: ['convert'],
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
        let targetFormat = '';

        switch (operation) {
          case 'download': {
            const messageId = this.getNodeParameter('messageId', i) as string;
            const outputPath = this.getNodeParameter('outputPath', i) as string;

            result = await client.downloadMedia({ message: { id: messageId } as any, outputPath: outputPath || undefined });
            break;
          }

          case 'getInfo': {
            const messageId = this.getNodeParameter('messageId', i) as string;
            result = await client.getMediaInfo(messageId);
            break;
          }

          case 'upload': {
            const mediaSource = this.getNodeParameter('mediaSource', i) as string;
            const fileName = this.getNodeParameter('fileName', i) as string;
            const mimeType = this.getNodeParameter('mimeType', i) as string;

            let media: string | Buffer;

            if (mediaSource === 'url') {
              media = this.getNodeParameter('mediaUrl', i) as string;
            } else if (mediaSource === 'base64') {
              media = this.getNodeParameter('base64Data', i) as string;
            } else if (mediaSource === 'binary') {
              const binaryPropertyName = this.getNodeParameter('binaryPropertyName', i) as string;
              const buffer = await this.helpers.getBinaryDataBuffer(i, binaryPropertyName);
              media = buffer;
            } else {
              throw new N8nNodeOperationError(this.getNode(), `Unknown media source: ${mediaSource}`, { itemIndex: i });
            }

            result = await client.uploadMedia({
              media,
              filename: fileName || undefined,
              mimetype: mimeType || undefined,
            });
            break;
          }

          case 'convert': {
            const convertSource = this.getNodeParameter('convertSource', i) as string;
            targetFormat = this.getNodeParameter('targetFormat', i) as string;
            const quality = this.getNodeParameter('quality', i) as number;
            const width = this.getNodeParameter('width', i) as number;
            const height = this.getNodeParameter('height', i) as number;
            const fps = this.getNodeParameter('fps', i) as number;

            let media: string | Buffer;

            if (convertSource === 'url') {
              media = this.getNodeParameter('convertUrl', i) as string;
            } else if (convertSource === 'base64') {
              media = this.getNodeParameter('convertBase64', i) as string;
            } else if (convertSource === 'binary') {
              const binaryPropertyName = this.getNodeParameter('convertBinaryProperty', i) as string;
              const buffer = await this.helpers.getBinaryDataBuffer(i, binaryPropertyName);
              media = buffer;
            } else {
              throw new N8nNodeOperationError(this.getNode(), `Unknown convert source: ${convertSource}`, { itemIndex: i });
            }

            const options = {
              quality,
              width: width || undefined,
              height: height || undefined,
              fps: fps || undefined,
            };

            result = await client.convertMedia(media, targetFormat, options);
            break;
          }

          default:
            throw new N8nNodeOperationError(this.getNode(), `Unknown operation: ${operation}`, { itemIndex: i });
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
          throw new N8nNodeOperationError(this.getNode(), result.error || `Failed to ${operation} media`, { itemIndex: i });
        }

        const outputData: any = {
          success: true,
          operation,
          ...result.data,
        };

        // For download, if binary data returned, add as binary property
        if (operation === 'download' && result.data && Buffer.isBuffer(result.data)) {
          const fileName = `media_${Date.now()}`;
          const mimeType = 'application/octet-stream';

          returnData.push({
            json: {
              success: true,
              operation,
              fileName,
              size: result.data.length,
            },
            binary: {
              data: await this.helpers.prepareBinaryData(result.data, fileName, mimeType),
            },
          });
          continue;
        }

        // For convert, if binary data returned
        if (operation === 'convert' && result.data && Buffer.isBuffer(result.data)) {
          const fileName = `converted_${Date.now()}.${targetFormat}`;
          const mimeType = getMimeType(targetFormat);

          returnData.push({
            json: {
              success: true,
              operation,
              fileName,
              size: result.data.length,
            },
            binary: {
              data: await this.helpers.prepareBinaryData(result.data, fileName, mimeType),
            },
          });
          continue;
        }

        returnData.push({ json: outputData });
      } catch (error) {
        if (this.continueOnFail()) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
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