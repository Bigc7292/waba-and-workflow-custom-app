/**
 * OpenWA API Client for n8n nodes
 * Shared HTTP client with retry logic, error handling, and authentication
 */

import type {
  ApiResponse,
  Chat,
  ChatListOptions,
  Contact,
  CreateSessionOptions,
  DownloadMediaOptions,
  GetQRCodeOptions,
  MediaInfo,
  MediaUploadResult,
  Message,
  MessageAck,
  OpenWAApiCredentials,
  PairPhoneOptions,
  ProfilePictureResult,
  RetryConfig,
  SendMessageOptions,
  SendMessageResult,
  SessionInfo,
  SessionStatus,
  StateEnum,
  UploadMediaOptions,
} from './openwa.types';

export class OpenWAApiClient {
  private baseUrl: string;
  private apiKey?: string;
  private sessionId?: string;
  private webhookSecret?: string;
  private retryConfig: RetryConfig;

  constructor(credentials: OpenWAApiCredentials, retryConfig?: Partial<RetryConfig>) {
    this.baseUrl = credentials.baseUrl.replace(/\/$/, '');
    this.apiKey = credentials.apiKey;
    this.sessionId = credentials.sessionId;
    this.webhookSecret = credentials.webhookSecret;
    this.retryConfig = {
      maxRetries: retryConfig?.maxRetries ?? 3,
      baseDelay: retryConfig?.baseDelay ?? 1000,
      maxDelay: retryConfig?.maxDelay ?? 30000,
      backoffMultiplier: retryConfig?.backoffMultiplier ?? 2,
      retryableStatusCodes: retryConfig?.retryableStatusCodes ?? [408, 429, 500, 502, 503, 504],
    };
  }

  public setSessionId(sessionId: string): void {
    this.sessionId = sessionId;
  }

