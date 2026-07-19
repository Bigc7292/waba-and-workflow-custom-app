import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '@database/client';
import { AppError } from '@common/errors';
import { openwaClient } from '@openwa/client';

const messageQuerySchema = z.object({
  conversationId: z.string(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
  before: z.string().datetime().optional(),
});

const sendMessageSchema = z.object({
  conversationId: z.string(),
  sessionId: z.string(),
  type: z.enum(['text', 'media', 'location', 'contact', 'buttons', 'list', 'template', 'reaction']),
  content: z.string().optional(),
  media: z.object({
    url: z.string().url().optional(),
    base64: z.string().optional(),
    mimeType: z.string(),
    filename: z.string().optional(),
    caption: z.string().optional(),
  }).optional(),
  location: z.object({ latitude: z.number(), longitude: z.number(), name: z.string().optional(), address: z.string().optional() }).optional(),
  contact: z.object({ name: z.string(), phoneNumber: z.string(), email: z.string().optional(), organization: z.string().optional() }).optional(),
  buttons: z.array(z.object({ id: z.string(), title: z.string() })).optional(),
  list: z.object({ buttonText: z.string(), sections: z.array(z.object({ title: z.string(), rows: z.array(z.object({ id: z.string(), title: z.string(), description: z.string().optional() })) })) }).optional(),
  template: z.object({ name: z.string(), language: z.string(), components: z.array(z.any()) }).optional(),
  reaction: z.object({ messageId: z.string(), emoji: z.string() }).optional(),
  quotedMessageId: z.string().optional(),
  mentions: z.array(z.string()).optional(),
});

export async function registerMessageRoutes(app: FastifyInstance) {
  app.get('/messages', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const query = messageQuerySchema.parse(request.query);

    const conversation = await prisma.conversation.findFirst({
      where: { id: query.conversationId, workspaceId: user.workspaceId },
    });

    if (!conversation) {
      throw new AppError('NOT_FOUND', 'Conversation not found', 404);
    }

    const where: any = { conversationId: query.conversationId };
    if (query.before) where.createdAt = { lt: new Date(query.before) };

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
      }),
      prisma.message.count({ where }),
    ]);

    return {
      data: messages.reverse(),
      meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
    };
  });

  app.post('/messages', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const user = (request as any).user;
    const body = sendMessageSchema.parse(request.body);

    const conversation = await prisma.conversation.findFirst({
      where: { id: body.conversationId, workspaceId: user.workspaceId },
      include: { contact: true, session: true },
    });

    if (!conversation) {
      throw new AppError('NOT_FOUND', 'Conversation not found', 404);
    }

    const session = conversation.session;
    if (!session || session.status !== 'CONNECTED') {
      throw new AppError('EXTERNAL_SERVICE_ERROR', 'WhatsApp session not connected', 503);
    }

    let result: any;

    try {
      switch (body.type) {
        case 'text':
          result = await openwaClient.sendText(session.name, conversation.contact.phoneNumber, body.content || '', {
            quotedMessageId: body.quotedMessageId,
            mentions: body.mentions,
            linkPreview: true,
          });
          break;
        case 'media':
          if (!body.media) throw new AppError('VALIDATION_ERROR', 'Media required', 400);
          if (body.media.url) {
            result = await openwaClient.sendMedia(session.name, conversation.contact.phoneNumber, body.media.url, body.media.mimeType, {
              filename: body.media.filename,
              caption: body.media.caption,
              quotedMessageId: body.quotedMessageId,
            });
          } else if (body.media.base64) {
            result = await openwaClient.sendMedia(session.name, conversation.contact.phoneNumber, body.media.base64, body.media.mimeType, {
              filename: body.media.filename,
              caption: body.media.caption,
              quotedMessageId: body.quotedMessageId,
            });
          }
          break;
        case 'location':
          if (!body.location) throw new AppError('VALIDATION_ERROR', 'Location required', 400);
          result = await openwaClient.sendLocation(session.name, conversation.contact.phoneNumber, body.location.latitude, body.location.longitude, body.location.name, body.location.address);
          break;
        case 'contact':
          if (!body.contact) throw new AppError('VALIDATION_ERROR', 'Contact required', 400);
          result = await openwaClient.sendContact(session.name, conversation.contact.phoneNumber, [body.contact]);
          break;
        case 'buttons':
          if (!body.buttons) throw new AppError('VALIDATION_ERROR', 'Buttons required', 400);
          result = await openwaClient.sendButtons(session.name, conversation.contact.phoneNumber, body.content || '', body.buttons, { footer: 'Sent via Respond.io' });
          break;
        case 'list':
          if (!body.list) throw new AppError('VALIDATION_ERROR', 'List required', 400);
          result = await openwaClient.sendList(session.name, conversation.contact.phoneNumber, body.content || '', body.list.buttonText, body.list.sections);
          break;
        case 'template':
          if (!body.template) throw new AppError('VALIDATION_ERROR', 'Template required', 400);
          result = await openwaClient.sendTemplate(session.name, conversation.contact.phoneNumber, body.template.name, body.template.language, body.template.components);
          break;
        case 'reaction':
          if (!body.reaction) throw new AppError('VALIDATION_ERROR', 'Reaction required', 400);
          result = await openwaClient.sendReaction(session.name, conversation.contact.phoneNumber, body.reaction.messageId, body.reaction.emoji);
          break;
        default:
          throw new AppError('VALIDATION_ERROR', 'Invalid message type', 400);
      }

      const message = await prisma.message.create({
        data: {
          workspaceId: user.workspaceId,
          conversationId: conversation.id,
          sessionId: session.id,
          contactId: conversation.contactId,
          senderId: user.id,
          externalId: result?.id || result?.messageId,
          direction: 'OUTGOING',
          type: body.type.toUpperCase(),
          content: body.content || body.media?.caption || body.location?.name || JSON.stringify(body.contact || body.buttons || body.list || body.template || body.reaction),
          mediaUrl: body.media?.url,
          mediaMimeType: body.media?.mimeType,
          mediaFilename: body.media?.filename,
          status: 'SENT',
          metadata: { openwaResult: result },
        },
      });

      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: new Date(), status: 'OPEN' },
      });

      app.io.to(`conversation:${conversation.id}`).emit('message:new', message);
      app.io.to(`workspace:${user.workspaceId}`).emit('conversation:update', { id: conversation.id, lastMessageAt: new Date() });

      return reply.status(201).send(message);
    } catch (error) {
      if (error instanceof AppError) throw error;
      await prisma.message.create({
        data: {
          workspaceId: user.workspaceId,
          conversationId: conversation.id,
          sessionId: session.id,
          contactId: conversation.contactId,
          senderId: user.id,
          direction: 'OUTGOING',
          type: body.type.toUpperCase(),
          content: body.content || 'Failed to send',
          status: 'FAILED',
          metadata: { error: error instanceof Error ? error.message : 'Unknown error' },
        },
      });
      throw new AppError('EXTERNAL_SERVICE_ERROR', 'Failed to send message via WhatsApp', 502);
    }
  });

  app.post('/messages/read', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const schema = z.object({ messageIds: z.array(z.string()).min(1) });
    const { messageIds } = schema.parse(request.body);

    const messages = await prisma.message.findMany({
      where: { id: { in: messageIds }, conversation: { workspaceId: user.workspaceId }, direction: 'INCOMING' },
    });

    await prisma.message.updateMany({
      where: { id: { in: messageIds }, direction: 'INCOMING' },
      data: { status: 'READ', readAt: new Date() },
    });

    for (const msg of messages) {
      app.io.to(`conversation:${msg.conversationId}`).emit('message:read', { messageId: msg.id, userId: user.id });
    }

    return { success: true };
  });

  app.post('/messages/typing', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const schema = z.object({ conversationId: z.string(), isTyping: z.boolean() });
    const { conversationId, isTyping } = schema.parse(request.body);

    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, workspaceId: user.workspaceId },
    });

    if (!conversation) {
      throw new AppError('NOT_FOUND', 'Conversation not found', 404);
    }

    app.io.to(`conversation:${conversationId}`).emit(isTyping ? 'typing:start' : 'typing:stop', {
      userId: user.id,
      userName: user.name,
      conversationId,
    });

    return { success: true };
  });

  app.post('/webhook/openwa', async (request, reply) => {
    const payload = request.body as {
      event: string;
      session: string;
      timestamp: number;
      data: any;
    };

    const session = await prisma.session.findFirst({
      where: { name: payload.session },
      include: { workspace: true },
    });

    if (!session) {
      return reply.status(404).send({ error: 'Session not found' });
    }

    await prisma.webhookEvent.create({
      data: {
        workspaceId: session.workspaceId,
        sessionId: session.id,
        type: payload.event as any,
        payload: payload.data,
      },
    });

    await handleWebhookEvent(app, session.workspaceId, session.id, payload.event, payload.data);

    return { success: true };
  });
}

