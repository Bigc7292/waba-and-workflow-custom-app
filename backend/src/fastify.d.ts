// Fastify type declarations for custom decorators
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { Socket } from 'socket.io';
import { TokenPayload } from '../auth/jwt';

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    authorize: (...roles: string[]) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    validateBody: <T>(schema: any) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    validateQuery: <T>(schema: any) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    validateParams: <T>(schema: any) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    io: Server;
    bcrypt: {
      hash: (password: string) => Promise<string>;
      compare: (password: string, hash: string) => Promise<boolean>;
    };
  }

  interface FastifyRequest {
    user: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      role: string;
      workspaceId: string;
      workspace: {
        id: string;
        name: string;
        slug: string;
      };
    };
  }
}

declare module 'socket.io' {
  interface Socket {
    data: {
      user: TokenPayload;
    };
  }
}

// Re-export Server type
import { Server } from 'socket.io';
export { Server };