  public getSessionId(): string | undefined {
    return this.sessionId;
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public getApiKey(): string | undefined {
    return this.apiKey;
  }

  public getWebhookSecret(): string | undefined {
    return this.webhookSecret;
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    if (this.sessionId) {
      headers['x-session-id'] = this.sessionId;
    }

    return headers;
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  public async request<T>(
    method: string,
    path: string,
    body?: any,
    customRetryConfig?: Partial<RetryConfig>
  ): Promise<ApiResponse<T>> {
    const config = { ...this.retryConfig, ...customRetryConfig };
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
      try {
        const response = await fetch(`${this.baseUrl}${path}`, {
          method,
          headers: this.getHeaders(),
          body: body ? JSON.stringify(body) : undefined,
        });

        if (!response.ok) {
          const errorText = await response.text().catch(() => 'Unknown error');
          const error = new Error(`HTTP ${response.status}: ${errorText}`) as Error & { status?: number };
          error.status = response.status;

          if (config.retryableStatusCodes.includes(response.status) && attempt < config.maxRetries) {
            const delay = Math.min(
              config.baseDelay * Math.pow(config.backoffMultiplier, attempt),
              config.maxDelay
            );
            await this.sleep(delay);
            continue;
          }

          return {
            success: false,
            error: errorText,
          };
        }

        const data = (await response.json().catch(() => ({}))) as T;
        return { success: true, data };
      } catch (error) {
        lastError = error as Error;

        if (attempt < config.maxRetries) {
          const delay = Math.min(
            config.baseDelay * Math.pow(config.backoffMultiplier, attempt),
            config.maxDelay
          );
          await this.sleep(delay);
          continue;
        }
      }
    }

    return {
      success: false,
      error: lastError?.message ?? 'Unknown error',
    };
  }

public verifyWebhookSignature(payload: string, signature: string): boolean {
    if (!this.webhookSecret) return false;
    
    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(payload)
      .digest('hex');
    
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  }

  // Session Management
  async createSession(options: CreateSessionOptions): Promise<ApiResponse<SessionInfo>> {
    return this.request<SessionInfo>('POST', '/api/sessions', options);
  }

  async getSessionStatus(sessionId?: string): Promise<ApiResponse<SessionStatus>> {
    const id = sessionId || this.sessionId;
    if (!id) {
      return { success: false, error: 'Session ID is required' };
    }
    return this.request<SessionStatus>('GET', `/api/sessions/${id}/status`);
  }

  async getAllSessions(): Promise<ApiResponse<SessionInfo[]>> {
    return this.request<SessionInfo[]>('GET', '/api/sessions');
  }

  async deleteSession(sessionId?: string): Promise<ApiResponse<void>> {
    const id = sessionId || this.sessionId;
    if (!id) {
      return { success: false, error: 'Session ID is required' };
    }
    return this.request<void>('DELETE', `/api/sessions/${id}`);
  }

  async logoutSession(sessionId?: string): Promise<ApiResponse<void>> {
    const id = sessionId || this.sessionId;
    if (!id) {
      return { success: false, error: 'Session ID is required' };
    }
    return this.request<void>('POST', `/api/sessions/${id}/logout`);
  }

  async getQRCode(sessionId?: string, options?: GetQRCodeOptions): Promise<ApiResponse<{ qrCode: string }>> {
    const id = sessionId || this.sessionId;
    if (!id) {
      return { success: false, error: 'Session ID is required' };
    }
    const params = new URLSearchParams();
    if (options?.format) params.append('format', options.format);
    if (options?.small) params.append('small', 'true');
    return this.request<{ qrCode: string }>('GET', `/api/sessions/${id}/qr?${params.toString()}`);
  }

  async getPairingCode(options: PairPhoneOptions): Promise<ApiResponse<{ pairingCode: string }>> {
    return this.request<{ pairingCode: string }>('POST', '/api/sessions/pair', options);
  }

  async healthCheck(sessionId?: string): Promise<ApiResponse<{ healthy: boolean }>> {
    const id = sessionId || this.sessionId;
    if (!id) {
      return { success: false, error: 'Session ID is required' };
    }
    return this.request<{ healthy: boolean }>('GET', `/api/sessions/${id}/health`);
  }

  // Send Messages
  async sendTextMessage(options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', '/api/send/text', options);
  }

  async sendImageMessage(options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', '/api/send/image', options);
  }

  async sendVideoMessage(options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', '/api/send/video', options);
  }

  async sendAudioMessage(options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', '/api/send/audio', options);
  }

  async sendDocumentMessage(options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', '/api/send/document', options);
  }

  async sendStickerMessage(options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', '/api/send/sticker', options);
  }

  async sendLocationMessage(options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', '/api/send/location', options);
  }

  async sendContactMessage(options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', '/api/send/contact', options);
  }

  async sendReactionMessage(options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', '/api/send/reaction', options);
  }

  async sendListMessage(options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', '/api/send/list', options);
  }

  async sendButtonMessage(options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', '/api/send/button', options);
  }

  async sendTemplateMessage(options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', '/api/send/template', options);
  }

  // Generic send method for any message type
  async sendMessage(type: string, options: SendMessageOptions): Promise<ApiResponse<SendMessageResult>> {
    return this.request<SendMessageResult>('POST', `/api/send/${type}`, options);
  }

  // Contact Management
  async getContact(contactId: string): Promise<ApiResponse<Contact>> {
    return this.request<Contact>('GET', `/api/contacts/${encodeURIComponent(contactId)}`);
  }

  async getAllContacts(): Promise<ApiResponse<Contact[]>> {
    return this.request<Contact[]>('GET', '/api/contacts');
  }

  async checkNumberStatus(contactId: string): Promise<ApiResponse<{ status: string; jid?: string; isBusiness?: boolean }>> {
    return this.request('GET', `/api/contacts/${encodeURIComponent(contactId)}/check`);
  }

  async getProfilePicture(chatId: string): Promise<ApiResponse<ProfilePictureResult>> {
    return this.request<ProfilePictureResult>('GET', `/api/contacts/${encodeURIComponent(chatId)}/profile-picture`);
  }

  async blockContact(contactId: string): Promise<ApiResponse<boolean>> {
    return this.request<boolean>('POST', `/api/contacts/${encodeURIComponent(contactId)}/block`);
  }

  async unblockContact(contactId: string): Promise<ApiResponse<boolean>> {
    return this.request<boolean>('POST', `/api/contacts/${encodeURIComponent(contactId)}/unblock`);
  }

  async getBlockedContacts(): Promise<ApiResponse<string[]>> {
    return this.request<string[]>('GET', '/api/contacts/blocked');
  }

  // Chat Management
  async getChat(chatId: string): Promise<ApiResponse<Chat>> {
    return this.request<Chat>('GET', `/api/chats/${encodeURIComponent(chatId)}`);
  }

  async getAllChats(options?: ChatListOptions): Promise<ApiResponse<Chat[]>> {
    const params = new URLSearchParams();
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.offset) params.append('offset', options.offset.toString());
    if (options?.onlyUnread) params.append('onlyUnread', 'true');
    if (options?.onlyGroups) params.append('onlyGroups', 'true');
    if (options?.onlyArchived) params.append('onlyArchived', 'true');
    if (options?.onlyPinned) params.append('onlyPinned', 'true');
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request<Chat[]>('GET', `/api/chats${query}`);
  }

