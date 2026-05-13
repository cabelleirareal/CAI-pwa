# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Cabelleira.IA** is an AI-powered assistant platform for hairdressers that provides hair diagnosis, client management, chat support, and subscription billing. It's a full-stack React + Supabase application with a multiagent backend system for asynchronous AI processing.

**Tech Stack:**
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router v7, React Hook Form, React Query
- **Backend:** Node.js + Supabase Edge Functions, multiagent system (TypeScript)
- **Database:** PostgreSQL (Supabase)
- **AI APIs:** Google Gemini 2.5 Flash (primary), OpenAI GPT-4o mini (fallback)
- **Payments:** AbacatePay/PicPay integration for subscription management
- **Infrastructure:** Docker for containerization

## Common Commands

### Frontend Development
```bash
# Install dependencies (Node.js 20+)
npm install

# Development server (Vite, hot reload)
npm run dev

# Type checking
npm run lint

# Production build
npm run build

# Preview production build locally
npm run preview

# Production server (serves dist folder on port 3000)
npm start
```

### Backend Agents Development (in `agents/` directory)
```bash
# Start all agents
npm run dev

# Start individual agents
npm run diagnosis-agent    # Main AI diagnosis processing
npm run cache-agent         # Cache optimization
npm run notifier-agent      # WebSocket notifications
npm run scheduler-agent     # Retry logic & cleanup

# Scale diagnosis agent (4 concurrent workers)
DIAGNOSIS_AGENT_COUNT=4 npm run dev
```

### Docker
```bash
# Build frontend image
docker build -t cai:latest .

# Build agents image
cd agents && docker build -t cai-agents:latest .

# Run frontend container
docker run -p 3000:3000 cai:latest

# Run with environment variables
docker run -p 3000:3000 \
  -e VITE_SUPABASE_URL=<url> \
  -e VITE_SUPABASE_ANON_KEY=<key> \
  -e VITE_GEMINI_API_KEY=<key> \
  cai:latest
```

## High-Level Architecture

### Frontend (React SPA)
- **Entry:** `index.tsx` → `App.tsx` (React Router setup)
- **Pages** (`src/pages/`): 16 lazy-loaded pages (Dashboard, Profile, Plans, Clients, etc.)
- **Components** (`src/components/`, `components/`): Reusable UI components (forms, layouts)
- **State Management:**
  - Auth: `src/context/AuthContext.tsx` (Supabase auth)
  - React Query: Centralized in `index.tsx` (5min staleTime, 2 retries)
  - React Hook Form: For forms with Zod validation
- **Services** (`src/services/`):
  - `googleAIService.ts` - Chat, diagnosis, image generation with Gemini
  - `geminiService.ts` - Legacy Gemini integration
  - `openaiImageService.ts` - Fallback image generation
  - `diagnosisQueueService.ts` - Job polling
  - `abacatepayService.ts` - Billing API
- **Styling:** Tailwind CSS v4.2 + custom CSS in `index.css`

### Backend Multiagent System
Located in `agents/` directory. Four specialized agents process diagnosis jobs asynchronously:

1. **Diagnosis Agent** (`agents/src/agents/diagnosis-agent.ts`)
   - Primary: Gemini 2.5 Flash AI analysis
   - Fallback: OpenAI GPT-4o mini
   - Retry: 3 attempts with exponential backoff
   - Scales horizontally (multiple concurrent workers via `DIAGNOSIS_AGENT_COUNT`)

2. **Cache Agent** (`agents/src/agents/cache-agent.ts`)
   - Detects similar photos (>95% match)
   - Reuses cached AI results
   - Cleans up expired cache (90 days)

3. **Notifier Agent** (`agents/src/agents/notifier-agent.ts`)
   - Broadcasts job completion via WebSocket
   - Updates `chat_sessions` table
   - Alerts on failures

4. **Scheduler Agent** (`agents/src/agents/scheduler-agent.ts`)
   - Requeues stale jobs (>30s processing)
   - Exponential backoff retry strategy
   - Detects failure rate anomalies
   - Cleans up permanently failed jobs

