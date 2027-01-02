# API Busca

[![CI](https://github.com/JaoVile/api-busca/actions/workflows/ci.yml/badge.svg)](https://github.com/JaoVile/api-busca/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)](./Dockerfile)

[English](#-english) · [Português](#-português)

---

## English

Multi-tenant REST API and dark-mode operations dashboard for automated daily reporting. It pulls data from a configurable external provider API, optionally adds an AI executive summary (Claude), encrypts tenant credentials with **AES-256-GCM**, persists history in **PostgreSQL/Prisma**, and delivers formatted reports via WhatsApp (**Quepasa**).

### Preview

![API Busca demo flow — Login, Dashboard, and Swagger UI](./docs/screenshots/demo.gif)

| Login & Registration | Operations Dashboard | Swagger / OpenAPI 3.0 |
| :---: | :---: | :---: |
| ![Login](./docs/screenshots/login.png) | ![Dashboard](./docs/screenshots/dashboard.png) | ![Swagger UI](./docs/screenshots/swagger.png) |

### Architecture

```mermaid
flowchart LR
    U[Dashboard / Client] -->|JWT Bearer| A[Express 5 REST API]
    A -->|/api/docs| S[Swagger / OpenAPI 3.0]
    A -->|AES-256-GCM Vault| P[(PostgreSQL + Prisma 7)]
    C[node-cron Scheduler] --> J[Report Pipeline]
    J --> P
    J -->|Two-step auth| E[External Provider API]
    J -.->|Optional summary| AI[Claude Haiku API]
    J --> W[WhatsApp via Quepasa]
```

### API Endpoints

Interactive docs available at **`/api/docs`** and raw OpenAPI 3.0.3 JSON at **`/api/openapi.json`**.

| Method | Endpoint | Auth | Description |
| :---: | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Live service health check |
| `POST` | `/api/auth/register` | Public | Register a new tenant and issue JWT |
| `POST` | `/api/auth/login` | Public | Authenticate tenant and issue JWT |
| `PUT` | `/api/credentials` | Bearer JWT | Create or partially update encrypted credentials & template |
| `GET` | `/api/credentials/status` | Bearer JWT | Return configuration flags (secrets are never exposed) |
| `DELETE` | `/api/credentials` | Bearer JWT | Remove stored credentials for the tenant |
| `GET` | `/api/reports/last-status` | Bearer JWT | Fetch the latest report execution log |
| `GET` | `/api/reports/history` | Bearer JWT | List execution history for the tenant |
| `POST` | `/api/reports/trigger` | Bearer JWT | Queue a manual report execution asynchronously |

### Quick Start (Local)

```bash
git clone https://github.com/JaoVile/api-busca.git
cd api-busca

npm ci
cp .env.example .env
# Generate a 64-hex-char ENCRYPTION_KEY:
# node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

docker compose up -d db
npx prisma migrate deploy
npm run seed          # optional local demo data (blocked in production)
npm run dev
```

Open `http://localhost:3000` (Dashboard) or `http://localhost:3000/api/docs` (Swagger UI).  
Local demo credentials created by `npm run seed`: **`demo@apibusca.local` / `demo123456`**.

### Full Stack with Docker

```bash
cp .env.example .env
docker compose --profile full up --build
```

Default `docker compose up -d db` keeps starting only PostgreSQL 16 so local Node development stays fast.

### Security & Testing

- **Encryption at rest:** external tokens and passwords are encrypted with **AES-256-GCM** (`src/utils/encryption.ts`) and never returned by status endpoints.
- **Multi-tenant isolation:** every credential and report route is scoped by the authenticated JWT `tenantId`.
- **Production safety:** `prisma/seed.ts` refuses to run when `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true`.
- **Optional AI summary:** `src/services/ai/aiSummaryService.ts` runs with strict anti-hallucination prompting and degrades gracefully if `ANTHROPIC_API_KEY` is omitted.
- **Automated tests & CI:** `npm test` runs **6 suites / 22 tests** (unit + integration, including `/api/openapi.json`, `/api/docs/`, and `/api/health`).

```bash
npx tsc --noEmit && npm run build && npm test
```

---

## Português

API REST multi-tenant com dashboard dark-mode para automação de relatórios diários. Coleta dados de uma API externa configurável, gera opcionalmente um resumo executivo via IA (**Claude**), criptografa credenciais com **AES-256-GCM**, persiste histórico em **PostgreSQL/Prisma** e envia relatórios formatados no WhatsApp (**Quepasa**).

### Arquitetura e Fluxo

- **Painel web (`public/`):** login/cadastro, indicador em tempo real de `/api/health`, atalho para o **Swagger (`/api/docs`)**, gestão de credenciais (com filtros opcionais de regional e cooperativa), editor de template com variáveis clicáveis e pré-visualização, disparo manual e histórico completo de execuções.
- **Segurança:** isolamento por `tenantId` via JWT, segredos criptografados em repouso com **AES-256-GCM** (nunca expostos na API) e trava de produção no `prisma/seed.ts`.
- **Infraestrutura e Qualidade:** `Dockerfile` multi-stage (`node:20-alpine`), `docker-compose.yml` com perfil opcional `--profile full`, OpenAPI 3.0.3 real e CI no GitHub Actions executando `tsc --noEmit` + **6 suítes / 22 testes** no Jest.

### Como rodar localmente

```bash
git clone https://github.com/JaoVile/api-busca.git
cd api-busca

npm ci
cp .env.example .env
# Gere uma ENCRYPTION_KEY de 64 caracteres hex:
# node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

docker compose up -d db
npx prisma migrate deploy
npm run seed          # opcional: dados demo locais
npm run dev
```

Acesse `http://localhost:3000` (painel) ou `http://localhost:3000/api/docs` (Swagger UI).  
Credenciais demo locais: **`demo@apibusca.local` / `demo123456`**.

Para subir **PostgreSQL + API + Dashboard** juntos via Docker:

```bash
docker compose --profile full up --build
```

---

## License

Released under the [MIT License](./LICENSE).
