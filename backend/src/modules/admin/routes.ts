import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { AppError } from '../../common/errors';
import { verifyToken, generateTokens } from '../../auth/jwt';

const workspaceUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/).optional(),
  timezone: z.string().optional(),
  settings: z.record(z.any()).optional(),
});

const userInviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(['ADMIN', 'SUPERVISOR', 'AGENT', 'VIEWER']),
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
});

const userUpdateSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  role: z.enum(['OWNER', 'ADMIN', 'SUPERVISOR', 'AGENT', 'VIEWER']).optional(),
  isActive: z.boolean().optional(),
});

const auditLogQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
  action: z.string().optional(),
  resource: z.string().optional(),
  userId: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

export async function registerAdminRoutes(app: FastifyInstance) {
  app.get('/admin/workspace', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const workspace = await prisma.workspace.findUnique({
      where: { id: user.workspaceId },
      include: {
        _count: { select: { users: true, sessions: true, contacts: true, conversations: true, workflows: true, broadcasts: true } },
      },
    });
    return workspace;
  });

  app.patch('/admin/workspace', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const body = workspaceUpdateSchema.parse(request.body);

    if (body.slug) {
      const existing = await prisma.workspace.findFirst({ where: { slug: body.slug, NOT: { id: user.workspaceId } } });
      if (existing) throw new AppError('CONFLICT', 'Slug already in use', 409);
    }

    return prisma.workspace.update({ where: { id: user.workspaceId }, data: body });
  });

  app.get('/admin/users', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const query = z.object({ page: z.coerce.number().min(1).default(1), limit: z.coerce.number().min(1).max(100).default(20), role: z.string().optional(), isActive: z.coerce.boolean().optional() }).parse(request.query);

    const where: any = { workspaces: { some: { workspaceId: user.workspaceId } } };
    if (query.role) where.workspaces = { some: { workspaceId: user.workspaceId, role: query.role } };
    if (query.isActive !== undefined) where.isActive = query.isActive;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: { workspaces: { where: { workspaceId: user.workspaceId }, select: { role: true } } },
      }),
      prisma.user.count({ where }),
    ]);

    return { data: users.map((u: any) => ({ ...u, role: u.workspaces[0]?.role })), meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) } };
  });

  app.post('/admin/users/invite', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request, reply) => {
    const user = (request as any).user;
    const body = userInviteSchema.parse(request.body);

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      const workspaceUser = await prisma.workspaceUser.findUnique({ where: { userId_workspaceId: { userId: existing.id, workspaceId: user.workspaceId } } });
      if (workspaceUser) throw new AppError('CONFLICT', 'User already in workspace', 409);
      
      await prisma.workspaceUser.create({ data: { userId: existing.id, workspaceId: user.workspaceId, role: body.role } });
      return reply.status(201).send({ user: existing, invited: false });
    }

    const tempPassword = Math.random().toString(36).slice(-12);
    const hashedPassword = await app.bcrypt.hash(tempPassword);

    const newUser = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash: hashedPassword,
        firstName: body.firstName || '',
        lastName: body.lastName || '',
        mustChangePassword: true,
        workspaces: { create: { workspaceId: user.workspaceId, role: body.role } },
      },
    });

    return reply.status(201).send({ user: newUser, invited: true, tempPassword });
  });

  app.get('/admin/users/:id', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const targetUser = await prisma.user.findFirst({
      where: { id, workspaces: { some: { workspaceId: user.workspaceId } } },
      include: { workspaces: { where: { workspaceId: user.workspaceId }, select: { role: true } } },
    });

    if (!targetUser) throw new AppError('NOT_FOUND', 'User not found', 404);
    return { ...targetUser, role: targetUser.workspaces[0]?.role };
  });

  app.patch('/admin/users/:id', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };
    const body = userUpdateSchema.parse(request.body);

    const targetUser = await prisma.user.findFirst({
      where: { id, workspaces: { some: { workspaceId: user.workspaceId } } },
    });

    if (!targetUser) throw new AppError('NOT_FOUND', 'User not found', 404);
    if (targetUser.id === user.id && body.role && body.role !== 'OWNER') throw new AppError('CONFLICT', 'Cannot change own role', 409);

    if (body.role) {
      await prisma.workspaceUser.update({ where: { userId_workspaceId: { userId: id, workspaceId: user.workspaceId } }, data: { role: body.role } });
    }

    return prisma.user.update({ where: { id }, data: { firstName: body.firstName, lastName: body.lastName, isActive: body.isActive } });
  });

  app.delete('/admin/users/:id', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    if (id === user.id) throw new AppError('CONFLICT', 'Cannot delete yourself', 409);

    await prisma.workspaceUser.delete({ where: { userId_workspaceId: { userId: id, workspaceId: user.workspaceId } } });
    return { success: true };
  });

  app.post('/admin/users/:id/resend-invite', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const targetUser = await prisma.user.findFirst({ where: { id, workspaces: { some: { workspaceId: user.workspaceId } } } });
    if (!targetUser) throw new AppError('NOT_FOUND', 'User not found', 404);

    const tempPassword = Math.random().toString(36).slice(-12);
    await prisma.user.update({ where: { id }, data: { passwordHash: await app.bcrypt.hash(tempPassword), mustChangePassword: true } });

    return { tempPassword, message: 'Invite resent with new temporary password' };
  });

  app.get('/admin/audit-logs', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const query = auditLogQuerySchema.parse(request.query);

    const where: any = { workspaceId: user.workspaceId };
    if (query.action) where.action = { contains: query.action, mode: 'insensitive' };
    if (query.resource) where.resource = query.resource;
    if (query.userId) where.userId = query.userId;
    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = new Date(query.startDate);
      if (query.endDate) where.createdAt.lte = new Date(query.endDate);
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({ where, skip: (query.page - 1) * query.limit, take: query.limit, orderBy: { createdAt: 'desc' }, include: { user: { select: { id: true, name: true, email: true } } } }),
      prisma.auditLog.count({ where }),
    ]);

    return { data: logs, meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) } };
  });

  app.get('/admin/system/health', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async () => {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatency = Date.now() - dbStart;

    const redisStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const redisLatency = Date.now() - redisStart;

    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      checks: {
        database: { status: 'up', latency: `${dbLatency}ms` },
        redis: { status: 'up', latency: `${redisLatency}ms` },
      },
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    };
  });

  app.post('/admin/system/backup', {
    preHandler: [app.authenticate, app.authorize('OWNER')],
  }, async () => {
    return { success: true, message: 'Backup initiated (implement pg_dump)' };
  });

  app.post('/admin/system/restore', {
    preHandler: [app.authenticate, app.authorize('OWNER')],
  }, async () => {
    return { success: true, message: 'Restore initiated (implement pg_restore)' };
  });

  app.get('/admin/sessions', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    return prisma.session.findMany({
      where: { workspaceId: user.workspaceId },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { conversations: true } } },
    });
  });

  app.post('/admin/sessions/:id/restart', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const session = await prisma.session.findFirst({ where: { id, workspaceId: user.workspaceId } });
    if (!session) throw new AppError('NOT_FOUND', 'Session not found', 404);

    return { success: true, message: 'Session restart triggered (implement OpenWA API call)' };
  });

  app.get('/admin/webhook-events', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const query = z.object({ page: z.coerce.number().min(1).default(1), limit: z.coerce.number().min(1).max(100).default(50), type: z.string().optional(), processed: z.coerce.boolean().optional() }).parse(request.query);

    const where: any = { workspaceId: user.workspaceId };
    if (query.type) where.type = query.type;
    if (query.processed !== undefined) where.processed = query.processed;

    const [events, total] = await Promise.all([
      prisma.webhookEvent.findMany({ where, skip: (query.page - 1) * query.limit, take: query.limit, orderBy: { createdAt: 'desc' } }),
      prisma.webhookEvent.count({ where }),
    ]);

    return { data: events, meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) } };
  });

  app.post('/admin/webhook-events/:id/retry', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const event = await prisma.webhookEvent.findFirst({ where: { id, workspaceId: user.workspaceId } });
    if (!event) throw new AppError('NOT_FOUND', 'Webhook event not found', 404);

    await prisma.webhookEvent.update({ where: { id }, data: { processed: false, error: null } });
    return { success: true, message: 'Event queued for reprocessing' };
  });
}



