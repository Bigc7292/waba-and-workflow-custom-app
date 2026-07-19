import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { AppError } from '../../common/errors';

const analyticsQuerySchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  groupBy: z.enum(['day', 'week', 'month']).default('day'),
  workspaceId: z.string().optional(),
});

export async function registerAnalyticsRoutes(app: FastifyInstance) {
  app.get('/analytics/overview', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const query = analyticsQuerySchema.parse(request.query);

    const startDate = query.startDate ? new Date(query.startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = query.endDate ? new Date(query.endDate) : new Date();

    const where: any = { workspaceId: user.workspaceId, createdAt: { gte: startDate, lte: endDate } };

    const [
      totalConversations,
      totalMessages,
      incomingMessages,
      outgoingMessages,
      avgResponseTime,
      totalContacts,
      activeContacts,
      broadcastsSent,
      broadcastDelivered,
      broadcastRead,
    ] = await Promise.all([
      prisma.conversation.count({ where: { workspaceId: user.workspaceId, createdAt: { gte: startDate, lte: endDate } } }),
      prisma.message.count({ where }),
      prisma.message.count({ where: { ...where, direction: 'INCOMING' } }),
      prisma.message.count({ where: { ...where, direction: 'OUTGOING' } }),
      calculateAvgResponseTime(user.workspaceId, startDate, endDate),
      prisma.contact.count({ where: { workspaceId: user.workspaceId } }),
      prisma.contact.count({ where: { workspaceId: user.workspaceId, lastMessageAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }),
      prisma.broadcast.count({ where: { workspaceId: user.workspaceId, status: 'COMPLETED' } }),
      prisma.broadcast.aggregate({ where: { workspaceId: user.workspaceId }, _sum: { deliveredCount: true } }),
      prisma.broadcast.aggregate({ where: { workspaceId: user.workspaceId }, _sum: { readCount: true } }),
    ]);

    const responseRate = incomingMessages > 0 ? (outgoingMessages / incomingMessages * 100).toFixed(1) : '0';
    const deliveryRate = broadcastsSent > 0 ? ((broadcastDelivered._sum.deliveredCount || 0) / broadcastsSent * 100).toFixed(1) : '0';
    const readRate = (broadcastDelivered._sum.deliveredCount || 0) > 0 ? ((broadcastRead._sum.readCount || 0) / (broadcastDelivered._sum.deliveredCount || 0) * 100).toFixed(1) : '0';

    return {
      conversations: { total: totalConversations },
      messages: { total: totalMessages, incoming: incomingMessages, outgoing: outgoingMessages, responseRate: `${responseRate}%` },
      contacts: { total: totalContacts, active: activeContacts },
      broadcasts: { sent: broadcastsSent, delivered: broadcastDelivered._sum.deliveredCount || 0, read: broadcastRead._sum.readCount || 0, deliveryRate: `${deliveryRate}%`, readRate: `${readRate}%` },
      performance: { avgResponseTime },
    };
  });

  app.get('/analytics/conversations', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const query = analyticsQuerySchema.parse(request.query);
    const startDate = query.startDate ? new Date(query.startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = query.endDate ? new Date(query.endDate) : new Date();

    const data = await prisma.$queryRaw`
      SELECT 
        DATE_TRUNC('${query.groupBy}', "createdAt") as period,
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE "status" = 'OPEN') as open,
        COUNT(*) FILTER (WHERE "status" = 'CLOSED') as closed,
        COUNT(*) FILTER (WHERE "status" = 'PENDING') as pending
      FROM "Conversation"
      WHERE "workspaceId" = ${user.workspaceId} AND "createdAt" >= ${startDate} AND "createdAt" <= ${endDate}
      GROUP BY period
      ORDER BY period ASC
    `;

    return data;
  });

  app.get('/analytics/messages', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const query = analyticsQuerySchema.parse(request.query);
    const startDate = query.startDate ? new Date(query.startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = query.endDate ? new Date(query.endDate) : new Date();

    const [volume, byType, byStatus] = await Promise.all([
      prisma.$queryRaw`
        SELECT 
          DATE_TRUNC('${query.groupBy}', "createdAt") as period,
          COUNT(*) FILTER (WHERE "direction" = 'INCOMING') as incoming,
          COUNT(*) FILTER (WHERE "direction" = 'OUTGOING') as outgoing
        FROM "Message"
        WHERE "workspaceId" = ${user.workspaceId} AND "createdAt" >= ${startDate} AND "createdAt" <= ${endDate}
        GROUP BY period
        ORDER BY period ASC
      `,
      prisma.message.groupBy({
        by: ['type'],
        where: { workspaceId: user.workspaceId, createdAt: { gte: startDate, lte: endDate } },
        _count: true,
      }),
      prisma.message.groupBy({
        by: ['status'],
        where: { workspaceId: user.workspaceId, createdAt: { gte: startDate, lte: endDate } },
        _count: true,
      }),
    ]);

    return { volume, byType, byStatus };
  });

  app.get('/analytics/agents', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const query = analyticsQuerySchema.parse(request.query);
    const startDate = query.startDate ? new Date(query.startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = query.endDate ? new Date(query.endDate) : new Date();

    const agents = await prisma.user.findMany({
      where: { workspaces: { some: { workspaceId: user.workspaceId, role: { in: ['AGENT', 'SUPERVISOR', 'ADMIN'] } } } },
      include: {
        assignedConversations: {
          where: { createdAt: { gte: startDate, lte: endDate } },
          include: { messages: { where: { direction: 'OUTGOING', createdAt: { gte: startDate, lte: endDate } } } },
        },
      },
    });

const agentStats = agents.map((agent: any) => {
      const conversations = agent.assignedConversations;
      const messagesSent = conversations.reduce((sum: number, c: any) => sum + c.messages.length, 0);
      const avgResponseTime = calculateAgentAvgResponseTime(conversations);
      
      return {
        id: agent.id,
        name: agent.name,
        email: agent.email,
        conversationsAssigned: conversations.length,
        messagesSent,
        avgResponseTime,
      };
    });

    return agentStats;
  });

  app.get('/analytics/broadcasts', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const query = analyticsQuerySchema.parse(request.query);
    const startDate = query.startDate ? new Date(query.startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = query.endDate ? new Date(query.endDate) : new Date();

    const broadcasts = await prisma.broadcast.findMany({
      where: { workspaceId: user.workspaceId, createdAt: { gte: startDate, lte: endDate } },
      include: { recipients: true },
      orderBy: { createdAt: 'desc' },
    });

return broadcasts.map((b: any) => ({
      id: b.id,
      name: b.name,
      status: b.status,
      total: b.totalRecipients,
      sent: b.sentCount,
      delivered: b.deliveredCount,
      read: b.readCount,
      failed: b.failedCount,
      deliveryRate: b.totalRecipients > 0 ? ((b.deliveredCount / b.totalRecipients) * 100).toFixed(1) : 0,
      readRate: b.deliveredCount > 0 ? ((b.readCount / b.deliveredCount) * 100).toFixed(1) : 0,
      createdAt: b.createdAt,
      sentAt: b.startedAt,
    }));
  });

  app.get('/analytics/contacts', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const query = analyticsQuerySchema.parse(request.query);
    const startDate = query.startDate ? new Date(query.startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = query.endDate ? new Date(query.endDate) : new Date();

    const [byStage, byTag, growth] = await Promise.all([
      prisma.contact.groupBy({
        by: ['lifecycleStage'],
        where: { workspaceId: user.workspaceId },
        _count: true,
      }),
      prisma.contact.findMany({
        where: { workspaceId: user.workspaceId },
        select: { tags: true },
      }),
      prisma.$queryRaw`
        SELECT 
          DATE_TRUNC('${query.groupBy}', "createdAt") as period,
          COUNT(*) as new_contacts
        FROM "Contact"
        WHERE "workspaceId" = ${user.workspaceId} AND "createdAt" >= ${startDate} AND "createdAt" <= ${endDate}
        GROUP BY period
        ORDER BY period ASC
      `,
    ]);

    const tagCounts: Record<string, number> = {};
    for (const contact of byTag) {
      for (const tag of contact.tags) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      }
    }

return {
      byStage: byStage.map((s: any) => ({ stage: s.lifecycleStage, count: s._count })),
      byTag: Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([tag, count]) => ({ tag, count })),
      growth,
    };
  });

  app.get('/analytics/response-times', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const query = analyticsQuerySchema.parse(request.query);
    const startDate = query.startDate ? new Date(query.startDate) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const endDate = query.endDate ? new Date(query.endDate) : new Date();

    const conversations = await prisma.conversation.findMany({
      where: { workspaceId: user.workspaceId, createdAt: { gte: startDate, lte: endDate }, messages: { some: { direction: 'INCOMING' } } },
      include: {
        messages: { where: { direction: { in: ['INCOMING', 'OUTGOING'] } }, orderBy: { createdAt: 'asc' }, select: { direction: true, createdAt: true, senderId: true } },
      },
    });

    const responseTimes: number[] = [];
    const hourly: Record<number, number[]> = {};

    for (const conv of conversations) {
      let lastIncoming: Date | null = null;
      for (const msg of conv.messages) {
        if (msg.direction === 'INCOMING') {
          lastIncoming = msg.createdAt;
        } else if (lastIncoming && msg.senderId) {
          const diff = (msg.createdAt.getTime() - lastIncoming.getTime()) / 1000 / 60;
          if (diff > 0 && diff < 1440) {
            responseTimes.push(diff);
            const hour = lastIncoming.getHours();
            if (!hourly[hour]) hourly[hour] = [];
            hourly[hour].push(diff);
          }
          lastIncoming = null;
        }
      }
    }

    const avg = responseTimes.length > 0 ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length : 0;
    const median = responseTimes.length > 0 ? responseTimes.sort((a, b) => a - b)[Math.floor(responseTimes.length / 2)] : 0;
    const p95 = responseTimes.length > 0 ? responseTimes.sort((a, b) => a - b)[Math.floor(responseTimes.length * 0.95)] : 0;

const byHour = Object.entries(hourly).map(([hour, times]: [string, number[]]) => ({
      hour: parseInt(hour),
      avg: times.reduce((a: number, b: number) => a + b, 0) / times.length,
      count: times.length,
    }));

    return { avg, median, p95, count: responseTimes.length, byHour };
  });

  app.get('/analytics/export', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request, reply) => {
    const user = (request as any).user;
    const query = analyticsQuerySchema.parse(request.query);
    const startDate = query.startDate ? new Date(query.startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = query.endDate ? new Date(query.endDate) : new Date();
    const type = (request.query as any).type || 'conversations';

let data: any;
    let headers: string[] = [];

    switch (type) {
case 'conversations':
        data = await prisma.conversation.findMany({
          where: { workspaceId: user.workspaceId, createdAt: { gte: startDate, lte: endDate } },
          include: { contact: true, assignedTo: true, _count: { select: { messages: true } } },
        });
        headers = ['ID', 'Contact', 'Phone', 'Status', 'Assigned To', 'Messages', 'Created', 'Last Message'];
        data = data.map((c: any) => [c.id, c.contact?.name || '', c.contact?.phoneNumber || '', c.status, c.assignedTo?.name || '', c._count.messages, c.createdAt.toISOString(), c.lastMessageAt?.toISOString() || '']);
        break;
      case 'messages':
        data = await prisma.message.findMany({
          where: { workspaceId: user.workspaceId, createdAt: { gte: startDate, lte: endDate } },
          include: { conversation: { include: { contact: true } } },
        });
        headers = ['ID', 'Direction', 'Type', 'Content', 'Status', 'Contact', 'Conversation', 'Created'];
        data = data.map((m: any) => [m.id, m.direction, m.type, m.content?.substring(0, 100) || '', m.status, m.conversation?.contact?.name || '', m.conversationId, m.createdAt.toISOString()]);
        break;
      case 'contacts':
        data = await prisma.contact.findMany({ where: { workspaceId: user.workspaceId } });
        headers = ['ID', 'Name', 'Phone', 'Email', 'Company', 'Tags', 'Stage', 'Opted In', 'Created'];
        data = data.map((c: any) => [c.id, c.name || '', c.phoneNumber, c.email || '', c.company || '', c.tags.join(';'), c.lifecycleStage, c.isOptedIn ? 'Yes' : 'No', c.createdAt.toISOString()]);
        break;
    }

    const csv = [headers.join(','), ...data.map((row: any[]) => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');

    reply.header('Content-Type', 'text/csv');
    reply.header('Content-Disposition', `attachment; filename="${type}-${Date.now()}.csv"`);
    return csv;
  });
}

async function calculateAvgResponseTime(workspaceId: string, startDate: Date, endDate: Date): Promise<number> {
  const conversations = await prisma.conversation.findMany({
    where: { workspaceId, createdAt: { gte: startDate, lte: endDate } },
    include: { messages: { where: { direction: { in: ['INCOMING', 'OUTGOING'] } }, orderBy: { createdAt: 'asc' }, select: { direction: true, createdAt: true, senderId: true } } },
  });

  const times: number[] = [];
  for (const conv of conversations) {
    let lastIncoming: Date | null = null;
    for (const msg of conv.messages) {
      if (msg.direction === 'INCOMING') lastIncoming = msg.createdAt;
      else if (lastIncoming && msg.senderId) {
        const diff = (msg.createdAt.getTime() - lastIncoming.getTime()) / 1000 / 60;
        if (diff > 0 && diff < 1440) times.push(diff);
        lastIncoming = null;
      }
    }
  }

  return times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
}

function calculateAgentAvgResponseTime(conversations: any[]): number {
  const times: number[] = [];
  for (const conv of conversations) {
    let lastIncoming: Date | null = null;
    for (const msg of conv.messages) {
      if (msg.direction === 'INCOMING') lastIncoming = msg.createdAt;
      else if (lastIncoming && msg.senderId) {
        const diff = (msg.createdAt.getTime() - lastIncoming.getTime()) / 1000 / 60;
        if (diff > 0 && diff < 1440) times.push(diff);
        lastIncoming = null;
      }
    }
  }
  return times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
}



