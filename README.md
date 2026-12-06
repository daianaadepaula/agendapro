# AgendaPro — Sistema de Agendamento e Gestão de Serviços

![AgendaPro — Interface e Visão Geral](./docs/images/agendapro-preview.jpg)

> Plataforma full-stack para agendamento de serviços, gestão de disponibilidade de profissionais e controle operacional com múltiplos perfis (**Cliente**, **Prestador** e **Administrador**).

---

## 📋 Descrição

O **AgendaPro** é um sistema completo de agendamento e gestão de serviços desenvolvido em **TypeScript** de ponta a ponta:

- **Frontend (`src/`):** Aplicação **React 18 + Vite + Tailwind CSS + Zustand** com troca rápida de perfil na barra superior, fluxo de agendamento em 4 etapas, agenda diária/semanal do prestador, configuração de jornada/bloqueios e painel administrativo.
- **Backend (`server/`):** API REST construída com **Fastify + Zod + Prisma ORM + PostgreSQL + Redis (BullMQ)**, com autenticação JWT + Refresh Token em cookie `HttpOnly`, controle de acesso baseado em papéis (**RBAC**), prevenção de conflitos de horário (*double-booking*), documentação interativa via **Swagger/OpenAPI** e fila assíncrona para notificações.

---

## 🎯 Problema que o Projeto Resolve

Negócios baseados em atendimento por hora marcada (barbearias, salões, clínicas, estúdios) costumam enfrentar gargalos operacionais quando dependem de planilhas ou agendamentos manuais via WhatsApp/telefone:

1. **Conflito de horários (*Double-Booking*):** Dois clientes reservando o mesmo profissional em intervalos sobrepostos.
   - **Solução:** O backend aplica validação determinística de sobreposição de intervalos (`existing.startTime < new.endTime AND existing.endTime > new.startTime`) apoiada por índice composto no PostgreSQL (`@@index([providerId, date, startTime, endTime])`), além de revalidar conflitos na confirmação do agendamento.
2. **Regras complexas de disponibilidade:** Cada serviço tem uma duração diferente e cada profissional tem dias de trabalho, horários e pausas/bloqueios específicos.
   - **Solução:** O cálculo de horários disponíveis cruza jornada semanal (`Availability`), duração do serviço (`durationMinutes`), agendamentos ativos e bloqueios pontuais (`BlockedSlot`) em slots de 30 minutos.
3. **Falta de visibilidade por perfil:** Clientes precisam remarcar/acompanhar, prestadores precisam gerenciar a fila do dia e administradores precisam de visão consolidada.
   - **Solução:** Separação clara em 3 perfis (**Cliente**, **Prestador**, **Admin**) com permissões isoladas via RBAC no backend e interfaces dedicadas no frontend.
4. **Lentidão em disparos de e-mail/webhooks:** Enviar notificações durante a requisição HTTP degrada a resposta ao usuário.
   - **Solução:** Eventos de criação, confirmação, cancelamento e conclusão são enfileirados no **BullMQ** (Redis) para processamento assíncrono com retentativas exponenciais.

---

## 🏗️ Arquitetura

```mermaid
flowchart LR
    U[Usuário<br/>Cliente / Prestador / Admin] --> FE[Frontend React + Vite<br/>Zustand + Tailwind CSS]
    FE -. "Estado atual: apiMock.ts (em memória)" .-> MOCK[(Dados Mockados)]
    FE -. "Integração alvo: HTTP + JWT/Cookies" .-> API[Backend Fastify<br/>Zod + JWT + RBAC + Swagger]

    API --> SVC[AppointmentService<br/>Regras de negócio & conflitos]
    SVC --> PRISMA[Prisma ORM]
    PRISMA --> PG[(PostgreSQL 15)]

    SVC --> QUEUE[BullMQ Producer<br/>notificationQueue]
    QUEUE --> REDIS[(Redis 7)]
    REDIS --> WORKER[BullMQ Worker<br/>E-mails / Webhooks assíncronos]
```

### Estrutura de Diretórios

