import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { AppError } from '../../common/errors';

const conversationQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  status: z.enum(['OPEN', 'PENDING', 'CLOSED', 'SNOOZED']).optional(),
  assignedToId: z.string().optional(),
  search: z.string().optional(),
  tags: z.array(z.string()).optional(),
  sortBy: z.enum(['lastMessageAt', 'createdAt', 'priority']).default('lastMessageAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

const conversationUpdateSchema = z.object({
  status: z.enum(['OPEN', 'PENDING', 'CLOSED', 'SNOOZED']).optional(),
  assignedToId: z.string().nullable().optional(),
  subject: z.string().max(200).optional(),
  priority: z.number().min(0).max(10).optional(),
  snoozedUntil: z.string().datetime().nullable().optional(),
  tags: z.array(z.string()).optional(),
});

const noteCreateSchema = z.object({
  content: z.string().min(1).max(5000),
});

export async function registerConversationRoutes(app: FastifyInstance) {
  app.get('/conversations', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const query = conversationQuerySchema.parse(request.query);
    const skip = (query.page - 1) * query.limit;

    const where: any = { workspaceId: user.workspaceId };
    if (query.status) where.status = query.status;
    if (query.assignedToId) where.assignedToId = query.assignedToId;
    if (query.search) {
      where.OR = [
        { contact: { name: { contains: query.search, mode: 'insensitive' } } },
        { contact: { phoneNumber: { contains: query.search } } },
        { subject: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.tags?.length) where.tags = { hasEvery: query.tags };

    const [conversations, total] = await Promise.all([
      prisma.conversation.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { [query.sortBy]: query.sortOrder },
        include: {
          contact: { select: { id: true, name: true, phoneNumber: true, avatarUrl: true, tags: true } },
          assignedTo: { select: { id: true, name: true, email: true } },
          messages: { take: 1, orderBy: { createdAt: 'desc' }, select: { id: true, content: true, type: true, direction: true, createdAt: true, status: true } },
          _count: { select: { messages: { where: { direction: 'INCOMING', status: { not: 'READ' } } } } },
        },
      }),
      prisma.conversation.count({ where }),
    ]);

    return {
      data: conversations,
      meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
    };
  });

  app.get('/conversations/stats', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;

    const [open, pending, closed, unread, assigned] = await Promise.all([
      prisma.conversation.count({ where: { workspaceId: user.workspaceId, status: 'OPEN' } }),
      prisma.conversation.count({ where: { workspaceId: user.workspaceId, status: 'PENDING' } }),
      prisma.conversation.count({ where: { workspaceId: user.workspaceId, status: 'CLOSED' } }),
      prisma.conversation.count({ where: { workspaceId: user.workspaceId, status: { not: 'CLOSED' } } }),
      prisma.conversation.count({ where: { workspaceId: user.workspaceId, assignedToId: user.id } }),
    ]);

    return { open, pending, closed, unread, assigned };
  });

  app.get('/conversations/:id', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const conversation = await prisma.conversation.findFirst({
      where: { id, workspaceId: user.workspaceId },
      include: {
        contact: { select: { id: true, name: true, phoneNumber: true, email: true, company: true, avatarUrl: true, tags: true, lifecycleStage: true, customFields: true, isOptedIn: true } },
        assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true } },
        session: { select: { id: true, name: true, status: true } },
        messages: {
          take: 50,
          orderBy: { createdAt: 'desc' },
          include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
        },
        notes: { orderBy: { createdAt: 'desc' }, include: { user: { select: { id: true, name: true, avatarUrl: true } } } },
      },
    });

    if (!conversation) {
      throw new AppError('NOT_FOUND', 'Conversation not found', 404);
    }

    return conversation;
  });

  app.patch('/conversations/:id', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };
    const body = conversationUpdateSchema.parse(request.body);

    const conversation = await prisma.conversation.findFirst({
      where: { id, workspaceId: user.workspaceId },
    });

    if (!conversation) {
      throw new AppError('NOT_FOUND', 'Conversation not found', 404);
    }

    const data: any = { ...body };
    if (body.snoozedUntil) data.snoozedUntil = new Date(body.snoozedUntil);
    if (body.tags) data.tags = body.tags;

    return prisma.conversation.update({ where: { id }, data });
  });

  app.post('/conversations/:id/assign', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };
    const schema = z.object({ userId: z.string().nullable() });
    const { userId } = schema.parse(request.body);

    const conversation = await prisma.conversation.findFirst({
      where: { id, workspaceId: user.workspaceId },
    });

    if (!conversation) {
      throw new AppError('NOT_FOUND', 'Conversation not found', 404);
    }

    if (userId) {
      const assignee = await prisma.user.findFirst({
        where: { id: userId, workspaceId: user.workspaceId, isActive: true },
      });
      if (!assignee) throw new AppError('NOT_FOUND', 'Assignee not found', 404);
    }

    return prisma.conversation.update({
      where: { id },
      data: { assignedToId: userId, status: userId ? 'OPEN' : undefined },
    });
  });

  app.post('/conversations/:id/notes', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };
    const body = noteCreateSchema.parse(request.body);

    const conversation = await prisma.conversation.findFirst({
      where: { id, workspaceId: user.workspaceId },
    });

    if (!conversation) {
      throw new AppError('NOT_FOUND', 'Conversation not found', 404);
    }

    const note = await prisma.note.create({
      data: {
        workspaceId: user.workspaceId,
        conversationId: id,
        userId: user.id,
        content: body.content,
      },
      include: { user: { select: { id: true, name: true, avatarUrl: true } } },
    });

    return reply.status(201).send(note);
  });

  app.delete('/conversations/:id/notes/:noteId', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const { noteId } = request.params as { noteId: string };

    const note = await prisma.note.findFirst({
      where: { id: noteId, conversation: { workspaceId: user.workspaceId }, userId: user.id },
    });

    if (!note) {
      throw new AppError('NOT_FOUND', 'Note not found or unauthorized', 404);
    }

    await prisma.note.delete({ where: { id: noteId } });
    return { success: true };
  });

  app.post('/conversations/bulk', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const schema = z.object({
      conversationIds: z.array(z.string()).min(1),
      action: z.enum(['close', 'reopen', 'assign', 'tag', 'delete']),
      value: z.string().optional(),
    });
    const { conversationIds, action, value } = schema.parse(request.body);

    switch (action) {
      case 'close':
        await prisma.conversation.updateMany({
          where: { id: { in: conversationIds }, workspaceId: user.workspaceId },
          data: { status: 'CLOSED' },
        });
        break;
      case 'reopen':
        await prisma.conversation.updateMany({
          where: { id: { in: conversationIds }, workspaceId: user.workspaceId },
          data: { status: 'OPEN' },
        });
        break;
      case 'assign':
        if (!value) throw new AppError('VALIDATION_ERROR', 'User ID required for assign action', 400);
        await prisma.conversation.updateMany({
          where: { id: { in: conversationIds }, workspaceId: user.workspaceId },
          data: { assignedToId: value, status: 'OPEN' },
        });
        break;
      case 'tag':
        await prisma.conversation.updateMany({
          where: { id: { in: conversationIds }, workspaceId: user.workspaceId },
          data: { tags: { push: value! } },
        });
        break;
      case 'delete':
        await prisma.conversation.deleteMany({
          where: { id: { in: conversationIds }, workspaceId: user.workspaceId },
        });
        break;
    }

    return { success: true, affected: conversationIds.length };
  });
}



