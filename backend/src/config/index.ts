import 'dotenv/config';

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  NODE_ENV: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  host: process.env.HOST || '0.0.0.0',

  database: {
    url: process.env.DATABASE_URL || 'postgresql://respond:respond_secure_password@localhost:5432/respond_io',
  },

  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-min-32-chars-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshSecret: process.env.REFRESH_TOKEN_SECRET || 'your-refresh-secret-change-in-production',
    refreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '30d',
  },

  openwa: {
    url: process.env.OPENWA_URL || 'http://localhost:3000',
    webhookSecret: process.env.OPENWA_WEBHOOK_SECRET || 'webhook-secret-change-in-production',
  },

  n8n: {
    url: process.env.N8N_URL || 'http://localhost:5678',
    apiKey: process.env.N8N_API_KEY || 'your-n8n-api-key-change-in-production',
  },

  frontend: {
    url: process.env.FRONTEND_URL || 'http://localhost:3001',
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3001',
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },

  websocket: {
    pingInterval: 25000,
    pingTimeout: 60000,
  },
} as const;

export type Config = typeof config;

export function getEnv(): Config {
  return config;
}