  async archiveChat(chatId: string, archive: boolean): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `/api/chats/${encodeURIComponent(chatId)}/archive`, { archive });
  }

  async pinChat(chatId: string, pin: boolean): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `/api/chats/${encodeURIComponent(chatId)}/pin`, { pin });
  }

  async markChatAsRead(chatId: string, read: boolean): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `/api/chats/${encodeURIComponent(chatId)}/read`, { read });
  }

  async deleteChat(chatId: string, deleteMessages?: boolean): Promise<ApiResponse<void>> {
    const params = deleteMessages ? '?deleteMessages=true' : '';
    return this.request<void>('DELETE', `/api/chats/${encodeURIComponent(chatId)}${params}`);
  }

  async clearChatMessages(chatId: string): Promise<ApiResponse<void>> {
    return this.request<void>('POST', `/api/chats/${encodeURIComponent(chatId)}/clear`);
  }

  // Media Handling
  async downloadMedia(options: DownloadMediaOptions): Promise<ApiResponse<Buffer>> {
    const response = await fetch(`${this.baseUrl}/api/media/download`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(options),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      return { success: false, error: errorText };
    }

    const arrayBuffer = await response.arrayBuffer();
    return { success: true, data: Buffer.from(arrayBuffer) };
  }

  async getMediaInfo(messageId: string): Promise<ApiResponse<MediaInfo>> {
    return this.request<MediaInfo>('GET', `/api/media/info/${encodeURIComponent(messageId)}`);
  }

  async uploadMedia(options: UploadMediaOptions): Promise<ApiResponse<MediaUploadResult>> {
    const formData = new FormData();

    if (typeof options.media === 'string') {
      if (options.media.startsWith('http')) {
        formData.append('url', options.media);
      } else if (options.media.startsWith('data:')) {
        formData.append('base64', options.media);
      } else {
        formData.append('base64', options.media);
      }
    } else if (Buffer.isBuffer(options.media)) {
      const blob = new Blob([options.media], { type: options.mimetype || 'application/octet-stream' });
      formData.append('file', blob, options.filename || 'file');
    }

    if (options.mimetype) formData.append('mimetype', options.mimetype);
    if (options.filename) formData.append('filename', options.filename);

    const response = await fetch(`${this.baseUrl}/api/media/upload`, {
      method: 'POST',
      headers: {
        Authorization: this.apiKey ? `Bearer ${this.apiKey}` : '',
        'x-session-id': this.sessionId || '',
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      return { success: false, error: errorText };
    }

    const result = await response.json() as MediaUploadResult;
    return { success: true, data: result };
  }

  async convertMedia(media: string | Buffer, targetFormat: string, options?: any): Promise<ApiResponse<Buffer>> {
    const formData = new FormData();

    if (typeof media === 'string') {
      if (media.startsWith('http')) {
        formData.append('url', media);
      } else if (media.startsWith('data:')) {
        formData.append('base64', media);
      } else {
        formData.append('base64', media);
      }
    } else if (Buffer.isBuffer(media)) {
      const blob = new Blob([media]);
      formData.append('file', blob);
    }

    formData.append('targetFormat', targetFormat);
    if (options) formData.append('options', JSON.stringify(options));

    const response = await fetch(`${this.baseUrl}/api/media/convert`, {
      method: 'POST',
      headers: {
        Authorization: this.apiKey ? `Bearer ${this.apiKey}` : '',
        'x-session-id': this.sessionId || '',
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      return { success: false, error: errorText };
    }

    const arrayBuffer = await response.arrayBuffer();
    return { success: true, data: Buffer.from(arrayBuffer) };
  }
}