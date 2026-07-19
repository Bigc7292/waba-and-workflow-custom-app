import fp from 'fastify-plugin';
import { FastifyInstance } from 'fastify';
import { validateBody, validateQuery, validateParams } from './validation';

export default fp(async function validationPlugin(app: FastifyInstance) {
  app.decorate('validateBody', validateBody);
  app.decorate('validateQuery', validateQuery);
  app.decorate('validateParams', validateParams);
});