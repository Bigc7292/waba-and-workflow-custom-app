/**
 * OpenWA Types for n8n nodes
 * Based on @open-wa/wa-automate-types-only and @open-wa/schema
 */

import type { INodeProperties } from 'n8n-workflow';

// ============================================
// Base Types
// ============================================

export type ChatId = string & { readonly __brand: unique symbol };
export type ContactId = string & { readonly __brand: unique symbol };
export type MessageId = string & { readonly __brand: unique symbol };
export type GroupId = string & { readonly __brand: unique symbol };
export type GroupChatId = string & { readonly __brand: unique symbol };
export type Id = string;
export type DataURL = string & { readonly __brand: unique symbol };
export type Base64 = string & { readonly __brand: unique symbol };

// ============================================
// Enums
// ============================================

export enum StateEnum {
  STARTING = 'STARTING',
  AUTHENTICATING = 'AUTHENTICATING',
  READY = 'READY',
  STOPPED = 'STOPPED',
  CONNECTED = 'CONNECTED',
  DISCONNECTED = 'DISCONNECTED',
  SYNCING = 'SYNCING',
  CONFLICT = 'CONFLICT',
  UNLAUNCHED = 'UNLAUNCHED',
  PAIRING = 'PAIRING',
  TIMEOUT = 'TIMEOUT',
}

export enum MessageTypes {
  TEXT = 'text',
  IMAGE = 'image',
  VIDEO = 'video',
  AUDIO = 'audio',
  DOCUMENT = 'document',
  STICKER = 'sticker',
  LOCATION = 'location',
  CONTACT = 'contact',
  CONTACT_CARD = 'contact_card',
  CALL_LOG = 'call_log',
  E2E_NOTIFICATION = 'e2e_notification',
  REVOKED = 'revoked',
  UNKNOWN = 'unknown',
  SYSTEM = 'system',
  BUTTON_RESPONSE = 'button_response',
  LIST_RESPONSE = 'list_response',
  ORDER = 'order',
  PAYMENT = 'payment',
  REACTION = 'reaction',
  POLL = 'poll',
}

export enum MessageAck {
  ERROR = -1,
  PENDING = 0,
  SERVER = 1,
  DELIVERY = 2,
  READ = 3,
  PLAYED = 4,
}

export enum QRFormat {
  SVG = 'svg',
  PNG = 'png',
  BASE64 = 'base64',
  TERMINAL = 'terminal',
}

// ============================================
// Core Model Types
// ============================================

export interface SessionStatus {
  sessionId: string;
  state: StateEnum;
  phoneId?: string;
  battery?: number;
  plugged?: boolean;
  platform?: string;
  waVersion?: string;
  connected?: boolean;
  qrCode?: string;
  pairingCode?: string;
}

export interface Contact {
  id: ContactId;
  name?: string;
  shortName?: string;
  pushname?: string;
  formattedName?: string;
  isBusiness?: boolean;
  isEnterprise?: boolean;
  isMe?: boolean;
  isMyContact?: boolean;
  isPSA?: boolean;
  isUser?: boolean;
  isWAContact?: boolean;
  labels?: string[];
  msgs?: any[];
  profilePicThumbObj?: {
    eurl?: string;
    id?: Id;
    img?: string;
    imgFull?: string;
    tag?: string;
  };
  statusMute?: boolean;
  type?: string;
  verifiedLevel?: number;
  verifiedName?: string;
  isOnline?: boolean;
  lastSeen?: number;
}

export interface Chat {
  id: ContactId | GroupChatId;
  name?: string;
  formattedTitle?: string;
  isGroup: boolean;
  contact: Contact;
  groupMetadata?: any;
  presence?: any;
  t?: number;
  unreadCount?: number;
  lastReceivedKey?: any;
  msgs?: any[];
  isReadOnly?: boolean;
  muteExpiration?: number;
  notSpam?: boolean;
  pin?: number;
  ack?: any;
}

export interface Location {
  lat: number;
  lng: number;
  name?: string;
  address?: string;
  url?: string;
}