**Job Flow:**
```
User upload → Edge Function → diagnosis_jobs (enqueued)
                                 ↓
                          [4 Agents Process]
                                 ↓
                    diagnosis_jobs (completed/failed)
                    job_cache (cached results)
                    job_attempts (logged)
                                 ↓
                          Frontend polling/WebSocket
```

### Database (Supabase PostgreSQL)
**Key Tables:**
- `diagnosis_jobs` - Job queue with status (enqueued, processing, completed, failed)
- `job_cache` - Cached AI results by image hash
- `job_attempts` - Attempt history with AI provider, duration, error logs
- `chat_sessions` - Chat history with diagnosis results
- `user_plans` - Subscription plans (Pro, Enterprise)
- Other: `auth.users` (managed by Supabase), etc.

**RLS Policies** (`supabase/migrations/001_rls_policies.sql`):
- Users only access their own data
- Service Role (agents) can read all jobs

### External APIs
- **Google Gemini API** - Primary for diagnosis (chat, image analysis, text generation)
- **OpenAI API** - Fallback provider & image generation
- **AbacatePay API** - PicPay integration for subscriptions
- **Supabase Edge Functions** - Serverless compute for sensitive operations (checkout, webhooks)

### Configuration & Secrets

**Frontend (.env file):**
```
VITE_SUPABASE_URL=<project_url>
VITE_SUPABASE_ANON_KEY=<anon_key>
VITE_GEMINI_API_KEY=<api_key>          # Public - has HTTP referrer restrictions
VITE_GOOGLE_API_KEY=<api_key>          # Alternative name for Google API
VITE_OPENAI_API_KEY=<api_key>          # Fallback provider
VITE_ABACATEPAY_API_KEY=<api_key>      # AbacatePay/PicPay key
VITE_ABACATEPAY_PLAN_PRO_ID=<plan_id>
VITE_ABACATEPAY_PLAN_ENT_ID=<plan_id>
```

**Backend (agents/.env or Edge Function secrets):**
```
SUPABASE_URL=<project_url>
SUPABASE_SERVICE_ROLE_KEY=<service_role_key>  # Full DB access for agents
VITE_GEMINI_API_KEY=<api_key>
VITE_OPENAI_API_KEY=<api_key>
```

**Supabase Edge Functions (set via `supabase secrets set`):**
```
ABACATEPAY_API_KEY=<key>
ABACATEPAY_WEBHOOK_SECRET=<secret>
ABACATEPAY_PLAN_PRO_ID=<id>
ABACATEPAY_PLAN_ENT_ID=<id>
```

## Directory Structure

```
.
├── App.tsx                           # Main React router + providers
├── index.tsx                         # Entry point (React DOM + Query Client)
├── index.html                        # HTML template
├── Dockerfile                        # Frontend build + serve
├── package.json                      # Frontend dependencies
├── tsconfig.json                     # TypeScript config
├── vite.config.ts                   # Vite configuration (if exists)
│
├── src/
│   ├── pages/                        # 16 lazy-loaded pages (Dashboard, Profile, Plans, etc.)
│   ├── components/                   # Shared React components
│   ├── hooks/                        # Custom React hooks
│   ├── services/                     # API integrations (Google, OpenAI, etc.)
│   ├── context/                      # AuthContext for Supabase auth
│   └── lib/                          # Utilities & helpers
│
├── components/                       # Root-level components (LandingPage, SplashScreen)
├── constants.tsx                     # App-wide constants
│
├── agents/                           # Backend multiagent system (separate Node.js app)
│   ├── src/
│   │   ├── index.ts                  # Agent orchestrator
│   │   ├── config.ts                 # Centralized configuration
│   │   ├── db.ts                     # Supabase client + queries
│   │   ├── logger.ts                 # Pino logging
│   │   └── agents/
│   │       ├── diagnosis-agent.ts
│   │       ├── cache-agent.ts
│   │       ├── notifier-agent.ts
│   │       └── scheduler-agent.ts
│   ├── package.json
│   ├── Dockerfile
│   └── .env.example
│
├── supabase/
│   ├── migrations/                   # SQL migrations (RLS, tables, etc.)
│   ├── functions/                    # Edge Functions (checkout, webhooks)
│   └── sql/                          # SQL helpers
│
├── scripts/                          # Utility scripts
├── shared/                           # Shared code between frontend & agents
│
└── [Documentation files]
    ├── README.md                     # Setup & connection guide
    ├── GOOGLE_API_QUICK_START.md     # Google API setup
    ├── MULTIAGENT_SETUP.md           # Backend agents guide
    ├── TESTING_GUIDE.md              # Testing procedures
    └── [Others: VALIDATION_GUIDE, TEST_PLAN, etc.]
```

