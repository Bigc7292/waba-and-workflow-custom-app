import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { AppError } from '../../common/errors';

const broadcastQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  status: z.enum(['DRAFT', 'SCHEDULED', 'SENDING', 'COMPLETED', 'FAILED', 'CANCELLED']).optional(),
  sortBy: z.enum(['createdAt', 'scheduledAt', 'startedAt', 'completedAt', 'name']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

const broadcastCreateSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  segmentConfig: z.record(z.any()).default({}),
  templateId: z.string().optional(),
  templateVars: z.record(z.any()).default({}),
  scheduledAt: z.string().datetime().optional(),
});

const broadcastUpdateSchema = broadcastCreateSchema.partial();

const segmentPreviewSchema = z.object({
  segmentConfig: z.record(z.any()).default({}),
});

export async function registerBroadcastRoutes(app: FastifyInstance) {
  app.get('/broadcasts', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const query = broadcastQuerySchema.parse(request.query);
    const skip = (query.page - 1) * query.limit;

    const where: any = { workspaceId: user.workspaceId };
    if (query.status) where.status = query.status;

    const [broadcasts, total] = await Promise.all([
      prisma.broadcast.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { [query.sortBy]: query.sortOrder },
        include: {
          _count: { select: { recipients: true } },
        },
      }),
      prisma.broadcast.count({ where }),
    ]);

    return { data: broadcasts, meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) } };
  });

  app.get('/broadcasts/stats', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;

    const [total, draft, scheduled, sending, completed, failed] = await Promise.all([
      prisma.broadcast.count({ where: { workspaceId: user.workspaceId } }),
      prisma.broadcast.count({ where: { workspaceId: user.workspaceId, status: 'DRAFT' } }),
      prisma.broadcast.count({ where: { workspaceId: user.workspaceId, status: 'SCHEDULED' } }),
      prisma.broadcast.count({ where: { workspaceId: user.workspaceId, status: 'SENDING' } }),
      prisma.broadcast.count({ where: { workspaceId: user.workspaceId, status: 'COMPLETED' } }),
      prisma.broadcast.count({ where: { workspaceId: user.workspaceId, status: 'FAILED' } }),
    ]);

    const recent = await prisma.broadcast.findMany({
      where: { workspaceId: user.workspaceId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, name: true, status: true, totalRecipients: true, sentCount: true, deliveredCount: true, readCount: true, failedCount: true, createdAt: true },
    });

    return { total, draft, scheduled, sending, completed, failed, recent };
  });

  app.get('/broadcasts/:id', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const broadcast = await prisma.broadcast.findFirst({
      where: { id, workspaceId: user.workspaceId },
      include: {
        recipients: {
          include: { contact: { select: { id: true, name: true, phoneNumber: true, avatarUrl: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!broadcast) {
      throw new AppError('NOT_FOUND', 'Broadcast not found', 404);
    }

    return broadcast;
  });

  app.post('/broadcasts', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request, reply) => {
    const user = (request as any).user;
    const body = broadcastCreateSchema.parse(request.body);

    const segmentConfig = body.segmentConfig;
    const where: any = { workspaceId: user.workspaceId, isOptedIn: true };
    
    if (segmentConfig.tags?.length) where.tags = { hasEvery: segmentConfig.tags };
    if (segmentConfig.lifecycleStage) where.lifecycleStage = segmentConfig.lifecycleStage;
    if (segmentConfig.hasConversation !== undefined) {
      if (segmentConfig.hasConversation) {
        where.conversations = { some: {} };
      } else {
        where.conversations = { none: {} };
      }
    }

const contacts = await prisma.contact.findMany({ where, select: { id: true } });
    
    if (contacts.length === 0) {
      throw new AppError('VALIDATION_ERROR', 'No contacts match the segment criteria', 400);
    }

    const broadcast = await prisma.broadcast.create({
      data: {
        workspaceId: user.workspaceId,
        name: body.name,
        description: body.description,
        segmentConfig: body.segmentConfig,
        templateId: body.templateId,
        templateVars: body.templateVars,
        status: body.scheduledAt ? 'SCHEDULED' : 'DRAFT',
        scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
        totalRecipients: contacts.length,
        recipients: {
          create: contacts.map((c: any) => ({ contactId: c.id, status: 'PENDING' })),
        },
      },
      include: { _count: { select: { recipients: true } } },
    });

    if (!body.scheduledAt) {
      processBroadcast(broadcast.id, user.workspaceId);
    }

    return reply.status(201).send(broadcast);
  });

  app.patch('/broadcasts/:id', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };
    const body = broadcastUpdateSchema.parse(request.body);

    const broadcast = await prisma.broadcast.findFirst({
      where: { id, workspaceId: user.workspaceId },
    });

    if (!broadcast) {
      throw new AppError('NOT_FOUND', 'Broadcast not found', 404);
    }

    if (broadcast.status !== 'DRAFT' && broadcast.status !== 'SCHEDULED') {
      throw new AppError('CONFLICT', 'Cannot update broadcast in current state', 409);
    }

    const data: any = { ...body };
    if (body.scheduledAt) data.scheduledAt = new Date(body.scheduledAt);
    if (body.scheduledAt === null) data.status = 'DRAFT';

    return prisma.broadcast.update({ where: { id }, data });
  });

  app.post('/broadcasts/:id/send', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const broadcast = await prisma.broadcast.findFirst({
      where: { id, workspaceId: user.workspaceId },
    });

    if (!broadcast) {
      throw new AppError('NOT_FOUND', 'Broadcast not found', 404);
    }

    if (broadcast.status === 'SENDING') {
      throw new AppError('CONFLICT', 'Broadcast is already sending', 409);
    }

    if (broadcast.status === 'COMPLETED' || broadcast.status === 'CANCELLED') {
      throw new AppError('CONFLICT', 'Cannot send completed or cancelled broadcast', 409);
    }

    await prisma.broadcast.update({
      where: { id },
      data: { status: 'SENDING', startedAt: new Date() },
    });

    processBroadcast(id, user.workspaceId);

    return { success: true, message: 'Broadcast started' };
  });

  app.post('/broadcasts/:id/cancel', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const broadcast = await prisma.broadcast.findFirst({
      where: { id, workspaceId: user.workspaceId },
    });

    if (!broadcast) {
      throw new AppError('NOT_FOUND', 'Broadcast not found', 404);
    }

    if (broadcast.status === 'COMPLETED' || broadcast.status === 'CANCELLED') {
      throw new AppError('CONFLICT', 'Cannot cancel completed broadcast', 409);
    }

    await prisma.broadcast.update({ where: { id }, data: { status: 'CANCELLED', completedAt: new Date() } });

    return { success: true };
  });

  app.post('/broadcasts/:id/retry-failed', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const broadcast = await prisma.broadcast.findFirst({
      where: { id, workspaceId: user.workspaceId },
    });

    if (!broadcast) {
      throw new AppError('NOT_FOUND', 'Broadcast not found', 404);
    }

    await prisma.broadcastRecipient.updateMany({
      where: { broadcastId: id, status: 'FAILED' },
      data: { status: 'PENDING', failureReason: null },
    });

    await prisma.broadcast.update({
      where: { id },
      data: { status: 'SENDING', failedCount: 0 },
    });

    processBroadcast(id, user.workspaceId);

    return { success: true };
  });

  app.get('/broadcasts/:id/recipients', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };
    const query = z.object({
      page: z.coerce.number().min(1).default(1),
      limit: z.coerce.number().min(1).max(100).default(50),
      status: z.enum(['PENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED', 'OPTED_OUT']).optional(),
    }).parse(request.query);

    const where: any = { broadcastId: id };
    if (query.status) where.status = query.status;

    const [recipients, total] = await Promise.all([
      prisma.broadcastRecipient.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: { contact: { select: { id: true, name: true, phoneNumber: true, avatarUrl: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.broadcastRecipient.count({ where }),
    ]);

    return { data: recipients, meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) } };
  });

  app.post('/broadcasts/preview-segment', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const body = segmentPreviewSchema.parse(request.body);

    const where: any = { workspaceId: user.workspaceId, isOptedIn: true };
    const config = body.segmentConfig;

    if (config.tags?.length) where.tags = { hasEvery: config.tags };
    if (config.lifecycleStage) where.lifecycleStage = config.lifecycleStage;
    if (config.hasConversation !== undefined) {
      where.conversations = config.hasConversation ? { some: {} } : { none: {} };
    }

    const count = await prisma.contact.count({ where });
    const sample = await prisma.contact.findMany({
      where,
      take: 10,
      select: { id: true, name: true, phoneNumber: true, tags: true, lifecycleStage: true },
    });

    return { estimatedCount: count, sample };
  });

  app.delete('/broadcasts/:id', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const broadcast = await prisma.broadcast.findFirst({
      where: { id, workspaceId: user.workspaceId },
    });

    if (!broadcast) {
      throw new AppError('NOT_FOUND', 'Broadcast not found', 404);
    }

    if (broadcast.status === 'SENDING') {
      throw new AppError('CONFLICT', 'Cannot delete sending broadcast', 409);
    }

    await prisma.broadcast.delete({ where: { id } });
    return { success: true };
  });
}