async function handleWebhookEvent(app: FastifyInstance, workspaceId: string, sessionId: string, event: string, data: any) {
  const io = app.io;
  const workspaceRoom = `workspace:${workspaceId}`;

  switch (event) {
    case 'message.received':
      await handleIncomingMessage(workspaceId, sessionId, data, io, workspaceRoom);
      break;
    case 'message.sent':
    case 'message.ack':
      await handleMessageStatusUpdate(workspaceId, data, io, workspaceRoom);
      break;
    case 'chat.new':
      await handleNewChat(workspaceId, sessionId, data, io, workspaceRoom);
      break;
    case 'contact.new':
      await handleNewContact(workspaceId, sessionId, data, io, workspaceRoom);
      break;
    case 'session.status':
      await handleSessionStatusChange(workspaceId, sessionId, data, io, workspaceRoom);
      break;
    case 'qr.updated':
      io.to(workspaceRoom).emit('session:qr', { sessionId, qrCode: data.qrCode });
      break;
  }
}

async function handleIncomingMessage(workspaceId: string, sessionId: string, data: any, io: any, workspaceRoom: string) {
  const contactPhone = data.from || data.chatId;
  const session = await prisma.session.findFirst({ where: { id: sessionId } });
  if (!session) return;

  let contact = await prisma.contact.findFirst({
    where: { workspaceId, phoneNumber: contactPhone },
  });

  if (!contact) {
    contact = await prisma.contact.create({
      data: {
        workspaceId,
        phoneNumber: contactPhone,
        name: data.contact?.name || data.pushName || contactPhone,
        source: 'whatsapp',
      },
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
      data: { status: 'OPEN', lastMessageAt: new Date(), unreadCount: { increment: 1 } },
    });
  }

  const message = await prisma.message.create({
    data: {
      workspaceId,
      conversationId: conversation.id,
      sessionId,
      contactId: contact.id,
      externalId: data.id,
      direction: 'INCOMING',
      type: data.type?.toUpperCase() || 'TEXT',
      content: data.body || data.caption || JSON.stringify(data),
      mediaUrl: data.mediaUrl,
      mediaMimeType: data.mimeType,
      mediaFilename: data.filename,
      status: 'DELIVERED',
      metadata: { openwaData: data },
    },
  });

  io.to(workspaceRoom).emit('message:new', message);
  io.to(workspaceRoom).emit('conversation:update', { id: conversation.id, lastMessageAt: new Date(), unreadCount: conversation.unreadCount + 1 });
}

