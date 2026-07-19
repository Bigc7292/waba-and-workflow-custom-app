import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { AppError } from '../../common/errors';
import { verifyToken, generateTokens, verifyRefreshToken } from '../../auth/jwt';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2).max(100),
  workspaceName: z.string().min(2).max(100),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

const refreshSchema = z.object({
  refreshToken: z.string(),
});

export async function registerAuthRoutes(app: FastifyInstance) {
  app.post('/auth/register', async (request, reply) => {
    const body = registerSchema.parse(request.body);

    const existingUser = await prisma.user.findUnique({
      where: { email: body.email },
    });

    if (existingUser) {
      throw new AppError('CONFLICT', 'Email already registered', 409);
    }

    const hashedPassword = await app.bcrypt.hash(body.password);

    const workspace = await prisma.workspace.create({
      data: {
        name: body.workspaceName,
        slug: body.workspaceName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
      },
    });

    const user = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash: hashedPassword,
        firstName: body.name,
        workspaceId: workspace.id,
      },
    });

    await prisma.workspaceUser.create({
      data: {
        workspaceId: workspace.id,
        userId: user.id,
        role: 'OWNER',
      },
    });

    const { accessToken, refreshToken } = await generateTokens(user, workspace.id);

    return reply.status(201).send({
      user: { id: user.id, email: user.email, firstName: user.firstName, role: 'OWNER' },
      workspace: { id: workspace.id, name: workspace.name, slug: workspace.slug },
      accessToken,
      refreshToken,
    });
  });

  app.post('/auth/login', async (request, reply) => {
    const body = loginSchema.parse(request.body);

    const user = await prisma.user.findUnique({
      where: { email: body.email },
      include: { workspaces: { include: { workspace: true } } },
    });

    if (!user || !(await app.bcrypt.compare(body.password, user.passwordHash))) {
      throw new AppError('AUTHENTICATION_ERROR', 'Invalid credentials', 401);
    }

    if (!user.isActive) {
      throw new AppError('AUTHENTICATION_ERROR', 'Account is deactivated', 401);
    }

    const workspaceUser = user.workspaces[0];
    if (!workspaceUser) {
      throw new AppError('AUTHENTICATION_ERROR', 'No workspace assigned', 401);
    }

    const { accessToken, refreshToken } = await generateTokens(user, workspaceUser.workspaceId);

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return {
      user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: workspaceUser.role },
      workspace: { id: workspaceUser.workspace.id, name: workspaceUser.workspace.name, slug: workspaceUser.workspace.slug },
      accessToken,
      refreshToken,
    };
  });

  app.post('/auth/refresh', async (request, reply) => {
    const body = refreshSchema.parse(request.body);

    try {
      const payload = await verifyRefreshToken(body.refreshToken);
      
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: { workspaces: { include: { workspace: true } } },
      });

      if (!user || !user.isActive) {
        throw new AppError('AUTHENTICATION_ERROR', 'User not found or inactive', 401);
      }

const workspaceUser = user.workspaces.find((w: any) => w.workspaceId === payload.workspaceId);
      if (!workspaceUser) {
        throw new AppError('AUTHENTICATION_ERROR', 'Workspace access denied', 401);
      }

      const { accessToken, refreshToken } = await generateTokens(user, workspaceUser.workspaceId);

      return { accessToken, refreshToken };
    } catch (error) {
      throw new AppError('AUTHENTICATION_ERROR', 'Invalid or expired refresh token', 401);
    }
  });

  app.post('/auth/logout', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    return { success: true };
  });

  app.get('/auth/me', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const user = (request as any).user;
    return {
      user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role },
      workspace: { id: user.workspace.id, name: user.workspace.name, slug: user.workspace.slug },
    };
  });
}

export async function authMiddleware(app: FastifyInstance) {
  app.decorate('authenticate', async (request: any, reply: any) => {
    try {
      const authHeader = request.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        throw new AppError('AUTHENTICATION_ERROR', 'Missing authorization header', 401);
      }

      const token = authHeader.substring(7);
      const payload = await verifyToken(token);
      
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: { 
          workspaces: { 
            where: { workspaceId: payload.workspaceId },
            include: { workspace: true } 
          } 
        },
      });

      if (!user || !user.isActive) {
        throw new AppError('AUTHENTICATION_ERROR', 'User not found or inactive', 401);
      }

      const workspaceUser = user.workspaces[0];
      if (!workspaceUser) {
        throw new AppError('AUTHENTICATION_ERROR', 'Workspace access denied', 401);
      }

      request.user = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: workspaceUser.role,
        workspaceId: workspaceUser.workspaceId,
        workspace: workspaceUser.workspace,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('AUTHENTICATION_ERROR', 'Invalid token', 401);
    }
  });

  app.decorate('authorize', (...roles: string[]) => {
    return async (request: any, reply: any) => {
      if (!request.user) {
        throw new AppError('AUTHENTICATION_ERROR', 'Not authenticated', 401);
      }
      if (!roles.includes(request.user.role)) {
        throw new AppError('AUTHORIZATION_ERROR', 'Insufficient permissions', 403);
      }
    };
  });
}



