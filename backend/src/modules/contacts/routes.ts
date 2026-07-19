import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { AppError } from '../../common/errors';
import { parse } from 'csv-parse/sync';
import { formatPhoneNumber } from '../../utils/phone';

const contactQuerySchema = z.object({
  page: z.coerce.number().default(1),
  limit: z.coerce.number().max(100).default(20),
  search: z.string().optional(),
  tags: z.array(z.string()).optional(),
  lifecycleStage: z.string().optional(),
  isOptedIn: z.coerce.boolean().optional(),
  sortBy: z.enum(['name', 'phoneNumber', 'lastMessageAt', 'createdAt']).default('lastMessageAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

const contactCreateSchema = z.object({
  phoneNumber: z.string().min(10),
  name: z.string().optional(),
  email: z.string().email().optional(),
  company: z.string().optional(),
  tags: z.array(z.string()).default([]),
  customFields: z.record(z.unknown()).default({}),
});

const contactUpdateSchema = contactCreateSchema.partial();

const bulkActionSchema = z.object({
  contactIds: z.array(z.string()).min(1),
  action: z.enum(['tag', 'untag', 'delete', 'export', 'optIn', 'optOut', 'addToBroadcast']),
  value: z.string().optional(),
});

export async function registerContactRoutes(app: FastifyInstance) {
  app.get('/contacts', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const query = contactQuerySchema.parse(request.query);

    const where: any = { workspaceId: user.workspaceId };

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { phoneNumber: { contains: query.search } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.tags?.length) {
      where.tags = { hasEvery: query.tags };
    }

    if (query.lifecycleStage) {
      where.lifecycleStage = query.lifecycleStage;
    }

    if (query.isOptedIn !== undefined) {
      where.isOptedIn = query.isOptedIn;
    }

    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          _count: { select: { conversations: true } },
        },
      }),
      prisma.contact.count({ where }),
    ]);

    return {
      data: contacts,
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  });

  app.get('/contacts/stats', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;

    const [total, byStage, optedIn, recent] = await Promise.all([
      prisma.contact.count({ where: { workspaceId: user.workspaceId } }),
      prisma.contact.groupBy({
        by: ['lifecycleStage'],
        where: { workspaceId: user.workspaceId },
        _count: true,
      }),
      prisma.contact.count({ where: { workspaceId: user.workspaceId, isOptedIn: true } }),
      prisma.contact.count({
        where: {
          workspaceId: user.workspaceId,
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
    ]);

return {
      total,
      optedIn,
      recent,
      byStage: byStage.reduce((acc: Record<string, number>, item: any) => ({ ...acc, [item.lifecycleStage]: item._count }), {}),
    };
  });

  app.get('/contacts/tags', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const tags = await prisma.tag.findMany({
      where: { workspaceId: user.workspaceId },
      orderBy: { name: 'asc' },
    });
    return tags;
  });

  app.post('/contacts/tags', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const schema = z.object({ name: z.string().min(1).max(50), color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional() });
    const body = schema.parse(request.body);

    const tag = await prisma.tag.create({
      data: { workspaceId: user.workspaceId, name: body.name, color: body.color || '#3B82F6' },
    });
    return tag;
  });

  app.delete('/contacts/tags/:id', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    await prisma.tag.deleteMany({ where: { id, workspaceId: user.workspaceId } });
    return { success: true };
  });

  app.get('/contacts/:id', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const contact = await prisma.contact.findFirst({
      where: { id, workspaceId: user.workspaceId },
      include: {
        conversations: {
          include: { messages: { take: 1, orderBy: { createdAt: 'desc' } } },
          take: 10,
        },
        notes: { take: 20, orderBy: { createdAt: 'desc' } },
        broadcastRecipients: { include: { broadcast: true }, take: 10 },
      },
    });

    if (!contact) {
      throw new AppError('NOT_FOUND', 'Contact not found', 404);
    }

    return contact;
  });

  app.post('/contacts', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const user = (request as any).user;
    const body = contactCreateSchema.parse(request.body);

    const formattedPhone = formatPhoneNumber(body.phoneNumber);

    const existing = await prisma.contact.findFirst({
      where: { workspaceId: user.workspaceId, phoneNumber: formattedPhone },
    });

    if (existing) {
      throw new AppError('CONFLICT', 'Contact with this phone number already exists', 409);
    }

    const contact = await prisma.contact.create({
      data: {
        workspaceId: user.workspaceId,
        phoneNumber: formattedPhone,
        name: body.name,
        email: body.email,
        company: body.company,
        tags: body.tags,
        customFields: body.customFields,
      },
    });

    return reply.status(201).send(contact);
  });

  app.patch('/contacts/:id', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };
    const body = contactUpdateSchema.parse(request.body);

    const contact = await prisma.contact.findFirst({
      where: { id, workspaceId: user.workspaceId },
    });

    if (!contact) {
      throw new AppError('NOT_FOUND', 'Contact not found', 404);
    }

    const data: any = { ...body };
    if (body.phoneNumber) {
      data.phoneNumber = formatPhoneNumber(body.phoneNumber);
    }

    return prisma.contact.update({ where: { id }, data });
  });

  app.delete('/contacts/:id', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    const contact = await prisma.contact.findFirst({
      where: { id, workspaceId: user.workspaceId },
    });

    if (!contact) {
      throw new AppError('NOT_FOUND', 'Contact not found', 404);
    }

    await prisma.contact.delete({ where: { id } });
    return { success: true };
  });

  app.post('/contacts/bulk', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const body = bulkActionSchema.parse(request.body);

    switch (body.action) {
      case 'tag':
        await prisma.contact.updateMany({
          where: { id: { in: body.contactIds }, workspaceId: user.workspaceId },
          data: { tags: { push: body.value! } },
        });
        break;
      case 'untag':
        await prisma.contact.updateMany({
          where: { id: { in: body.contactIds }, workspaceId: user.workspaceId },
          data: { tags: { set: [] } },
        });
        break;
      case 'delete':
        await prisma.contact.deleteMany({
          where: { id: { in: body.contactIds }, workspaceId: user.workspaceId },
        });
        break;
      case 'optIn':
        await prisma.contact.updateMany({
          where: { id: { in: body.contactIds }, workspaceId: user.workspaceId },
          data: { isOptedIn: true, optedInAt: new Date() },
        });
        break;
      case 'optOut':
        await prisma.contact.updateMany({
          where: { id: { in: body.contactIds }, workspaceId: user.workspaceId },
          data: { isOptedIn: false, optedInAt: null },
        });
        break;
    }

    return { success: true, affected: body.contactIds.length };
  });

  app.post('/contacts/import', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request) => {
    const user = (request as any).user;
    const file = await request.file();
    
    if (!file) {
      throw new AppError('VALIDATION_ERROR', 'No file uploaded', 400);
    }

    const buffer = await file.toBuffer();
    const csvContent = buffer.toString('utf-8');
    
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    const results = { created: 0, updated: 0, errors: [] as string[] };

    for (const [index, record] of records.entries()) {
      try {
        const phoneNumber = formatPhoneNumber(record.phoneNumber || record.phone || record['Phone Number'] || '');
        if (!phoneNumber || phoneNumber.length < 10) {
          results.errors.push(`Row ${index + 1}: Invalid phone number`);
          continue;
        }

        const existing = await prisma.contact.findFirst({
          where: { workspaceId: user.workspaceId, phoneNumber },
        });

        if (existing) {
          await prisma.contact.update({
            where: { id: existing.id },
            data: {
              name: record.name || record.Name,
              email: record.email || record.Email,
              company: record.company || record.Company,
              tags: record.tags ? record.tags.split(',').map((t: string) => t.trim()) : [],
              lifecycleStage: record.lifecycleStage || record['Lifecycle Stage'] || 'NEW',
            },
          });
          results.updated++;
        } else {
          await prisma.contact.create({
            data: {
              workspaceId: user.workspaceId,
              phoneNumber,
              name: record.name || record.Name,
              email: record.email || record.Email,
              company: record.company || record.Company,
              tags: record.tags ? record.tags.split(',').map((t: string) => t.trim()) : [],
              lifecycleStage: record.lifecycleStage || record['Lifecycle Stage'] || 'NEW',
            },
          });
          results.created++;
        }
      } catch (error) {
        results.errors.push(`Row ${index + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    return results;
  });

  app.get('/contacts/export', {
    preHandler: [app.authenticate, app.authorize('OWNER', 'ADMIN', 'SUPERVISOR')],
  }, async (request, reply) => {
    const user = (request as any).user;
    const query = contactQuerySchema.parse(request.query);

    const where: any = { workspaceId: user.workspaceId };
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { phoneNumber: { contains: query.search } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.tags?.length) where.tags = { hasEvery: query.tags };
    if (query.lifecycleStage) where.lifecycleStage = query.lifecycleStage;
    if (query.isOptedIn !== undefined) where.isOptedIn = query.isOptedIn;

    const contacts = await prisma.contact.findMany({
      where,
      orderBy: { [query.sortBy]: query.sortOrder },
    });

    const csvHeader = 'Phone Number,Name,Email,Company,Tags,Lifecycle Stage,Opted In,Created At\n';
const csvRows = contacts.map((c: any) => 
      `${c.phoneNumber},"${c.name || ''}","${c.email || ''}","${c.company || ''}","${c.tags.join(';')}","${c.lifecycleStage}",${c.isOptedIn},${c.createdAt.toISOString()}`
    ).join('\n');

    reply.header('Content-Type', 'text/csv');
    reply.header('Content-Disposition', `attachment; filename="contacts-${Date.now()}.csv"`);
    return csvHeader + csvRows;
  });
}



