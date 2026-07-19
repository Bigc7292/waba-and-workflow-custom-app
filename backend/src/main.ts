import Fastify, { FastifyInstance } from 'fastify';
import { config } from './config';
import { connectDatabase, disconnectDatabase, prisma } from './database';
import { registerAuthRoutes, authMiddleware } from './modules/auth/routes';
import { registerOpenWARoutes } from '@openwa/routes';
import { registerContactRoutes } from '@modules/contacts/routes';
import { registerConversationRoutes } from '@modules/conversations/routes';
import { registerMessageRoutes } from '@modules/messages/routes';
import { registerWorkflowRoutes } from '@modules/workflows/routes';
import { registerBroadcastRoutes } from '@modules/broadcasts/routes';
import { registerAnalyticsRoutes } from '@modules/analytics/routes';
import { registerAdminRoutes } from '@modules/admin/routes';
import errorHandler from './common/error-handler';
import validationPlugin from './common/validation-plugin';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import staticFiles from '@fastify/static';
import { join } from 'path';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { verifyToken } from './auth/jwt';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: config.logging.level,
      transport: config.nodeEnv === 'development' ? { target: 'pino-pretty' } : undefined,
    },
    trustProxy: true,
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  await app.register(cors, {
    origin: config.frontend.corsOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(rateLimit, {
    max: config.rateLimit.maxRequests,
    timeWindow: config.rateLimit.windowMs,
    errorResponseBuilder: (req, context) => ({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: `Rate limit exceeded. Try again in ${Math.ceil(context.ttl / 1000)} seconds.`,
      },
    }),
  });

  await app.register(jwt, {
    secret: config.jwt.secret,
    sign: { expiresIn: config.jwt.expiresIn },
  });

  await app.register(multipart, {
    limits: { fileSize: 50 * 1024 * 1024 },
  });

  const publicPath = join(__dirname, '../../public');
  await app.register(staticFiles, {
    root: publicPath,
    prefix: '/public/',
  });

  await app.register(validationPlugin);
  await app.register(errorHandler);
  await app.register(authMiddleware);

  await app.register(registerAuthRoutes, { prefix: '/api/v1' });
  await app.register(registerOpenWARoutes, { prefix: '/api/v1' });
  await app.register(registerContactRoutes, { prefix: '/api/v1' });
  await app.register(registerConversationRoutes, { prefix: '/api/v1' });
  await app.register(registerMessageRoutes, { prefix: '/api/v1' });
  await app.register(registerWorkflowRoutes, { prefix: '/api/v1' });
  await app.register(registerBroadcastRoutes, { prefix: '/api/v1' });
  await app.register(registerAnalyticsRoutes, { prefix: '/api/v1' });
  await app.register(registerAdminRoutes, { prefix: '/api/v1' });

  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));
  app.get('/api/v1/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  return app;
}

export async function startServer() {
  const app = await buildApp();

  await connectDatabase();

  const httpServer = createServer(app.server);
  
  const io = new SocketIOServer(httpServer, {
    cors: { origin: config.frontend.corsOrigin, credentials: true },
    pingInterval: 25000,
    pingTimeout: 60000,
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      if (!token) return next(new Error('Authentication required'));

      const payload = await verifyToken(token as string);
      socket.data.user = payload;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    const workspaceRoom = `workspace:${user.workspaceId}`;
    const userRoom = `user:${user.userId}`;

    socket.join(workspaceRoom);
    socket.join(userRoom);

    socket.on('join:conversation', (conversationId: string) => {
      socket.join(`conversation:${conversationId}`);
    });

    socket.on('leave:conversation', (conversationId: string) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on('typing:start', (data: { conversationId: string }) => {
      socket.to(`conversation:${data.conversationId}`).emit('typing:start', {
        userId: user.userId,
        conversationId: data.conversationId,
      });
    });

    socket.on('typing:stop', (data: { conversationId: string }) => {
      socket.to(`conversation:${data.conversationId}`).emit('typing:stop', {
        userId: user.userId,
        conversationId: data.conversationId,
      });
    });

    socket.on('disconnect', () => {
      // Cleanup handled by socket.io
    });
  });

  app.decorate('io', io);

  const signals = ['SIGTERM', 'SIGINT'];
  for (const signal of signals) {
    process.on(signal, async () => {
      app.log.info(`Received ${signal}, shutting down...`);
      await app.close();
      await disconnectDatabase();
      process.exit(0);
    });
  }

  try {
    await httpServer.listen({ port: config.port, host: config.host });
    app.log.info(`Server listening on ${config.host}:${config.port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer().catch(console.error);
}