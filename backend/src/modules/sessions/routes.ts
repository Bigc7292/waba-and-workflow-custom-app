import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '@database/client';
import { openwaClient } from '@openwa/client';
import { config } from '@config';
import { AppError } from '@common/errors';

const webhookPayloadSchema = z.object({
  event: z.string(),
  session: z.string(),
  timestamp: z.number(),
  data: z.any(),
});

export async function registerOpenWARoutes(app: FastifyInstance) {
  app.post('/webhook/openwa', async (request, reply) => {
    try {
      const payload = webhookPayloadSchema.parse(request.body);
      
      const session = await prisma.session.findFirst({
        where: { name: payload.session },
        include: { workspace: true },
      });

      if (!session) {
        return reply.status(404).send({ error: 'Session not found' });
      }

      const webhookEvent = await prisma.webhookEvent.create({
        data: {
          workspaceId: session.workspaceId,
          sessionId: session.id,
          type: payload.event as any,
          payload: payload.data,
        },
      });

      await handleWebhookEvent(session.workspaceId, session.id, payload.event, payload.data);

      return reply.send({ success: true, eventId: webhookEvent.id });
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new AppError('VALIDATION_ERROR', 'Invalid webhook payload', 400, error.flatten());
      }
      throw error;
    }
  });

  app.get('/sessions', async (request) => {
    const workspaceId = (request as any).user.workspaceId;
    const sessions = await prisma.session.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
    });
    return sessions;
  });

  app.post('/sessions', async (request, reply) => {
    const workspaceId = (request as any).user.workspaceId;
    const schema = z.object({
      name: z.string().min(1).max(50),
      webhookUrl: z.string().url().optional(),
      webhookEvents: z.array(z.string()).optional(),
    });
    const body = schema.parse(request.body);

    const existing = await prisma.session.findFirst({
      where: { workspaceId, name: body.name },
    });
    if (existing) {
      throw new AppError('CONFLICT', 'Session name already exists', 409);
    }

    const session = await prisma.session.create({
      data: {
        workspaceId,
        name: body.name,
        status: 'CONNECTING',
      },
    });

    try {
      await openwaClient.createSession(body.name, {
        multiSession: true,
        webhookUrl: body.webhookUrl || `${config.openwa.url}/webhook/openwa`,
        webhookEvents: body.webhookEvents || [
          'message.received',
          'message.sent',
          'message.ack',
          'chat.new',
          'contact.new',
          'group.new',
          'group.participants.changed',
          'session.status',
          'device.battery',
          'device.charging',
        ],
      });

      await prisma.session.update({
        where: { id: session.id },
        data: { status: 'QR_CODE' },
      });
    } catch (error) {
      await prisma.session.update({
        where: { id: session.id },
        data: { status: 'FAILED' },
      });
      throw new AppError('EXTERNAL_SERVICE_ERROR', 'Failed to create OpenWA session', 502);
    }

    return reply.status(201).send(session);
  });

  app.get('/sessions/:id', async (request, reply) => {
    const workspaceId = (request as any).user.workspaceId;
    const { id } = request.params as { id: string };

    const session = await prisma.session.findFirst({
      where: { id, workspaceId },
    });

    if (!session) {
      throw new AppError('NOT_FOUND', 'Session not found', 404);
    }

    const openwaStatus = await openwaClient.getSession(session.name).catch(() => null);
    return { ...session, openwaStatus };
  });

  app.get('/sessions/:id/qr', async (request, reply) => {
    const workspaceId = (request as any).user.workspaceId;
    const { id } = request.params as { id: string };
    const format = (request.query as any).format || 'base64';

    const session = await prisma.session.findFirst({
      where: { id, workspaceId },
    });

    if (!session) {
      throw new AppError('NOT_FOUND', 'Session not found', 404);
    }

    const qrCode = await openwaClient.getQRCode(session.name, format as any);
    
    if (format === 'image') {
      reply.header('Content-Type', 'image/png');
      return reply.send(qrCode);
    }

    return { qrCode };
  });

  app.post('/sessions/:id/pair', async (request, reply) => {
    const workspaceId = (request as any).user.workspaceId;
    const { id } = request.params as { id: string };
    const schema = z.object({ phoneNumber: z.string().min(10) });
    const { phoneNumber } = schema.parse(request.body);

    const session = await prisma.session.findFirst({
      where: { id, workspaceId },
    });

    if (!session) {
      throw new AppError('NOT_FOUND', 'Session not found', 404);
    }

    const result = await openwaClient.getPairingCode(session.name, phoneNumber);
    return result;
  });

  app.post('/sessions/:id/logout', async (request, reply) => {
    const workspaceId = (request as any).user.workspaceId;
    const { id } = request.params as { id: string };

    const session = await prisma.session.findFirst({
      where: { id, workspaceId },
    });

    if (!session) {
      throw new AppError('NOT_FOUND', 'Session not found', 404);
    }

    await openwaClient.logoutSession(session.name);
    await prisma.session.update({
      where: { id: session.id },
      data: { status: 'LOGGED_OUT' },
    });

    return { success: true };
  });

  app.delete('/sessions/:id', async (request, reply) => {
    const workspaceId = (request as any).user.workspaceId;
    const { id } = request.params as { id: string };

    const session = await prisma.session.findFirst({
      where: { id, workspaceId },
    });

    if (!session) {
      throw new AppError('NOT_FOUND', 'Session not found', 404);
    }

    await openwaClient.deleteSession(session.name);
    await prisma.session.delete({ where: { id: session.id } });

    return { success: true };
  });

