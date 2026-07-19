# Implementation Plan: Respond.io Alternative (OpenWA + n8n)

## Overview
Self-hosted WhatsApp marketing/automation platform combining OpenWA (WhatsApp connectivity) + n8n (workflow/AI orchestration) + custom React dashboard.

---

## Phase 1: Infrastructure & Backend Core (Week 1-2)

### 1.1 Docker Compose Stack ✅ DONE
- [x] `docker-compose.yml` with all services
- [x] `.env.example` with all required variables
- [x] Health checks for all services
- [x] Resource limits for OpenWA (2GB) and n8n (2GB)

### 1.2 Database Schema (Prisma)
```prisma
// Core models needed:
- Workspace (multi-tenant)
- User (auth, roles: admin/agent/supervisor)
- Session (OpenWA WhatsApp sessions)
- Contact (phone, name, avatar, tags, lifecycle_stage)
- Conversation (contact_id, session_id, assigned_to, status)
- Message (conversation_id, direction, type, content, status, metadata)
- Workflow (n8n workflow JSON, triggers, status)
- Broadcast (name, segment, template, status, scheduled_at)
- BroadcastRecipient (broadcast_id, contact_id, status, sent_at)
- Tag (workspace_id, name, color)
- Note (conversation_id, user_id, content)
- WebhookEvent (for debugging/replay)
- AuditLog (workspace_id, user_id, action, metadata)
```

### 1.3 Backend API (Node.js/TypeScript/Fastify)
Structure:
```
backend/src/
├── config/           # env, constants
├── database/         # Prisma client, migrations
├── modules/
│   ├── auth/         # JWT, refresh tokens, RBAC
│   ├── sessions/     # OpenWA session CRUD, QR, pairing
│   ├── contacts/     # CRUD, import/export, dedupe, tags
│   ├── conversations/# CRUD, assignment, notes, search
│   ├── messages/     # send, receive, media, webhooks
│   ├── workflows/    # n8n API wrapper, trigger management
│   ├── broadcasts/   # segment, schedule, send, analytics
│   ├── analytics/    # aggregations, exports
│   └── admin/        # workspace, users, settings
├── websocket/        # Socket.io for real-time updates
├── openwa/           # OpenWA API client with retry
├── n8n/              # n8n REST API client
└── common/           # errors, validation, middleware
```

### 1.4 OpenWA Integration
- Multi-session support (configurable via env)
- Webhook endpoint: `POST /webhook/openwa` → forwards to n8n + broadcasts to WS
- Session persistence (SQLite → Postgres via custom store)
- Media handling (download/upload via OpenWA API)
- Rate limiting & ban prevention (delay between sends, opt-in tracking)

---

## Phase 2: n8n Custom Nodes & Workflows (Week 2-3)

### 2.1 Custom n8n Nodes ✅ DONE (6 nodes created)
| Node | Operations |
|------|------------|
| **OpenWA Trigger** | 12 event types, filters, signature verification |
| **OpenWA Send Message** | 12 message types, media, quotes, mentions, retry |
| **OpenWA Session** | Create (QR/pairing), status, QR (4 formats), logout, health |
| **OpenWA Contact** | Get/all, check exists, profile pic, about, block/unblock |
| **OpenWA Chat** | Get/all (paginated), archive, pin, read/unread, delete, clear |
| **OpenWA Media** | Download, info, upload, convert (9 formats) |

### 2.2 Pre-built Workflow Templates (JSON)
1. **Welcome Flow** - Trigger: `message.received` (first message) → AI classify → Reply template → Tag contact
2. **Lead Qualification** - Trigger: `message.received` → LLM extract info → Score → Route to agent/slack
3. **Handoff Flow** - Trigger: keyword "agent" → Assign to agent → Notify via WS → Create ticket
4. **Broadcast Follow-up** - Schedule → Send → Wait for read → Follow-up sequence
5. **FAQ Bot** - Trigger: message → Vector search KB → Reply or escalate
6. **Opt-in Manager** - Track opt-ins, auto-reply compliance messages

### 2.3 n8n Configuration
- Queue mode with Redis (bullmq)
- Custom nodes loaded from `/home/node/.n8n/custom`
- Workflows auto-imported from `/home/node/.n8n/workflows`
- API key authentication for backend → n8n communication

---

## Phase 3: Frontend Dashboard (Week 3-5)

### 3.1 Tech Stack ✅ SETUP COMPLETE
- Next.js 14 (App Router, Server Components)
- TypeScript, Tailwind CSS, Radix UI primitives
- TanStack Query (server state), Zustand (client state)
- Socket.io client (real-time)
- React Hook Form + Zod (forms)
- Recharts (analytics), Sonner (toasts)

### 3.2 Core Layout ✅ PARTIAL
- [x] Responsive sidebar (collapsible, mobile drawer)
- [x] Header (search, notifications, user menu, theme toggle)
- [x] Dashboard layout wrapper
- [ ] Keyboard shortcuts (⌘K command palette)
- [ ] Breadcrumbs

