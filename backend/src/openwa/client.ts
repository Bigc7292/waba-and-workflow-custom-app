import axios, { AxiosInstance } from 'axios';
import { config } from '@config';

export class OpenWAClient {
  private client: AxiosInstance;
  private baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || config.openwa.url;
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
      headers: { 'Content-Type': 'application/json' },
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 404) {
          throw new Error('OpenWA endpoint not found');
        }
        if (error.response?.status >= 500) {
          throw new Error('OpenWA server error');
        }
        throw error;
      }
    );
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/health');
      return response.status === 200;
    } catch {
      return false;
    }
  }

  async getSessions() {
    const response = await this.client.get('/api/sessions');
    return response.data;
  }

  async getSession(sessionName: string) {
    const response = await this.client.get(`/api/${sessionName}`);
    return response.data;
  }

  async createSession(sessionName: string, options: {
    multiSession?: boolean;
    webhookUrl?: string;
    webhookEvents?: string[];
    qrTimeout?: number;
  } = {}) {
    const response = await this.client.post('/api/session', {
      session: sessionName,
      ...options,
    });
    return response.data;
  }

  async deleteSession(sessionName: string) {
    const response = await this.client.delete(`/api/${sessionName}`);
    return response.data;
  }

  async logoutSession(sessionName: string) {
    const response = await this.client.post(`/api/${sessionName}/logout`);
    return response.data;
  }

  async getQRCode(sessionName: string, format: 'base64' | 'image' | 'raw' | 'svg' = 'base64') {
    const response = await this.client.get(`/api/${sessionName}/qr`, {
      params: { format },
      responseType: format === 'image' ? 'arraybuffer' : 'json',
    });
    return response.data;
  }

  async getPairingCode(sessionName: string, phoneNumber: string) {
    const response = await this.client.post(`/api/${sessionName}/pair-phone`, { phoneNumber });
    return response.data;
  }

  async sendMessage(sessionName: string, message: {
    chatId: string;
    content: string;
    options?: {
      quotedMessageId?: string;
      mentions?: string[];
      linkPreview?: boolean;
      parseMode?: 'markdown' | 'html';
      media?: string;
      mimeType?: string;
      filename?: string;
      caption?: string;
      location?: { latitude: number; longitude: number; name?: string; address?: string };
      contacts?: Array<{ name: string; phoneNumber: string; email?: string; organization?: string }>;
      buttons?: Array<{ id: string; title: string }>;
      sections?: Array<{ title: string; rows: Array<{ id: string; title: string; description?: string }> }>;
      buttonText?: string;
      footer?: string;
      header?: { type: 'text' | 'media'; content: string };
      templateParams?: any;
    };
  }) {
    const response = await this.client.post(`/api/${sessionName}/send-message`, message);
    return response.data;
  }

  async sendText(sessionName: string, chatId: string, text: string, options?: {
    quotedMessageId?: string;
    mentions?: string[];
    linkPreview?: boolean;
    parseMode?: 'markdown' | 'html';
  }) {
    return this.sendMessage(sessionName, {
      chatId,
      content: text,
      options: {
        quotedMessageId: options?.quotedMessageId,
        mentions: options?.mentions,
        linkPreview: options?.linkPreview,
        parseMode: options?.parseMode,
      },
    });
  }

  async sendMedia(sessionName: string, chatId: string, media: string, mimeType: string, options?: {
    filename?: string;
    caption?: string;
    quotedMessageId?: string;
    mentions?: string[];
  }) {
    return this.sendMessage(sessionName, {
      chatId,
      content: '',
      options: {
        media,
        mimeType,
        filename: options?.filename,
        caption: options?.caption,
        quotedMessageId: options?.quotedMessageId,
        mentions: options?.mentions,
      },
    });
  }

  async sendLocation(sessionName: string, chatId: string, latitude: number, longitude: number, name?: string, address?: string) {
    return this.sendMessage(sessionName, {
      chatId,
      content: '',
      options: {
        location: { latitude, longitude, name, address },
      },
    });
  }

  async sendContact(sessionName: string, chatId: string, contacts: Array<{
    name: string;
    phoneNumber: string;
    email?: string;
    organization?: string;
  }>) {
    return this.sendMessage(sessionName, {
      chatId,
      content: '',
      options: {
        contacts,
      },
    });
  }

  async sendButtons(sessionName: string, chatId: string, content: string, buttons: Array<{ id: string; title: string }>, options?: {
    footer?: string;
    header?: { type: 'text' | 'media'; content: string };
    quotedMessageId?: string;
    mentions?: string[];
  }) {
    return this.sendMessage(sessionName, {
      chatId,
      content,
      options: {
        buttons,
        footer: options?.footer,
        header: options?.header,
        quotedMessageId: options?.quotedMessageId,
        mentions: options?.mentions,
      },
    });
  }

  async sendList(sessionName: string, chatId: string, content: string, buttonText: string, sections: Array<{
    title: string;
    rows: Array<{ id: string; title: string; description?: string }>;
  }>, options?: {
    footer?: string;
    quotedMessageId?: string;
    mentions?: string[];
  }) {
    return this.sendMessage(sessionName, {
      chatId,
      content,
      options: {
        sections,
        buttonText,
        footer: options?.footer,
        quotedMessageId: options?.quotedMessageId,
        mentions: options?.mentions,
      },
    });
  }

  async sendTemplate(sessionName: string, chatId: string, templateName: string, languageCode: string, components: Array<{
    type: 'header' | 'body' | 'button' | 'footer';
    parameters: Array<{
      type: 'text' | 'currency' | 'date_time' | 'image' | 'document' | 'video';
      text?: string;
      currency?: { fallback_value: string; code: string; amount_1000: number };
      date_time?: { fallback_value: string };
      image?: { link: string };
      document?: { link: string; filename: string };
      video?: { link: string };
    }>;
  }>) {
    return this.sendMessage(sessionName, {
      chatId,
      content: '',
      options: {
        templateParams: { name: templateName, language: languageCode, components },
      },
    });
  }

  async sendReaction(sessionName: string, chatId: string, messageId: string, reaction: string) {
    const response = await this.client.post(`/api/${sessionName}/send-reaction`, {
      chatId,
      messageId,
      reaction,
    });
    return response.data;
  }

  async getChats(sessionName: string, options: {
    limit?: number;
    offset?: number;
    withUnreadOnly?: boolean;
  } = {}) {
    const response = await this.client.get(`/api/${sessionName}/chats`, { params: options });
    return response.data;
  }

  async getChat(sessionName: string, chatId: string) {
    const response = await this.client.get(`/api/${sessionName}/chat/${chatId}`);
    return response.data;
  }

  async archiveChat(sessionName: string, chatId: string, archive: boolean = true) {
    const response = await this.client.post(`/api/${sessionName}/chat/${chatId}/archive`, { archive });
    return response.data;
  }

  async pinChat(sessionName: string, chatId: string, pin: boolean = true) {
    const response = await this.client.post(`/api/${sessionName}/chat/${chatId}/pin`, { pin });
    return response.data;
  }

  async markChatAsRead(sessionName: string, chatId: string) {
    const response = await this.client.post(`/api/${sessionName}/chat/${chatId}/read`);
    return response.data;
  }

  async deleteChat(sessionName: string, chatId: string) {
    const response = await this.client.delete(`/api/${sessionName}/chat/${chatId}`);
    return response.data;
  }

  async clearChat(sessionName: string, chatId: string) {
    const response = await this.client.post(`/api/${sessionName}/chat/${chatId}/clear`);
    return response.data;
  }

  async getContacts(sessionName: string, options: { limit?: number; offset?: number } = {}) {
    const response = await this.client.get(`/api/${sessionName}/contacts`, { params: options });
    return response.data;
  }

  async getContact(sessionName: string, contactId: string) {
    const response = await this.client.get(`/api/${sessionName}/contact/${contactId}`);
    return response.data;
  }

  async checkNumberExists(sessionName: string, phoneNumber: string) {
    const response = await this.client.post(`/api/${sessionName}/check-number`, { phoneNumber });
    return response.data;
  }

  async getProfilePicture(sessionName: string, contactId: string) {
    const response = await this.client.get(`/api/${sessionName}/profile-picture/${contactId}`, { responseType: 'arraybuffer' });
    return response.data;
  }

  async getAbout(sessionName: string, contactId: string) {
    const response = await this.client.get(`/api/${sessionName}/about/${contactId}`);
    return response.data;
  }

  async blockContact(sessionName: string, contactId: string) {
    const response = await this.client.post(`/api/${sessionName}/block/${contactId}`);
    return response.data;
  }

  async unblockContact(sessionName: string, contactId: string) {
    const response = await this.client.post(`/api/${sessionName}/unblock/${contactId}`);
    return response.data;
  }

  async getBlockedContacts(sessionName: string) {
    const response = await this.client.get(`/api/${sessionName}/blocked`);
    return response.data;
  }

  async downloadMedia(sessionName: string, messageId: string) {
    const response = await this.client.get(`/api/${sessionName}/media/${messageId}`, { responseType: 'arraybuffer' });
    return response.data;
  }

  async getMediaInfo(sessionName: string, messageId: string) {
    const response = await this.client.get(`/api/${sessionName}/media-info/${messageId}`);
    return response.data;
  }

  async uploadMedia(sessionName: string, media: { data: string; mimeType: string; fileName?: string }) {
    const response = await this.client.post(`/api/${sessionName}/upload-media`, media);
    return response.data;
  }

  async setWebhook(sessionName: string, url: string, events: string[] = []) {
    const response = await this.client.post(`/api/${sessionName}/webhook`, { url, events });
    return response.data;
  }

  async removeWebhook(sessionName: string) {
    const response = await this.client.delete(`/api/${sessionName}/webhook`);
    return response.data;
  }

  async getWebhookInfo(sessionName: string) {
    const response = await this.client.get(`/api/${sessionName}/webhook`);
    return response.data;
  }
}

export const openwaClient = new OpenWAClient();