## Development Notes

### Adding a New Page
1. Create component in `src/pages/YourPage.tsx`
2. Import in `App.tsx` with `React.lazy()`
3. Add route inside `<Routes>` with `AuthGuard` if protected

### Adding an API Service
1. Create `src/services/yourService.ts`
2. Export async functions
3. Call from components via hooks or directly

### Agent Development
1. New agent file: `agents/src/agents/your-agent.ts`
2. Implement `async runAgent(): Promise<void>` that runs in a loop
3. Import and add to orchestrator array in `agents/src/index.ts`
4. Add npm script in `agents/package.json` if standalone execution needed

### Database Migrations
1. Add SQL file to `supabase/migrations/` following naming (001_, 002_, etc.)
2. Execute in Supabase SQL Editor in order
3. Test locally with Supabase CLI if available

### Environment Variables
- **Frontend vars** use `VITE_` prefix (exposed to browser, restricted APIs)
- **Backend/Edge Function vars** don't use prefix (server-only)
- Never commit actual values to `.env` - use `.env.example` template
- Reference `.env.example` for required variables

## Important Constraints & Patterns

### Authentication
- Supabase Auth (email/password)
- Context-based (`AuthContext.tsx`)
- Protected routes via `AuthGuard` component

### State Management
- **Auth:** Context API (AuthContext)
- **Server State:** React Query (5min staleTime, 2 retries by default)
- **Form State:** React Hook Form + Zod validation
- **UI State:** Component local state or Context as needed

### Error Handling
- Error boundary wrapper in `App.tsx`
- Toast notifications for user feedback
- Service methods should throw on failure (let components handle)

### API Rate Limiting
- Google Gemini: ~100 requests/min per key (key-specific)
- OpenAI: Varies by plan
- AbacatePay: Document rate limits in service
- Agents: Implement exponential backoff on failures

### Lazy Loading
- All pages in App.tsx use `React.lazy()` with `Suspense` fallback (SplashScreen)
- Reduces initial bundle size

### Docker Builds
- Frontend: Multi-stage build (builder → production serve)
- Agents: Node.js with npm dependencies installed
- Build args for VITE env vars (frontend only)

## Debugging & Troubleshooting

**Frontend Issues:**
- Vite build errors: Check `package.json` scripts and `tsconfig.json`
- Auth failures: Verify Supabase URL and ANON_KEY in `.env`
- API calls failing: Check service function implementation, network tab

**Backend Agent Issues:**
- "Auth verification failed" → Invalid `SUPABASE_SERVICE_ROLE_KEY`
- "Could not verify plan" → Table `user_plans` missing or RLS blocking
- "Max attempts reached" → AI API down, rate limit, or credentials wrong
- Check logs: `docker logs cai-agents` or terminal output from `npm run dev`

**Database Issues:**
- Query errors in agents: Check RLS policies allow service role access
- Verify migrations ran in order in Supabase dashboard
- Use Supabase SQL Editor to test queries directly

## Testing

Comprehensive guides available:
- `TESTING_GUIDE.md` - Full testing procedures
- `TEST_QUICKSTART.md` - Quick reference
- `TEST_PLAN.md` - Test scenarios
- `VALIDATION_GUIDE.md` - Validation checklist

## Deploy Checklist

Before deploying to production:
- [ ] All env vars configured (frontend & agents)
- [ ] Supabase migrations applied
- [ ] Edge Functions deployed
- [ ] Agents running (check logs)
- [ ] Test complete user flows
- [ ] Rate limiting & API quotas verified
- [ ] Error handling & logging in place
- [ ] Backups & monitoring enabled