```text
agendapro/
├── docs/
│   └── images/
│       └── agendapro-preview.jpg      # Imagem de apresentação da interface
├── src/                               # Frontend (React + Vite + TypeScript)
│   ├── components/
│   │   ├── admin/                     # Painel Admin (métricas, usuários, agendamentos)
│   │   ├── booking/                   # Fluxo em 4 etapas (Serviço, Profissional, Data/Hora, Resumo)
│   │   ├── client/                    # Visão do Cliente e Meus Agendamentos
│   │   ├── layout/                    # Topbar (seletor de perfil/tema) e Sidebar
│   │   ├── provider/                  # Painel, Agenda diária e Disponibilidade/Bloqueios
│   │   └── ui/                        # Design system (Button, Card, Modal, Stepper, Toast, etc.)
│   ├── services/
│   │   ├── apiMock.ts                 # API simulada em memória (600ms de latência)
│   │   └── mockData.ts                # Dados iniciais (usuários, serviços, prestadores, agendamentos)
│   ├── store/
│   │   └── useStore.ts                # Estado global com Zustand (perfil ativo, tema, toasts)
│   ├── types/
│   │   └── index.ts                   # Tipagens do domínio no frontend
│   ├── App.tsx
│   └── main.tsx
├── server/                            # Backend API (Fastify + Prisma + BullMQ)
│   ├── prisma/
│   │   ├── schema.prisma              # Modelagem PostgreSQL, enums e índices
│   │   └── seed.ts                    # População inicial com contas e dados de teste
│   ├── src/
│   │   ├── config/server.ts           # Instância Fastify, CORS, Swagger e rotas
│   │   ├── lib/
│   │   │   ├── auth.ts                # Hash bcryptjs e tipos JWT/RBAC
│   │   │   ├── env.ts                 # Validação de variáveis de ambiente via Zod
│   │   │   ├── prisma.ts              # Singleton do PrismaClient
│   │   │   └── redis.ts               # Conexão IORedis para BullMQ
│   │   ├── plugins/auth.ts            # Decorators `authenticate` e `requireRole`
│   │   ├── queues/notification.queue.ts # Fila e Worker BullMQ de notificações
│   │   ├── routes/                    # auth, services, providers, appointments
│   │   ├── schemas/index.ts           # Schemas Zod (validação + OpenAPI)
│   │   ├── services/AppointmentService.ts # Regras de negócio e detecção de conflitos
│   │   └── index.ts                   # Entry point (HTTP + Worker)
│   ├── .env.example
│   └── package.json
├── docker-compose.yml                 # Containers PostgreSQL 15 e Redis 7
├── package.json
└── vite.config.ts
```

### Modelagem de Dados (Prisma / PostgreSQL)

- **`User`:** Usuários do sistema (`CLIENT`, `PROVIDER`, `ADMIN`), com relação opcional 1:1 para `Provider`, agendamentos como cliente e `RefreshToken`.
- **`Service`:** Catálogo de serviços com `durationMinutes`, `price` (`Decimal(10,2)`) e `category`.
- **`Provider` & `ProviderService`:** Perfil profissional (`bio`, `rating`, `reviewCount`) e tabela associativa N:N com os serviços prestados.
- **`Availability`:** Jornada semanal por dia da semana (`0` = domingo a `6` = sábado, com `startTime` e `endTime`).
- **`BlockedSlot`:** Bloqueios pontuais por data e intervalo (`date`, `startTime`, `endTime`, `reason`).
- **`Appointment`:** Reservas com status (`PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`) e índice composto `[providerId, date, startTime, endTime]`.
- **`RefreshToken`:** Estrutura prevista no schema para gerenciamento e revogação de refresh tokens.

### Principais Endpoints da API

Documentação interativa disponível em `GET /docs` (Swagger UI) e health check em `GET /health`.

| Método | Rota | Permissão | Descrição |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Pública | Cadastro de usuário (cria `Provider` se `role === 'PROVIDER'`) |
| `POST` | `/api/auth/login` | Pública | Retorna `accessToken` (15m) + cookie `HttpOnly` `refreshToken` (7d) |
| `POST` | `/api/auth/refresh` | Pública | Renova `accessToken` via cookie de refresh |
| `POST` | `/api/auth/logout` | Pública | Limpa o cookie `refreshToken` |
| `GET` | `/api/services` | Pública | Lista serviços ordenados por nome |
| `POST` / `PUT` / `DELETE` | `/api/services/:id` | `ADMIN` | CRUD de serviços |
| `GET` | `/api/providers` | Autenticada | Lista profissionais, serviços e disponibilidades |
| `PUT` | `/api/providers/:id/availability` | `PROVIDER`, `ADMIN` | Atualiza jornada semanal (transação atômica) |
| `POST` / `DELETE` | `/api/providers/:id/blocked-slots` | `PROVIDER`, `ADMIN` | Cria ou remove bloqueios de horário |
| `POST` | `/api/providers/:id/services` | `PROVIDER`, `ADMIN` | Vincula um serviço ao profissional |
| `GET` | `/api/providers/:id/available-slots` | Autenticada | Calcula horários livres (`?date=YYYY-MM-DD&serviceId=...`) |
| `POST` | `/api/appointments` | `CLIENT`, `ADMIN` | Cria agendamento validando jornada, bloqueios e conflitos |
| `GET` | `/api/appointments` | Autenticada | Lista agendamentos filtrados automaticamente pelo papel |
| `PATCH` | `/api/appointments/:id/status` | Autenticada | Atualiza status (`CONFIRMED`/`COMPLETED` restrito a `PROVIDER`/`ADMIN`) |