app.post('/sessions/:id/send', async (request, reply) => {
    const workspaceId = (request as any).user.workspaceId;
    const { id } = request.params as { id: string };
    const schema = z.object({
      chatId: z.string(),
      type: z.enum(['text', 'media', 'location', 'contact', 'buttons', 'list', 'template']),
      content: z.string().optional(),
      media: z.string().optional(),
      mimeType: z.string().optional(),
      fileName: z.string().optional(),
      caption: z.string().optional(),
      latitude: z.number().optional(),
      longitude: z.number().optional(),
      name: z.string().optional(),
      address: z.string().optional(),
      contacts: z.array(z.object({
        name: z.string(),
        phoneNumber: z.string(),
        email: z.string().optional(),
        organization: z.string().optional(),
      })).optional(),
      buttons: z.array(z.object({
        id: z.string(),
        title: z.string(),
      })).optional(),
      footer: z.string().optional(),
      header: z.object({
        type: z.enum(['text', 'media']),
        content: z.string(),
      }).optional(),
      sections: z.array(z.object({
        title: z.string(),
        rows: z.array(z.object({
          id: z.string(),
          title: z.string(),
          description: z.string().optional(),
        })),
      })).optional(),
      templateName: z.string().optional(),
      languageCode: z.string().optional(),
      components: z.array(z.any()).optional(),
      quotedMessageId: z.string().optional(),
      mentions: z.array(z.string()).optional(),
    });
    const body = schema.parse(request.body);

    const session = await prisma.session.findFirst({
      where: { id, workspaceId },
    });

    if (!session) {
      throw new AppError('NOT_FOUND', 'Session not found', 404);
    }

    let result;
    const typedBody = body as any;
    switch (body.type) {
      case 'text':
        result = await openwaClient.sendText(session.name, typedBody.chatId, typedBody.content!, {
          quotedMessageId: typedBody.quotedMessageId,
          mentions: typedBody.mentions,
          linkPreview: true,
        });
        break;
      case 'media':
        result = await openwaClient.sendMedia(session.name, typedBody.chatId, typedBody.media!, typedBody.mimeType!, {
          filename: typedBody.fileName,
          caption: typedBody.caption,
          quotedMessageId: typedBody.quotedMessageId,
        });
        break;
      case 'location':
        result = await openwaClient.sendLocation(session.name, typedBody.chatId, typedBody.latitude!, typedBody.longitude!, typedBody.name, typedBody.address);
        break;
      case 'contact':
        result = await openwaClient.sendContact(session.name, typedBody.chatId, [{
          name: typedBody.name!,
          phoneNumber: typedBody.phoneNumber!,
          email: typedBody.email,
          organization: typedBody.organization,
        }]);
        break;
      case 'buttons':
        result = await openwaClient.sendButtons(session.name, typedBody.chatId, typedBody.content!, typedBody.buttons!, {
          footer: typedBody.footer,
          header: typedBody.header,
        });
        break;
      case 'list':
        result = await openwaClient.sendList(session.name, typedBody.chatId, typedBody.content!, typedBody.content!, typedBody.sections!, {
          footer: typedBody.footer,
        });
        break;
      case 'template':
        result = await openwaClient.sendTemplate(session.name, typedBody.chatId, typedBody.templateName!, typedBody.languageCode!, typedBody.components!);
        break;
      default:
        throw new AppError('VALIDATION_ERROR', 'Invalid message type', 400);
    }

    return result;
  });
}

async function handleWebhookEvent(workspaceId: string, sessionId: string, event: string, data: any) {
  switch (event) {
    case 'message.received':
      await handleIncomingMessage(workspaceId, sessionId, data);
      break;
    case 'message.sent':
    case 'message.ack':
      await handleMessageStatusUpdate(workspaceId, sessionId, data);
      break;
    case 'chat.new':
      await handleNewChat(workspaceId, sessionId, data);
      break;
    case 'contact.new':
      await handleNewContact(workspaceId, sessionId, data);
      break;
    case 'session.status':
      await handleSessionStatusChange(workspaceId, sessionId, data);
      break;
  }
}

