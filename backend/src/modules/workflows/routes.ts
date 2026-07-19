import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { AppError } from '../../common/errors';

const workflowQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  status: z.enum(['DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED', 'ERROR']).optional(),
  search: z.string().optional(),
});

const workflowCreateSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  triggerType: z.string(),
  triggerConfig: z.record(z.any()).default({}),
  n8nWorkflowId: z.string().optional(),
});

const workflowUpdateSchema = workflowCreateSchema.partial();

const executionQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  status: z.string().optional(),
});

export async function registerWorkflowRoutes(app: FastifyInstance) {
  app.get('/workflows', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const query = workflowQuerySchema.parse(request.query);

    const where: any = { workspaceId: user.workspaceId };
    if (query.status) where.status = query.status;
    if (query.search) where.name = { contains: query.search, mode: 'insensitive' };

    const [workflows, total] = await Promise.all([
      prisma.workflow.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { updatedAt: 'desc' },
        include: { _count: { select: { executions: true } } },
      }),
      prisma.workflow.count({ where }),
    ]);

    return { data: workflows, meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) } };
  });

  app.get('/workflows/templates', {
    preHandler: [app.authenticate],
  }, async () => {
    return [
      {
        id: 'welcome-flow',
        name: 'Welcome Flow',
        description: 'Auto-reply to first-time contacts with welcome message',
        triggerType: 'message.received',
        category: 'automation',
      },
      {
        id: 'lead-qualification',
        name: 'Lead Qualification',
        description: 'AI-powered lead scoring and routing',
        triggerType: 'message.received',
        category: 'ai',
      },
      {
        id: 'handoff-flow',
        name: 'Agent Handoff',
        description: 'Route conversations to agents on keyword',
        triggerType: 'message.received',
        category: 'routing',
      },
      {
        id: 'broadcast-followup',
        name: 'Broadcast Follow-up',
        description: 'Send follow-up messages after broadcast read',
        triggerType: 'message.ack',
        category: 'broadcast',
      },
      {
        id: 'faq-bot',
        name: 'FAQ Bot',
        description: 'Answer common questions from knowledge base',
        triggerType: 'message.received',
        category: 'ai',
      },
      {
        id: 'optin-manager',
        name: 'Opt-in Manager',
        description: 'Track and manage WhatsApp opt-ins',
        triggerType: 'message.received',
        category: 'compliance',
      },
    ];
  });

  app.post('/workflows', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request, reply) => {
    const user = (request as any).user;
    const body = workflowCreateSchema.parse(request.body);

    const workflow = await prisma.workflow.create({
      data: {
        workspaceId: user.workspaceId,
        name: body.name,
        description: body.description,
        triggerType: body.triggerType,
        triggerConfig: body.triggerConfig,
        n8nWorkflowId: body.n8nWorkflowId || `wf_${Date.now()}`,
        status: 'DRAFT',
      },
    });

    return reply.status(201).send(workflow);
  });

  app.get('/workflows/:id', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const workflow = await prisma.workflow.findFirst({
      where: { id, workspaceId: user.workspaceId },
      include: {
        executions: { take: 20, orderBy: { startedAt: 'desc' } },
      },
    });

    if (!workflow) throw new AppError('NOT_FOUND', 'Workflow not found', 404);

    return workflow;
  });

  app.patch('/workflows/:id', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };
    const body = workflowUpdateSchema.parse(request.body);

    const workflow = await prisma.workflow.findFirst({ where: { id, workspaceId: user.workspaceId } });
    if (!workflow) throw new AppError('NOT_FOUND', 'Workflow not found', 404);

    return prisma.workflow.update({ where: { id }, data: { ...body, version: { increment: 1 } } });
  });

  app.post('/workflows/:id/activate', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const workflow = await prisma.workflow.findFirst({ where: { id, workspaceId: user.workspaceId } });
    if (!workflow) throw new AppError('NOT_FOUND', 'Workflow not found', 404);

    return prisma.workflow.update({ where: { id }, data: { status: 'ACTIVE' } });
  });

  app.post('/workflows/:id/deactivate', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const workflow = await prisma.workflow.findFirst({ where: { id, workspaceId: user.workspaceId } });
    if (!workflow) throw new AppError('NOT_FOUND', 'Workflow not found', 404);

    return prisma.workflow.update({ where: { id }, data: { status: 'PAUSED' } });
  });

  app.post('/workflows/:id/execute', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };
    const body = z.object({ inputData: z.record(z.any()).optional() }).parse(request.body);

    const workflow = await prisma.workflow.findFirst({ where: { id, workspaceId: user.workspaceId } });
    if (!workflow) throw new AppError('NOT_FOUND', 'Workflow not found', 404);

    const execution = await prisma.workflowExecution.create({
      data: {
        workspaceId: user.workspaceId,
        workflowId: id,
        status: 'RUNNING',
        inputData: body.inputData || {},
        startedAt: new Date(),
      },
    });

    return { executionId: execution.id, message: 'Workflow execution started' };
  });

  app.get('/workflows/:id/executions', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };
    const query = executionQuerySchema.parse(request.query);

    const where: any = { workflowId: id, workspaceId: user.workspaceId };
    if (query.status) where.status = query.status;

    const [executions, total] = await Promise.all([
      prisma.workflowExecution.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { startedAt: 'desc' },
      }),
      prisma.workflowExecution.count({ where }),
    ]);

    return { data: executions, meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) } };
  });

  app.get('/workflows/:id/executions/:executionId', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const { id, executionId } = request.params as { id: string; executionId: string };

    const execution = await prisma.workflowExecution.findFirst({
      where: { id: executionId, workflowId: id, workspaceId: user.workspaceId },
    });

    if (!execution) throw new AppError('NOT_FOUND', 'Execution not found', 404);

    return execution;
  });

  app.post('/workflows/:id/duplicate', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request, reply) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const workflow = await prisma.workflow.findFirst({ where: { id, workspaceId: user.workspaceId } });
    if (!workflow) throw new AppError('NOT_FOUND', 'Workflow not found', 404);

    const duplicated = await prisma.workflow.create({
      data: {
        workspaceId: user.workspaceId,
        name: `${workflow.name} (Copy)`,
        description: workflow.description,
        triggerType: workflow.triggerType,
        triggerConfig: workflow.triggerConfig,
        n8nWorkflowId: `wf_${Date.now()}`,
        status: 'DRAFT',
      },
    });

    return reply.status(201).send(duplicated);
  });

  app.delete('/workflows/:id', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const workflow = await prisma.workflow.findFirst({ where: { id, workspaceId: user.workspaceId } });
    if (!workflow) throw new AppError('NOT_FOUND', 'Workflow not found', 404);

    await prisma.workflow.delete({ where: { id } });
    return { success: true };
  });
}