export interface Message {
  id: MessageId;
  body: string;
  type: MessageTypes;
  from: ContactId;
  to: ChatId;
  author?: ContactId;
  timestamp: number;
  chatId: ChatId;
  chat?: Chat;
  sender?: Contact;
  isGroupMsg: boolean;
  isMedia?: boolean;
  isMMS?: boolean;
  isLink?: boolean;
  isVCard?: boolean;
  isForwarded?: boolean;
  isStatus?: boolean;
  isGif?: boolean;
  isDocument?: boolean;
  isAudio?: boolean;
  isVideo?: boolean;
  isImage?: boolean;
  isSticker?: boolean;
  isLocation?: boolean;
  isContact?: boolean;
  isButtonResponse?: boolean;
  isListResponse?: boolean;
  isOrder?: boolean;
  isPayment?: boolean;
  isReaction?: boolean;
  isPoll?: boolean;
  hasMedia?: boolean;
  mediaKey?: string;
  mediaKeyTimestamp?: string;
  mediaUrl?: string;
  directPath?: string;
  fileName?: string;
  mimetype?: string;
  fileLength?: string;
  caption?: string;
  location?: Location;
  contact?: Contact;
  vCards?: string[];
  quotedMsg?: Message;
  quotedMsgObj?: Message;
  mentionedIds?: string[];
  links?: string[];
  buttons?: any[];
  listResponse?: any;
  order?: any;
  payment?: any;
  reaction?: {
    messageId: string;
    reaction: string;
    senderId: string;
    timestamp: number;
  };
  poll?: any;
  ack?: MessageAck;
}

export interface MediaInfo {
  mimetype: string;
  filename: string;
  filesize: number;
  mediaKey?: string;
  mediaKeyTimestamp?: string;
  directPath?: string;
  url?: string;
}

// ============================================
// Webhook Event Types
// ============================================

export type OpenWAEventType =
  | 'message'
  | 'anyMessage'
  | 'messageDeleted'
  | 'ack'
  | 'reaction'
  | 'stateChanged'
  | 'chatState'
  | 'logout'
  | 'participantsChanged'
  | 'addedToGroup'
  | 'qrUpdated'
  | 'pairingCode';

export interface WebhookPayload {
  webhookId: string;
  sessionId: string;
  event: OpenWAEventType;
  payload: any;
  timestamp: number;
}

export interface AckPayload {
  id: string;
  chatId: string;
  ack: MessageAck;
  timestamp?: number;
}

export interface ReactionPayload {
  messageId: string;
  reaction: string;
  senderId: string;
  timestamp: number;
}

export interface StateChangedPayload {
  state: StateEnum;
  previousState?: StateEnum;
}

export interface ChatStatePayload {
  chatId: string;
  state: 'typing' | 'recording' | 'paused';
  senderId: string;
}

export interface LogoutPayload {
  reason?: string;
  timestamp: number;
}

export interface ParticipantsChangedPayload {
  groupId: string;
  action: 'add' | 'remove' | 'promote' | 'demote';
  participantIds: string[];
  by?: string;
}

export interface AddedToGroupPayload {
  groupId: string;
  groupName: string;
  addedBy?: string;
}

export interface QRUpdatedPayload {
  qrCode: string;
  format: QRFormat;
  sessionId: string;
}

export interface PairingCodePayload {
  pairingCode: string;
  sessionId: string;
  phoneNumber: string;
}

export interface SessionInfo {
  sessionId: string;
  name: string;
  state: StateEnum;
  phoneId?: string;
  battery?: number;
  plugged?: boolean;
  platform?: string;
  waVersion?: string;
  webVersion?: string;
  qrCode?: string;
  pairingCode?: string;
  createdAt: number;
  updatedAt: number;
}

// ============================================
// Send Message Types
// ============================================

export interface SendMessageOptions {
  chatId: string;
  content: string | MediaInput;
  options?: MessageOptions;
}

export interface MediaInput {
  media: string | Buffer | DataURL; // base64, URL, or buffer
  caption?: string;
  fileName?: string;
  mimetype?: string;
  mediaType?: 'image' | 'video' | 'audio' | 'document' | 'sticker';
}

export interface MessageOptions {
  quotedMessageId?: string;
  mentionedIds?: string[];
  linkPreview?: boolean;
  sendAudioAsVoice?: boolean;
  sendVideoAsGif?: boolean;
  sendMediaAsDocument?: boolean;
  sendMediaAsSticker?: boolean;
  stickerAuthor?: string;
  stickerPack?: string;
  stickerCategories?: string[];
  buttons?: MessageButton[];
  sections?: MessageListSection[];
  templateParams?: TemplateParams;
}

export interface MessageButton {
  id: string;
  text: string;
  type?: 'reply' | 'url' | 'call' | 'copy';
  url?: string;
  phoneNumber?: string;
}

export interface MessageListSection {
  title: string;
  rows: MessageListRow[];
}