async function handleIncomingMessage(workspaceId: string, sessionId: string, data: any) {
  const { id, from, to, body, type, timestamp, chatId, author, isGroup, quotedMsg, mediaUrl, mimeType, filename, filesize } = data;

  let contact = await prisma.contact.findFirst({
    where: { workspaceId, phoneNumber: from },
  });

  if (!contact) {
    contact = await prisma.contact.create({
      data: {
        workspaceId,
        phoneNumber: from,
        name: data.notifyName || from,
        isOptedIn: true,
        optedInAt: new Date(),
      },
    });
  } else {
    await prisma.contact.update({
      where: { id: contact.id },
      data: { lastMessageAt: new Date() },
    });
  }

  let conversation = await prisma.conversation.findFirst({
    where: { workspaceId, contactId: contact.id, sessionId },
  });

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        workspaceId,
        sessionId,
        contactId: contact.id,
        status: 'OPEN',
        lastMessageAt: new Date(),
      },
    });
  } else {
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { 
        lastMessageAt: new Date(),
        status: 'OPEN',
      },
    });
  }

  const message = await prisma.message.create({
    data: {
      workspaceId,
      conversationId: conversation.id,
      sessionId,
      contactId: contact.id,
      direction: 'INCOMING',
      type: mapMessageType(type),
      content: body,
      mediaUrl,
      mediaMimeType: mimeType,
      mediaSize: filesize,
      mediaFileName: filename,
      externalId: id,
      status: 'DELIVERED',
      metadata: { isGroup, author, quotedMsg, timestamp },
      sentAt: new Date(timestamp * 1000),
      deliveredAt: new Date(),
    },
  });

  await notifyRealTime(workspaceId, 'message:new', {
    message: { ...message, contact },
    conversationId: conversation.id,
  });
}

async function handleMessageStatusUpdate(workspaceId: string, sessionId: string, data: any) {
  const { id, ack, chatId } = data;

  const message = await prisma.message.findFirst({
    where: { workspaceId, externalId: id },
  });

  if (!message) return;

  const statusMap: Record<number, string> = {
    1: 'SENT',
    2: 'DELIVERED',
    3: 'READ',
  };

  const newStatus = statusMap[ack] || 'SENT';
  
  await prisma.message.update({
    where: { id: message.id },
    data: {
      status: newStatus as any,
      ...(newStatus === 'SENT' && { sentAt: new Date() }),
      ...(newStatus === 'DELIVERED' && { deliveredAt: new Date() }),
      ...(newStatus === 'READ' && { readAt: new Date() }),
    },
  });

  await notifyRealTime(workspaceId, 'message:update', {
    messageId: message.id,
    status: newStatus,
    conversationId: message.conversationId,
  });
}

async function handleNewChat(workspaceId: string, sessionId: string, data: any) {
  // Chat creation is handled in message handler
}

async function handleNewContact(workspaceId: string, sessionId: string, data: any) {
  const { id, name, number, isBusiness, profilePic } = data;

  await prisma.contact.upsert({
    where: { workspaceId_phoneNumber: { workspaceId, phoneNumber: number } },
    create: {
      workspaceId,
      phoneNumber: number,
      name: name || number,
      avatarUrl: profilePic,
      isOptedIn: false,
    },
    update: {
      name: name || number,
      avatarUrl: profilePic,
    },
  });
}

async function handleSessionStatusChange(workspaceId: string, sessionId: string, data: any) {
  const { state, battery, charging } = data;

  const statusMap: Record<string, string> = {
    CONNECTED: 'CONNECTED',
    DISCONNECTED: 'DISCONNECTED',
    CONNECTING: 'CONNECTING',
    QR_CODE: 'QR_CODE',
    PAIRING_CODE: 'PAIRING_CODE',
    UNPAIRED: 'DISCONNECTED',
    UNPAIRED_IDLE: 'DISCONNECTED',
    TIMEOUT: 'FAILED',
    CONFLICT: 'FAILED',
  };

  await prisma.session.update({
    where: { id: sessionId },
    data: {
      status: statusMap[state] || 'DISCONNECTED',
      lastConnectedAt: state === 'CONNECTED' ? new Date() : undefined,
      deviceInfo: { battery, charging },
    },
  });

  await notifyRealTime(workspaceId, 'session:status', {
    sessionId,
    status: statusMap[state] || 'DISCONNECTED',
    battery,
    charging,
  });
}

function mapMessageType(type: string): string {
  const typeMap: Record<string, string> = {
    chat: 'TEXT',
    image: 'IMAGE',
    video: 'VIDEO',
    audio: 'AUDIO',
    document: 'DOCUMENT',
    location: 'LOCATION',
    vcard: 'CONTACT',
    sticker: 'STICKER',
    reaction: 'REACTION',
    buttons_response: 'BUTTON',
    list_response: 'LIST',
    template: 'TEMPLATE',
  };
  return typeMap[type] || 'TEXT';
}

async function notifyRealTime(workspaceId: string, event: string, data: any) {
  // This will be implemented with the WebSocket server
  // For now, we'll use a simple event emitter pattern
  // The actual WebSocket implementation will broadcast to connected clients
}