async function handleMessageStatusUpdate(workspaceId: string, data: any, io: any, workspaceRoom: string) {
  const message = await prisma.message.findFirst({
    where: { workspaceId, externalId: data.id },
  });

  if (!message) return;

  const statusMap: Record<string, string> = {
    sent: 'SENT',
    delivered: 'DELIVERED',
    read: 'READ',
    failed: 'FAILED',
  };

  const newStatus = statusMap[data.ack] || statusMap[data.status] || message.status;
  if (newStatus === message.status) return;

  await prisma.message.update({
    where: { id: message.id },
    data: { status: newStatus as any, ...(newStatus === 'READ' ? { readAt: new Date() } : {}) },
  });

  io.to(`conversation:${message.conversationId}`).emit('message:status', { messageId: message.id, status: newStatus });
  io.to(`workspace:${workspaceId}`).emit('conversation:update', { id: message.conversationId, lastMessageAt: new Date() });
}

async function handleNewChat(workspaceId: string, sessionId: string, data: any, io: any, workspaceRoom: string) {
  // Chat creation is handled in message.received
}

async function handleNewContact(workspaceId: string, sessionId: string, data: any, io: any, workspaceRoom: string) {
  const existing = await prisma.contact.findFirst({
    where: { workspaceId, phoneNumber: data.id },
  });

  if (!existing) {
    await prisma.contact.create({
      data: {
        workspaceId,
        phoneNumber: data.id,
        name: data.name || data.pushName || data.id,
        source: 'whatsapp',
      },
    });
  }

  io.to(`workspace:${workspaceId}`).emit('contact:new', { phoneNumber: data.id, name: data.name });
}

async function handleSessionStatusChange(workspaceId: string, sessionId: string, data: any, io: any, workspaceRoom: string) {
  await prisma.session.update({
    where: { id: sessionId },
    data: { status: data.state?.toUpperCase() || 'UNKNOWN' },
  });

  io.to(`workspace:${workspaceId}`).emit('session:status', { sessionId, status: data.state });
}