export interface MessageListRow {
  id: string;
  title: string;
  description?: string;
}

export interface TemplateParams {
  name: string;
  language: string;
  components: TemplateComponent[];
}

export interface TemplateComponent {
  type: 'header' | 'body' | 'footer' | 'button';
  parameters: TemplateParameter[];
}

export interface TemplateParameter {
  type: 'text' | 'currency' | 'date_time' | 'image' | 'document' | 'video';
  text?: string;
  currency?: { fallback_value: string; code: string; amount_1000: number };
  date_time?: { fallback_value: string };
  image?: { link: string };
  document?: { link: string; filename?: string };
  video?: { link: string };
}

// ============================================
// API Response Types
// ============================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface SendMessageResult {
  id: MessageId;
  ack: MessageAck;
  timestamp: number;
}

export interface MediaUploadResult {
  mediaUrl: string;
  mediaKey: string;
  mediaKeyTimestamp: string;
  directPath: string;
  fileLength: string;
  mimetype: string;
}

export interface ProfilePictureResult {
  url: string;
  id?: string;
}

// ============================================
// Credential Types
// ============================================

export interface OpenWAApiCredentials {
  baseUrl: string;
  apiKey?: string;
  sessionId?: string;
  webhookSecret?: string;
}

// ============================================
// Operation Input Types
// ============================================

export interface CreateSessionOptions {
  sessionId: string;
  authStrategy?: 'qr' | 'pairing';
  phoneNumber?: string;
  multiDevice?: boolean;
  headless?: boolean;
  qrTimeout?: number;
  restartOnCrash?: boolean;
  cacheEnabled?: boolean;
}

export interface GetQRCodeOptions {
  format?: QRFormat;
  small?: boolean;
}

export interface PairPhoneOptions {
  phoneNumber: string;
}

export interface DownloadMediaOptions {
  message: Message;
  outputPath?: string;
}

export interface UploadMediaOptions {
  media: string | Buffer | DataURL;
  mimetype?: string;
  filename?: string;
}

export interface ChatListOptions {
  limit?: number;
  offset?: number;
  onlyUnread?: boolean;
  onlyGroups?: boolean;
  onlyArchived?: boolean;
  onlyPinned?: boolean;
}

// ============================================
// Retry Configuration
// ============================================

export interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  retryableStatusCodes: number[];
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 30000,
  backoffMultiplier: 2,
  retryableStatusCodes: [408, 429, 500, 502, 503, 504],
};

// ============================================
// Node-Specific Constant Options
// ============================================

// Trigger node event filter options
export const OPENWA_EVENTS: { name: string; value: string; description: string }[] = [
  { name: 'Message Received', value: 'message', description: 'Fired when a new message is received (excluding own messages)' },
  { name: 'Any Message', value: 'anyMessage', description: 'Fired for any message including own messages' },
  { name: 'Message Deleted', value: 'messageDeleted', description: 'Fired when a message is deleted' },
  { name: 'Message Acknowledgment', value: 'ack', description: 'Fired when a message acknowledgment is received' },
  { name: 'Reaction', value: 'reaction', description: 'Fired when a reaction is added to a message' },
  { name: 'State Changed', value: 'stateChanged', description: 'Fired when connection state changes' },
  { name: 'Chat State (Typing)', value: 'chatState', description: 'Fired when someone is typing or recording' },
  { name: 'Logout', value: 'logout', description: 'Fired when the session is logged out' },
  { name: 'Participants Changed', value: 'participantsChanged', description: 'Fired when group participants change' },
  { name: 'Added to Group', value: 'addedToGroup', description: 'Fired when you are added to a group' },
  { name: 'QR Code Updated', value: 'qrUpdated', description: 'Fired when QR code is updated' },
  { name: 'Pairing Code', value: 'pairingCode', description: 'Fired when phone pairing code is generated' },
];

// Message type filter options
export const MESSAGE_TYPES: { name: string; value: string }[] = [
  { name: 'Text', value: 'text' },
  { name: 'Image', value: 'image' },
  { name: 'Video', value: 'video' },
  { name: 'Audio', value: 'audio' },
  { name: 'Document', value: 'document' },
  { name: 'Sticker', value: 'sticker' },
  { name: 'Location', value: 'location' },
  { name: 'Contact', value: 'contact' },
  { name: 'Contact Card', value: 'contact_card' },
  { name: 'Call Log', value: 'call_log' },
  { name: 'Reaction', value: 'reaction' },
  { name: 'Poll', value: 'poll' },
  { name: 'Order', value: 'order' },
  { name: 'Payment', value: 'payment' },
  { name: 'Button Response', value: 'button_response' },
  { name: 'List Response', value: 'list_response' },
];