### 3.3 Inbox Module (Priority: HIGH)
| Component | Status | Details |
|-----------|--------|---------|
| ConversationList | 🟡 Partial | Virtualized, search, filter (unread/assigned/tags), real-time updates |
| ConversationView | 🟡 Partial | Message bubbles (in/out), media preview, reply toolbar, status indicators |
| MessageComposer | 🟡 Partial | Text, emoji picker, attachment (drag-drop), mentions, templates |
| ContactSidebar | ⏳ | Contact info, tags, lifecycle stage, notes, activity timeline |
| Assignment/Transfer | ⏳ | Assign to agent, transfer, unassign |
| Internal Notes | ⏳ | Private notes visible only to agents |
| AI Assist Panel | ⏳ | LLM suggestions, quick replies, summarization |

### 3.4 Contacts Module
- Table view with virtualization (10k+ rows)
- Advanced filters (tags, stage, custom fields, last activity)
- Bulk actions (tag, export, delete, add to broadcast)
- Import/Export (CSV, Excel, vCard)
- Contact detail drawer (merge duplicates, timeline, custom fields)
- Segment builder (visual query builder)

### 3.5 Workflows Module
- Workflow list (from n8n) with status, last run, trigger type
- Visual workflow editor (embed n8n editor via iframe or custom)
- Trigger configuration UI (OpenWA events, schedules, webhooks)
- Execution history with debug panel
- Template gallery (pre-built workflows)

### 3.6 Broadcasts Module
- Campaign builder (name, segment, template, schedule)
- Template manager (WhatsApp template sync via n8n)
- Preview & test send
- Analytics: sent/delivered/read/failed rates, charts
- Compliance: opt-in check, rate limit preview, unsubscribe handling

### 3.7 Analytics Module
- Overview dashboard (conversations, messages, response time, resolution)
- Agent performance (response time, volume, CSAT)
- Broadcast performance (funnel: sent → delivered → read → replied)
- Contact growth (new, active, churned)
- Custom date ranges, export CSV/PDF
- Real-time metrics via WebSocket

### 3.8 Settings & Admin
- Workspace settings (name, timezone, branding)
- User management (invite, roles, deactivate)
- OpenWA session management (QR display, pairing code, status)
- n8n workflow sync status
- Webhook configuration
- Audit logs
- Backup/restore

---

## Phase 4: Real-time & Advanced Features (Week 5-6)

### 4.1 WebSocket Server (Backend)
- Socket.io with Redis adapter (multi-instance)
- Rooms: `workspace:{id}`, `conversation:{id}`, `user:{id}`
- Events: `message:new`, `message:update`, `conversation:update`, `contact:update`, `session:status`, `typing:start/stop`
- Authentication via JWT in handshake
- Presence indicators (online/offline/away)

### 4.2 AI Agent Integration
- n8n LangChain nodes for RAG (knowledge base)
- Vector store: pgvector (Postgres) or Pinecone
- Document ingestion UI (PDF, TXT, URLs)
- Agent memory (conversation context)
- Tool calling (OpenWA nodes as tools)
- Human-in-the-loop (escalation to agent)

### 4.3 Multi-workspace & RBAC
- Workspace isolation (data, sessions, workflows)
- Roles: Owner, Admin, Supervisor, Agent, Viewer
- Permissions matrix per resource/action
- Audit logging for compliance

### 4.4 Compliance & Safety
- Opt-in tracking (double opt-in flow)
- Rate limiting (per session, per contact, global)
- Message templates (WhatsApp approved)
- Ban detection (webhook monitoring)
- Data retention policies
- Export/Delete (GDPR)

---

## Phase 5: Polish & Production Ready (Week 6-7)

### 5.1 Testing
- Unit tests (Vitest) - services, utilities
- Integration tests - API endpoints, database
- E2E tests (Playwright) - critical flows
- Load testing (k6) - 1000 concurrent conversations

### 5.2 Observability
- Structured logging (Pino)
- Metrics (Prometheus + Grafana dashboards)
- Distributed tracing (OpenTelemetry)
- Error tracking (Sentry)
- Health checks for all services

### 5.3 Documentation
- API docs (OpenAPI/Swagger)
- Deployment guide (Docker, Kubernetes, bare metal)
- User guide (inbox, broadcasts, workflows)
- Developer guide (custom nodes, webhooks)
- Architecture decision records (ADRs)

### 5.4 CI/CD
- GitHub Actions: lint, typecheck, test, build, docker push
- Staging deployment on PR
- Production deployment on tag
- Database migration strategy

---

## File Structure (Final)