async function processBroadcast(broadcastId: string, workspaceId: string) {
  const broadcast = await prisma.broadcast.findUnique({
    where: { id: broadcastId },
    include: { recipients: { where: { status: 'PENDING' }, include: { contact: true }, take: 100 } },
  });

  if (!broadcast || broadcast.status === 'CANCELLED') return;

  for (const recipient of broadcast.recipients) {
    if (broadcast.status === 'CANCELLED') break;

    try {
      await prisma.broadcastRecipient.update({
        where: { id: recipient.id },
        data: { status: 'SENT', sentAt: new Date() },
      });

      await prisma.broadcast.update({
        where: { id: broadcastId },
        data: { sentCount: { increment: 1 } },
      });

      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      await prisma.broadcastRecipient.update({
        where: { id: recipient.id },
        data: { status: 'FAILED', failureReason: error instanceof Error ? error.message : 'Unknown error' },
      });

      await prisma.broadcast.update({
        where: { id: broadcastId },
        data: { failedCount: { increment: 1 } },
      });
    }
  }

  const final = await prisma.broadcast.findUnique({
    where: { id: broadcastId },
    include: { _count: { select: { recipients: { where: { status: { in: ['SENT', 'DELIVERED', 'READ'] } } } } } },
  });

  if (final && final.sentCount + final.failedCount >= final.totalRecipients) {
    await prisma.broadcast.update({
      where: { id: broadcastId },
      data: { status: final.failedCount === final.totalRecipients ? 'FAILED' : 'COMPLETED', completedAt: new Date() },
    });
  }
}