---

## ✨ Funcionalidades por Perfil

- **Cliente (`ClientView`):**
  - Fluxo guiado em 4 etapas: escolha do serviço, seleção de profissional qualificado, calendário semanal com slots disponíveis em tempo real e resumo de confirmação.
  - Histórico e cancelamento de agendamentos futuros com modal de confirmação.
- **Prestador (`ProviderView`):**
  - Painel com indicadores do dia (atendimentos, pendentes, receita) e ações rápidas (`Confirmar`, `Concluir`, `Cancelar`).
  - Agenda visual por faixa horária (`08:00` às `20:00`) com seletor semanal.
  - Configuração de jornada semanal por dia e cadastro/remoção de bloqueios manuais.
- **Administrador (`AdminView`):**
  - Visão geral com total de profissionais, agendamentos do dia, ativos e receita concluída.
  - Listagem de profissionais com avaliações e visão global de todos os agendamentos.

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologias |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite 5, Tailwind CSS 3, Zustand 5, date-fns 4, Lucide React |
| **Backend** | Node.js, TypeScript, Fastify 4, `fastify-type-provider-zod`, Zod, `@fastify/jwt`, `@fastify/cookie`, `@fastify/cors`, `@fastify/swagger` |
| **Banco & ORM** | PostgreSQL 15, Prisma ORM 5 |
| **Mensageria / Cache** | Redis 7, IORedis, BullMQ 5 |
| **Infraestrutura** | Docker Compose |

---

## 🚀 Instalação e Execução Local

### Pré-requisitos

- **Node.js** >= 18 (testado com `v24.18.1`) e **npm**
- **Docker & Docker Compose** (opcional — necessário apenas se quiser subir PostgreSQL e Redis via container para rodar o backend; o frontend funciona de forma independente com dados mockados)

---

### Opção 1: Rodar apenas o Frontend (Modo Demonstração / Mock)

O frontend já vem configurado com `src/services/apiMock.ts`, permitindo testar toda a interface sem depender de banco de dados:

```bash
# 1. Na raiz do projeto, instale as dependências
npm ci

# 2. Inicie o servidor de desenvolvimento
npm run dev
```

Acesse no navegador: **http://localhost:5173**

> Use os botões **Cliente**, **Prestador** e **Admin** no cabeçalho para alternar entre as visões.

---

### Opção 2: Rodar o Backend Completo (API + PostgreSQL + Redis)

1. **Suba o PostgreSQL e o Redis com Docker Compose** (na raiz do projeto):

```bash
docker compose up -d
```

> Caso não utilize Docker, tenha instâncias locais do PostgreSQL (porta `5432`, banco `agendapro`, usuário `user`, senha `password`) e Redis (porta `6379`) em execução.

2. **Configure as variáveis de ambiente do servidor:**

```bash
cd server
cp .env.example .env
```

> No PowerShell do Windows, use: `Copy-Item .env.example .env`

Verifique no `server/.env` se `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET` e `JWT_REFRESH_SECRET` (mínimo de 32 caracteres cada) estão preenchidos corretamente.

3. **Instale as dependências, gere o Prisma Client, aplique o schema e popule o banco:**

```bash
npm install
npm run prisma:generate
npm run prisma:push
npm run seed
```

4. **Inicie a API e o Worker BullMQ:**

```bash
npm run dev
```

- **API:** http://localhost:4000
- **Documentação Swagger:** http://localhost:4000/docs
- **Health Check:** http://localhost:4000/health

