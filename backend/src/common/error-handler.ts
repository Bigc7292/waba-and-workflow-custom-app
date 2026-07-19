import fp from 'fastify-plugin';
import { FastifyInstance, FastifyError, FastifyRequest, FastifyReply } from 'fastify';
import { handleError, isAppError, AppError } from './errors';
import { getEnv } from '../config';

export default fp(async function errorHandler(app: FastifyInstance) {
  app.setErrorHandler(async (error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
    const env = getEnv();
    const appError = handleError(error);

    request.log.error({ err: error }, 'Request error');

    if (isAppError(appError)) {
      return reply.status(appError.statusCode).send({
        success: false,
        error: {
          code: appError.code,
          message: appError.message,
          details: env.nodeEnv === 'development' ? (appError as any).details : undefined,
        },
      });
    }

    return reply.status(500).send({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: env.nodeEnv === 'development' ? error.message : 'Internal server error',
      },
    });
  });

  app.setNotFoundHandler(async (request, reply) => {
    return reply.status(404).send({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: `Route ${request.method} ${request.url} not found`,
      },
    });
  });
});