// Chat type filter options
export const CHAT_TYPES: { name: string; value: string }[] = [
  { name: 'Individual', value: 'individual' },
  { name: 'Group', value: 'group' },
  { name: 'Broadcast', value: 'broadcast' },
  { name: 'Status', value: 'status' },
];

// Session state filter options
export const SESSION_STATES: { name: string; value: string }[] = [
  { name: 'Starting', value: 'STARTING' },
  { name: 'Authenticating', value: 'AUTHENTICATING' },
  { name: 'Ready', value: 'READY' },
  { name: 'Stopped', value: 'STOPPED' },
  { name: 'Connected', value: 'CONNECTED' },
  { name: 'Disconnected', value: 'DISCONNECTED' },
  { name: 'Syncing', value: 'SYNCING' },
  { name: 'Conflict', value: 'CONFLICT' },
  { name: 'Unlaunched', value: 'UNLAUNCHED' },
  { name: 'Pairing', value: 'PAIRING' },
  { name: 'Timeout', value: 'TIMEOUT' },
];

// Send message resource/operation types
export const SEND_MESSAGE_RESOURCES: { name: string; value: string }[] = [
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
];

// Session operations
export const SESSION_OPERATIONS: { name: string; value: string; description: string }[] = [
  { name: 'Create Session', value: 'create', description: 'Create a new WhatsApp session (generates QR code or pairing code)' },
  { name: 'Get Session Status', value: 'getStatus', description: 'Get current session status and info' },
  { name: 'Get QR Code', value: 'getQR', description: 'Get the current QR code for authentication' },
  { name: 'Get Pairing Code', value: 'getPairingCode', description: 'Get phone pairing code for authentication' },
  { name: 'Logout Session', value: 'logout', description: 'Log out the current session' },
  { name: 'Delete Session', value: 'delete', description: 'Delete the session completely' },
  { name: 'Health Check', value: 'healthCheck', description: 'Check session health and connectivity' },
];

// Contact operations
export const CONTACT_OPERATIONS: { name: string; value: string; description: string }[] = [
  { name: 'Get Contact', value: 'get', description: 'Get a contact by ID or phone number' },
  { name: 'Get All Contacts', value: 'getAll', description: 'Get all contacts' },
  { name: 'Check Number Exists', value: 'checkNumber', description: 'Check if a phone number exists on WhatsApp' },
  { name: 'Get Profile Picture', value: 'getProfilePicture', description: 'Get contact profile picture URL' },
  { name: 'Get About', value: 'getAbout', description: 'Get contact about/info status' },
  { name: 'Block Contact', value: 'block', description: 'Block a contact' },
  { name: 'Unblock Contact', value: 'unblock', description: 'Unblock a contact' },
  { name: 'Get Blocked Contacts', value: 'getBlocked', description: 'Get list of blocked contacts' },
];

// Chat operations
export const CHAT_OPERATIONS: { name: string; value: string; description: string }[] = [
  { name: 'Get Chat', value: 'get', description: 'Get a chat by ID' },
  { name: 'Get All Chats', value: 'getAll', description: 'Get all chats with pagination and filters' },
  { name: 'Archive Chat', value: 'archive', description: 'Archive a chat' },
  { name: 'Unarchive Chat', value: 'unarchive', description: 'Unarchive a chat' },
  { name: 'Pin Chat', value: 'pin', description: 'Pin a chat' },
  { name: 'Unpin Chat', value: 'unpin', description: 'Unpin a chat' },
  { name: 'Mark as Read', value: 'markRead', description: 'Mark chat as read' },
  { name: 'Mark as Unread', value: 'markUnread', description: 'Mark chat as unread' },
  { name: 'Delete Chat', value: 'delete', description: 'Delete a chat' },
  { name: 'Clear Messages', value: 'clear', description: 'Clear all messages in a chat' },
];

// Media operations
export const MEDIA_OPERATIONS: { name: string; value: string; description: string }[] = [
  { name: 'Download Media', value: 'download', description: 'Download media from a message' },
  { name: 'Get Media Info', value: 'getInfo', description: 'Get media information (mime type, size, etc.)' },
  { name: 'Upload Media', value: 'upload', description: 'Upload media to OpenWA server' },
  { name: 'Convert Media', value: 'convert', description: 'Convert media format (e.g., video to gif, audio to voice)' },
];