#### Contas de Teste Criadas pelo Seed

| Perfil | E-mail | Senha |
| --- | --- | --- |
| **Admin** | `admin@agendapro.com` | `admin123` |
| **Prestador** | `carlos@agendapro.com` | `provider123` |
| **Cliente** | `ana@agendapro.com` | `client123` |

---

### Scripts Disponíveis

**Raiz (Frontend):**
- `npm run dev` — Inicia o Vite em modo desenvolvimento
- `npm run build` — Gera o bundle de produção em `dist/`
- `npm run preview` — Visualiza o build de produção
- `npm run typecheck` — Checagem estrita de tipos (`tsc --noEmit -p tsconfig.app.json`)
- `npm run lint` — Executa ESLint no repositório

**`server/` (Backend):**
- `npm run dev` — Executa `tsx watch src/index.ts`
- `npm run build` — Compila TypeScript para `server/dist/`
- `npm start` — Executa `node dist/index.js`
- `npm run prisma:generate` — Gera o Prisma Client
- `npm run prisma:push` — Sincroniza o schema no PostgreSQL
- `npm run prisma:migrate` — Cria/aplica migrações Prisma
- `npm run seed` — Executa `prisma/seed.ts`
- `npm run typecheck` — Checagem de tipos do servidor

---

## ⚠️ Dificuldades, Limitações e Pontos de Atenção (Análise Técnica)

Durante a análise do código-fonte e execução do projeto, foram identificados pontos importantes que merecem atenção antes de levar o sistema para produção:

1. **Frontend ainda desacoplado do Backend:**
   - Embora o diretório `server/` possua uma API completa com JWT, RBAC e PostgreSQL, todos os componentes React ainda consomem exclusivamente `src/services/apiMock.ts`.
   - O pacote `@supabase/supabase-js` consta em `package.json`, porém não é utilizado em nenhum arquivo.
2. **Inconsistência de IDs no Mock do Prestador (`u-provider-1` vs `prov-1`):**
   - Em `src/services/mockData.ts`, o usuário mockado de prestador possui `id: 'u-provider-1'`, enquanto os registros de prestadores e agendamentos usam `providerId: 'prov-1'`.
   - Como `ProviderDashboard.tsx`, `ProviderSchedule.tsx` e `ProviderAvailability.tsx` consultam `apiMock` passando `user.id` (`'u-provider-1'`), a aba **Prestador** aparece sem agendamentos/disponibilidade no modo mock até que os IDs sejam alinhados ou mapeados.
3. **Condição de Corrida (*Race Condition*) em Concorrência Extrema:**
   - Em `AppointmentService.createAppointment()`, a checagem de conflito (`findConflictingAppointments`) e a inserção (`prisma.appointment.create`) ocorrem em chamadas separadas. Sob duas requisições simultâneas no mesmo milissegundo, ainda há janela de TOCTOU; o ideal é envolver leitura + escrita em uma transação `Serializable` ou usar *advisory lock* / *exclusion constraint* (`EXCLUDE USING gist`) no PostgreSQL.
4. **Alternância de Tema (Dark/Light Mode) Incompleta:**
   - `Topbar.tsx` alterna a classe `dark` no `<html>` via `useStore`, mas `App.tsx` e `src/index.css` fixam classes escuras (`bg-slate-900 text-slate-100`), não havendo variantes claras aplicadas aos componentes.
5. **Persistência de Refresh Token e Notificações Simuladas:**
   - A tabela `RefreshToken` foi modelada no `schema.prisma`, porém `server/src/routes/auth.routes.ts` valida o cookie via assinatura JWT stateless sem gravar ou revogar tokens no banco.
   - O `NotificationWorker` apenas registra logs no console (`console.log`) simulando envio de e-mail/webhook, e `AppointmentService` atualmente envia `providerName: ''` no payload do job.
6. **Alertas de ESLint e Tipagem (`any`) em Rotas:**
   - `npm run lint` aponta 14 erros e 3 avisos (importações/variáveis não utilizadas e casts `as any` em respostas de erro nas rotas Fastify).
7. **Dependência de Infraestrutura para o Backend:**
   - O servidor falha ao iniciar caso `DATABASE_URL` ou `REDIS_URL` não estejam acessíveis ou se `JWT_SECRET` / `JWT_REFRESH_SECRET` tiverem menos de 32 caracteres (validação estrita no boot via `server/src/lib/env.ts`).
