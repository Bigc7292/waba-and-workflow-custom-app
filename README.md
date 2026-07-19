# Respond.io Alternative - WhatsApp Marketing & Automation Platform

A self-hosted, open-source alternative to respond.io for WhatsApp-focused marketing and automation. Built with OpenWA for WhatsApp connectivity, n8n for workflow orchestration, and a modern React/Next.js dashboard.

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (for local development)
- PostgreSQL 16+ (handled by Docker)
- Redis 7+ (handled by Docker)

### One-Command Deployment

```bash
# Clone the repository
git clone https://github.com/your-org/respond-alternative.git
cd respond-alternative

# Copy environment template
cp .env.example .env

# Edit .env with your secrets (IMPORTANT!)
# Generate JWT secrets: openssl rand -base64 32

# Start all services
docker compose up -d
```

### Access Points
- **Dashboard**: http://localhost:3001
- **n8n Workflow Editor**: http://localhost:5678
- **OpenWA API**: http://localhost:3000
- **Backend API**: http://localhost:4000
- **Redis Commander**: http://localhost:8081

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        NGINX (Port 80/443)                      │
└─────────────────────────────────────────────────────────────────┘
         │                    │                    │
    ┌────┴────┐         ┌────┴────┐         ┌────┴────┐
    │Frontend │         │ Backend │         │   n8n   │
    │  :3001  │         │  :4000  │         │  :5678  │
    └────┬────┘         └────┬────┘         └────┬────┘
         │                   │                   │
         └───────────────────┼───────────────────┘
                             │
              ┌──────────────┼──────────────┐
              ▼              ▼              ▼
         ┌────────┐    ┌──────────┐   ┌──────────┐
         │Postgres│    │  Redis   │   │ OpenWA   │
         │  :5432 │    │  :6379   │   │  :3000   │
         └────────┘    └──────────┘   └──────────┘
```

### Services

| Service | Port | Description |
|---------|------|-------------|
| Frontend | 3001 | Next.js 14 Dashboard |
| Backend | 4000 | Fastify API + Socket.io |
| n8n | 5678 | Workflow Engine |
| OpenWA | 3000 | WhatsApp Web API |
| PostgreSQL | 5432 | Primary Database |
| Redis | 6379 | Cache, Queue, Pub/Sub |
| Nginx | 80/443 | Reverse Proxy |

## 📁 Project Structure

```
custom_respond.io/
├── docker-compose.yml          # Production deployment
├── .env.example                # Environment template
├── README.md                   # This file
├── n8n-custom-nodes/           # Custom n8n nodes for OpenWA
│   ├── credentials/
│   │   └── OpenWAApi.credentials.ts
│   └── nodes/OpenWA/
│       ├── index.ts
│       ├── openwa.types.ts
│       ├── openwa.api.ts
│       ├── OpenWATrigger.node.ts
│       ├── OpenWASendMessage.node.ts
│       ├── OpenWASession.node.ts
│       ├── OpenWAContact.node.ts
│       ├── OpenWAChat.node.ts
│       └── OpenWAMedia.node.ts
├── backend/                    # Fastify API
│   ├── src/
│   │   ├── main.ts
│   │   ├── config/
│   │   ├── database/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── sessions/
│   │   │   ├── contacts/
│   │   │   ├── conversations/
│   │   │   ├── messages/
│   │   │   ├── workflows/
│   │   │   ├── broadcasts/
│   │   │   ├── analytics/
│   │   │   └── admin/
│   │   ├── websocket/
│   │   ├── openwa/
│   │   └── n8n/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── Dockerfile
│   └── package.json
├── frontend/                   # Next.js 14 Dashboard
│   ├── src/
│   │   ├── app/
│   │   │   ├── (dashboard)/
│   │   │   │   ├── inbox/
│   │   │   │   ├── contacts/
│   │   │   │   ├── workflows/
│   │   │   │   ├── broadcasts/
│   │   │   │   ├── analytics/
│   │   │   │   ├── settings/
│   │   │   │   └── admin/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── globals.css
│   │   │   └── providers.tsx
│   │   ├── components/
│   │   │   ├── ui/              # Radix UI primitives
│   │   │   ├── layout/
│   │   │   ├── inbox/
│   │   │   ├── contacts/
│   │   │   ├── workflows/
│   │   │   ├── broadcasts/
│   │   │   ├── analytics/
│   │   │   └── admin/
│   │   ├── lib/
│   │   ├── hooks/
│   │   ├── store/               # Zustand stores
│   │   └── types/
│   ├── Dockerfile
│   ├── package.json
│   └── tailwind.config.ts
├── nginx/
│   └── nginx.conf
├── database/
│   └── init/                   # SQL init scripts
└── plans/
    └── implementation-plan.md
```

## 🔧 Configuration

### Required Environment Variables

```bash
# Database
DATABASE_URL=postgresql://user:pass@postgres:5432/respond_io

# Redis
REDIS_URL=redis://redis:6379