// Media format options
export const MEDIA_FORMATS: { name: string; value: string }[] = [
  { name: 'Original', value: 'original' },
  { name: 'JPEG', value: 'jpeg' },
  { name: 'PNG', value: 'png' },
  { name: 'WebP', value: 'webp' },
  { name: 'MP4', value: 'mp4' },
  { name: 'GIF', value: 'gif' },
  { name: 'WebM', value: 'webm' },
  { name: 'MP3', value: 'mp3' },
  { name: 'OGG (Voice)', value: 'ogg' },
  { name: 'PDF', value: 'pdf' },
];

// ============================================
// Common Node Properties
// ============================================

export const COMMON_NODE_PROPERTIES: INodeProperties[] = [
  {
    displayName: 'Session ID',
    name: 'sessionId',
    type: 'string',
    default: '',
    description: 'Session ID to use for this operation (overrides credential default)',
    placeholder: 'session_123',
  },
  {
    displayName: 'Timeout (ms)',
    name: 'timeout',
    type: 'number',
    default: 30000,
    description: 'Request timeout in milliseconds',
  },
];

// Retry options property
export const RETRY_OPTIONS: INodeProperties = {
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
      description: 'Maximum number of retry attempts',
    },
    {
      displayName: 'Base Delay (ms)',
      name: 'baseDelay',
      type: 'number',
      default: 1000,
      description: 'Base delay for exponential backoff in milliseconds',
    },
    {
      displayName: 'Max Delay (ms)',
      name: 'maxDelay',
      type: 'number',
      default: 30000,
      description: 'Maximum delay between retries in milliseconds',
    },
    {
      displayName: 'Backoff Multiplier',
      name: 'backoffMultiplier',
      type: 'number',
      default: 2,
      description: 'Multiplier for exponential backoff',
    },
    {
      displayName: 'Retry on Status Codes',
      name: 'retryableStatusCodes',
      type: 'string',
      default: '408,429,500,502,503,504',
      description: 'Comma-separated HTTP status codes to retry on',
    },
  ],
};

// Media input property
export const MEDIA_INPUT_PROPERTY: INodeProperties = {
  displayName: 'Media',
  name: 'media',
  type: 'string',
  required: true,
  default: '',
  description: 'Media source: URL, base64 data URL, or binary property name',
  placeholder: 'https://example.com/image.jpg or data:image/jpeg;base64,... or binaryPropertyName',
};

// Location input properties
export const LOCATION_INPUT_PROPERTIES: INodeProperties[] = [
  {
    displayName: 'Latitude',
    name: 'latitude',
    type: 'number',
    required: true,
    default: 0,
    description: 'Latitude coordinate',
    typeOptions: { minValue: -90, maxValue: 90 },
  },
  {
    displayName: 'Longitude',
    name: 'longitude',
    type: 'number',
    required: true,
    default: 0,
    description: 'Longitude coordinate',
    typeOptions: { minValue: -180, maxValue: 180 },
  },
  {
    displayName: 'Location Name',
    name: 'locationName',
    type: 'string',
    default: '',
    description: 'Location name',
  },
  {
    displayName: 'Address',
    name: 'address',
    type: 'string',
    default: '',
    description: 'Formatted address',
  },
];

// Contact input property
export const CONTACT_INPUT_PROPERTY: INodeProperties = {
  displayName: 'Contact',
  name: 'contact',
  type: 'collection',
  required: true,
  default: {},
  options: [
    {
      displayName: 'Phone Number',
      name: 'phoneNumber',
      type: 'string',
      required: true,
      default: '',
      description: 'Phone number in international format (e.g., 15551234567)',
    },
    {
      displayName: 'First Name',
      name: 'firstName',
      type: 'string',
      default: '',
    },
    {
      displayName: 'Last Name',
      name: 'lastName',
      type: 'string',
      default: '',
    },
    {
      displayName: 'Company',
      name: 'company',
      type: 'string',
      default: '',
    },
    {
      displayName: 'Email',
      name: 'email',
      type: 'string',
      default: '',
    },
    {
      displayName: 'URL',
      name: 'url',
      type: 'string',
      default: '',
    },
    {
      displayName: 'Address',
      name: 'address',
      type: 'string',
      default: '',
    },
  ],
};

// Helper function to get MIME type for format
export function getMimeType(format: string): string {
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