```
custom_respond.io/
├── docker-compose.yml
├── .env.example
├── README.md
├── plans/
│   └── implementation-plan.md          # THIS FILE
├── n8n-custom-nodes/                   # ✅ DONE
│   ├── package.json
│   ├── tsconfig.json
│   ├── credentials/OpenWAApi.credentials.ts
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
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   └── schema.prisma
│   └── src/
│       ├── main.ts
│       ├── config/
│       ├── database/
│       ├── modules/
│       ├── websocket/
│       ├── openwa/
│       ├── n8n/
│       └── common/
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.js
│   ├── tailwind.config.ts
│   ├── postcss.config.js
│   ├── public/
│   └── src/
│       ├── app/
│       │   ├── (dashboard)/
│       │   │   ├── layout.tsx
│       │   │   ├── inbox/page.tsx
│       │   │   ├── contacts/page.tsx
│       │   │   ├── workflows/page.tsx
│       │   │   ├── broadcasts/page.tsx
│       │   │   ├── analytics/page.tsx
│       │   │   ├── settings/page.tsx
│       │   │   └── admin/page.tsx
│       │   ├── layout.tsx
│       │   ├── page.tsx
│       │   ├── globals.css
│       │   └── providers.tsx
│       ├── components/
│       │   ├── ui/              # Radix-based primitives
│       │   ├── layout/          # Sidebar, Header
│       │   ├── inbox/           # ConversationList, View, Composer
│       │   ├── contacts/
│       │   ├── workflows/
│       │   ├── broadcasts/
│       │   ├── analytics/
│       │   └── admin/
│       ├── lib/
│       │   ├── utils.ts
│       │   ├── api.ts           # Axios instance
│       │   └── socket.ts        # Socket.io client
│       ├── hooks/
│       ├── store/               # Zustand stores
│       └── types/
├── nginx/
│   └── nginx.conf
└── database/
    └── init/                    # SQL init scripts
```

---

## Key Technical Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Backend Framework** | Fastify + TypeScript | Performance, type safety, plugin ecosystem |
| **Database** | PostgreSQL + Prisma | Relational data, migrations, type-safe queries |
| **Real-time** | Socket.io + Redis adapter | Horizontal scaling, rooms, fallback |
| **Frontend** | Next.js 14 App Router | RSC, streaming, SEO, performance |
| **UI Library** | Radix UI + Tailwind | Accessible, unstyled, customizable |
| **State (Server)** | TanStack Query | Caching, deduping, background sync |
| **State (Client)** | Zustand | Simple, no boilerplate |
| **Workflow Engine** | n8n (embedded) | Visual, extensible, 400+ integrations |
| **WhatsApp** | OpenWA (unofficial) | Self-hosted, no BSP fees, multi-session |
| **AI** | n8n LangChain nodes | Unified with workflows, local LLMs supported |

---

## Risk Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| **WhatsApp Ban** | Critical | Rate limits, opt-in enforcement, human-like delays, official API fallback plan |
| **OpenWA Breakage** | High | Version pinning, automated health checks, session backup/restore |
| **n8n Version Drift** | Medium | Pin n8n version, test custom nodes on upgrade, contribute upstream |
| **Scale (Messages)** | Medium | Queue mode, Redis streams, horizontal OpenWA workers |
| **Data Loss** | Critical | Daily PG dumps, Redis AOF, session persistence to PG |
| **Multi-tenant Leakage** | Critical | Row-level security (RLS), workspace_id on all queries |

---

## Validation Checklist (Definition of Done)

### MVP (Phase 1-3)
- [ ] `docker compose up -d` starts all services healthy
- [ ] Admin can create workspace, invite users
- [ ] User scans QR → WhatsApp connected
- [ ] Incoming message appears in inbox < 2s
- [ ] Agent replies → delivered to WhatsApp
- [ ] Broadcast to 100 contacts completes
- [ ] n8n workflow triggers on message received
- [ ] Analytics dashboard shows real data

### Production Ready (Phase 4-5)
- [ ] Multi-workspace isolation verified
- [ ] RBAC enforced on all endpoints
- [ ] Load test: 1000 concurrent conversations, <500ms p95
- [ ] Zero-downtime deployment works
- [ ] Backup/restore tested
- [ ] Documentation complete
- [ ] Security audit (OWASP top 10)

---

## Open Questions for Clarification

1. **Multi-tenancy model**: Single database with `workspace_id` (RLS) or separate schemas/databases per workspace?
2. **Official API fallback**: Build hybrid mode now or Phase 6? (Requires Meta Business verification)
3. **Voice messages**: OpenWA supports audio but WhatsApp Web has limitations. Priority?
4. **Mobile app**: PWA with push notifications or native React Native later?
5. **Payment/Subscription**: Built-in billing (Stripe) or external?
6. **White-labeling**: Custom domain, branding per workspace?
7. **Data residency**: EU/US region selection for multi-region deployments?

---

## Next Steps

1. **Finalize open questions** with stakeholders
2. **Set up CI/CD** for n8n custom nodes (auto-publish to npm)
3. **Implement Prisma schema** + run first migration
4. **Build backend auth + sessions module** (core dependency)
5. **Complete Inbox real-time** (WebSocket + OpenWA webhook)
6. **Build Contact management** (CRUD + import/export)
7. **Iterate on UI/UX** with user feedback