# JWT Secrets (generate with: openssl rand -base64 32)
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
REFRESH_TOKEN_SECRET=your-refresh-secret-min-32-chars

# n8n
N8N_URL=http://n8n:5678
N8N_API_KEY=your-n8n-api-key
N8N_ENCRYPTION_KEY=your-encryption-key-32-chars

# OpenWA
OPENWA_URL=http://openwa:3000

# Frontend
FRONTEND_URL=http://localhost:3001
CORS_ORIGIN=http://localhost:3001

# Security
JWT_EXPIRES_IN=7d
REFRESH_TOKEN_EXPIRES_IN=30d
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Generate Secrets

```bash
# JWT Secret (32+ chars)
openssl rand -base64 32

# Encryption Key (32 chars)
openssl rand -hex 16
```

## 🛠️ Development

### Backend Development

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

### Frontend Development

```bash
cd frontend
npm install
npm run dev
```

### n8n Custom Nodes

```bash
cd n8n-custom-nodes
npm install
npm run build
# Output in dist/ - mount to n8n custom nodes directory
```

### Run Tests

```bash
# Backend
cd backend && npm test

# Frontend
cd frontend && npm test

# E2E
cd frontend && npm run test:e2e
```

## 📊 Features

### MVP (Phase 1-3)
- ✅ Multi-session WhatsApp management (QR + Pairing)
- ✅ Real-time team inbox with conversation threading
- ✅ Contact management with tags, lifecycle stages
- ✅ n8n workflow automation (6 pre-built templates)
- ✅ Broadcast campaigns with segmentation
- ✅ Real-time analytics dashboard
- ✅ Multi-workspace support with RBAC
- ✅ WebSocket real-time updates
- ✅ OpenWA integration with media support

### Phase 4-5 (Planned)
- 🔲 AI Agent with RAG knowledge base
- 🔲 Advanced analytics & custom reports
- 🔲 Mobile PWA with push notifications
- 🔲 Official WhatsApp Business API hybrid mode
- 🔲 Voice message transcription
- 🔲 White-label / Multi-tenant SaaS mode

## 🔐 Security Considerations

### WhatsApp Ban Prevention
- Rate limiting: 1 message/second per session
- Human-like delays: 2-5 seconds between messages
- Opt-in enforcement: Double opt-in required
- Session health monitoring
- Automatic backup/restore of sessions

### Data Protection
- JWT with short expiry + refresh tokens
- bcrypt password hashing (cost 12)
- API key rotation (90 days)
- Audit logging for all admin actions
- GDPR-compliant data export/delete
- Encrypted session storage

## 📈 Monitoring

### Health Checks
```bash
# All services
docker compose ps

# Individual service logs
docker compose logs -f backend
docker compose logs -f openwa
docker compose logs -f n8n
```

### Metrics Endpoints
- Backend: `http://localhost:4000/health`
- n8n: `http://localhost:5678/healthz`
- OpenWA: `http://localhost:3000/health`

### Prometheus Metrics (Planned)
- `/metrics` on backend port 4000
- Grafana dashboards included

## 🚀 Deployment

### Production Checklist
- [ ] Change all default secrets in `.env`
- [ ] Enable HTTPS with Let's Encrypt (certbot)
- [ ] Configure PostgreSQL backups (daily)
- [ ] Set up Redis persistence (AOF)
- [ ] Configure n8n queue mode (Redis)
- [ ] Set up log aggregation (Loki/ELK)
- [ ] Configure Sentry for error tracking
- [ ] Set up uptime monitoring
- [ ] Test disaster recovery

### Kubernetes (Planned)
Helm charts for:
- Backend deployment (HPA)
- n8n queue mode workers
- OpenWA session persistence
- PostgreSQL with Patroni
- Redis Cluster

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
2. Commit changes: `git commit -m 'Add amazing feature'`
3. Push to branch: `git push origin feature/amazing-feature`
4. Open Pull Request

### Code Style
- TypeScript strict mode
- ESLint + Prettier
- Conventional Commits
- 100% TypeScript coverage

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

## ⚠️ Disclaimer

**WhatsApp Automation Risk**: This software uses the unofficial OpenWA library which connects to WhatsApp Web. While we implement best practices to minimize ban risk, using unofficial APIs violates WhatsApp's Terms of Service. Use at your own risk. For production business use, consider migrating to the official WhatsApp Business API when available in your region.

## 🙏 Acknowledgments

- [OpenWA](https://github.com/open-wa/wa-automate-nodejs) - WhatsApp Web API wrapper
- [n8n](https://n8n.io/) - Workflow automation platform
- [Next.js](https://nextjs.org/) - React framework
- [Fastify](https://fastify.io/) - Fast web framework
- [Prisma](https://prisma.io/) - Next-gen ORM
- [Radix UI](https://www.radix-ui.com/) - Accessible UI primitives
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS
- [TanStack Query](https://tanstack.com/query) - Server state management
- [Zustand](https://zustand-demo.pmnd.rs/) - Client state management