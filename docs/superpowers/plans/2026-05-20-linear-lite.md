# Linear-lite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full-stack project tracker (Linear-lite) with auth, workspaces, projects, kanban tasks, comments, activity logs, and nightly digest jobs.

**Architecture:** Feature-based modules under `src/modules/` — each domain owns its own service, router, and schemas. Next.js App Router handles pages and thin API route files that delegate to routers. Shared lib provides Prisma, JWT, password, email, and error utilities. Middleware handles auth for all protected `/api/v1/*` routes; tenant isolation is enforced per-request in a shared helper.

**Tech Stack:** Next.js 14 App Router, TypeScript strict, Prisma + Postgres, Tailwind CSS, jose (JWT), Zod, bcryptjs, pg-boss, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-05-20-linear-lite-design.md`

---

### Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.js`
- Create: `tailwind.config.ts`
- Create: `postcss.config.js`
- Create: `vitest.config.ts`
- Create: `.env`
- Create: `.gitignore`
- Create: `src/app/globals.css`
- Create: `src/app/layout.tsx`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "linear-lite",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test"
  },
  "dependencies": {
    "next": "14.2.29",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "@prisma/client": "^5.14.0",
    "jose": "^5.9.6",
    "zod": "^3.23.8",
    "pg-boss": "^10.1.4",
    "bcryptjs": "^2.4.3"
  },
  "devDependencies": {
    "@types/node": "^20.14.0",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@types/bcryptjs": "^2.4.6",
    "typescript": "^5.5.2",
    "tailwindcss": "^3.4.4",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "prisma": "^5.14.0",
    "vitest": "^1.6.0",
    "@vitejs/plugin-react": "^4.3.1",
    "vite-tsconfig-paths": "^4.3.2",
    "@playwright/test": "^1.45.0"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules", "e2e"]
}
```

- [ ] **Step 3: Create `next.config.js`**

```js
/** @type {import('next').NextConfig} */
const nextConfig = {};
module.exports = nextConfig;
```

- [ ] **Step 4: Create `tailwind.config.ts`**

```ts
import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
};
export default config;
```

- [ ] **Step 5: Create `postcss.config.js`**

```js
module.exports = { plugins: { tailwindcss: {}, autoprefixer: {} } };
```

- [ ] **Step 6: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: 'node',
    exclude: ['e2e/**', 'node_modules/**'],
  },
});
```

- [ ] **Step 7: Create `.env`**

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/linearlite"
JWT_ACCESS_SECRET="change-me-access-secret-at-least-32-chars"
JWT_REFRESH_SECRET="change-me-refresh-secret-at-least-32-chars"
```

- [ ] **Step 8: Create `.gitignore`**

```
node_modules/
.next/
.env
tsconfig.tsbuildinfo
```

- [ ] **Step 9: Create `src/app/globals.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 10: Create `src/app/layout.tsx`**

```tsx
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'Linear-lite' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white text-gray-900 antialiased">{children}</body>
    </html>
  );
}
```

- [ ] **Step 11: Install dependencies**

```bash
pnpm install
```

Expected: packages installed without errors.

- [ ] **Step 12: Commit**

```bash
git add package.json tsconfig.json next.config.js tailwind.config.ts postcss.config.js vitest.config.ts .env .gitignore src/app/globals.css src/app/layout.tsx
git commit -m "feat: scaffold project with Next.js, Tailwind, Vitest"
```

---

### Task 2: Docker + Prisma Schema

**Files:**
- Create: `docker-compose.yml`
- Create: `Dockerfile`
- Create: `.dockerignore`
- Create: `prisma/schema.prisma`

- [ ] **Step 1: Create `docker-compose.yml`**

```yaml
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: linearlite
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgresql://postgres:postgres@db:5432/linearlite
      JWT_ACCESS_SECRET: change-me-access-secret-at-least-32-chars
      JWT_REFRESH_SECRET: change-me-refresh-secret-at-least-32-chars
    depends_on:
      - db

volumes:
  pgdata:
```

- [ ] **Step 2: Create `Dockerfile`**

```dockerfile
FROM node:20-alpine AS base
RUN npm install -g pnpm
WORKDIR /app
COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm prisma generate
RUN pnpm build
EXPOSE 3000
CMD ["pnpm", "start"]
```

- [ ] **Step 3: Create `.dockerignore`**

```
node_modules
.next
.env
```

- [ ] **Step 4: Create `prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  name         String
  createdAt    DateTime @default(now())

  workspaces    WorkspaceMember[]
  refreshTokens RefreshToken[]
  resetTokens   PasswordResetToken[]
  assignedTasks Task[]              @relation("TaskAssignee")
  comments      TaskComment[]       @relation("CommentAuthor")
  activities    ActivityLog[]       @relation("ActivityActor")
  digestState   DigestState?
}

model RefreshToken {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  expiresAt DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model PasswordResetToken {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  expiresAt DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model Workspace {
  id          String   @id @default(cuid())
  name        String
  slug        String   @unique
  inviteToken String?
  createdAt   DateTime @default(now())

  members  WorkspaceMember[]
  projects Project[]
}

model WorkspaceMember {
  id          String   @id @default(cuid())
  userId      String
  workspaceId String
  role        Role
  joinedAt    DateTime @default(now())

  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  workspace Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)

  @@unique([userId, workspaceId])
}

model Project {
  id          String   @id @default(cuid())
  name        String
  slug        String
  workspaceId String
  createdAt   DateTime @default(now())

  workspace Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  tasks     Task[]
}

model Task {
  id          String     @id @default(cuid())
  title       String
  description String?
  status      TaskStatus @default(todo)
  priority    Priority   @default(med)
  position    Float      @default(0)
  dueDate     DateTime?
  projectId   String
  assigneeId  String?
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  project    Project       @relation(fields: [projectId], references: [id], onDelete: Cascade)
  assignee   User?         @relation("TaskAssignee", fields: [assigneeId], references: [id])
  comments   TaskComment[]
  activities ActivityLog[]
}

model TaskComment {
  id        String   @id @default(cuid())
  taskId    String
  authorId  String
  body      String
  parentId  String?
  createdAt DateTime @default(now())

  task    Task          @relation(fields: [taskId], references: [id], onDelete: Cascade)
  author  User          @relation("CommentAuthor", fields: [authorId], references: [id])
  parent  TaskComment?  @relation("CommentReplies", fields: [parentId], references: [id])
  replies TaskComment[] @relation("CommentReplies")
}

model ActivityLog {
  id        String       @id @default(cuid())
  taskId    String
  actorId   String
  type      ActivityType
  metadata  Json
  createdAt DateTime     @default(now())

  task  Task @relation(fields: [taskId], references: [id], onDelete: Cascade)
  actor User @relation("ActivityActor", fields: [actorId], references: [id])
}

model DigestState {
  id         String   @id @default(cuid())
  userId     String   @unique
  lastSentAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

enum Role        { owner admin member viewer }
enum TaskStatus  { todo in_progress in_review done }
enum Priority    { low med high }
enum ActivityType { created status_changed assigned unassigned commented }
```

- [ ] **Step 5: Create migration and generate client**

```bash
pnpm prisma migrate dev --name init
```

Expected: migration file created under `prisma/migrations/`, Prisma client generated.

- [ ] **Step 6: Commit**

```bash
git add docker-compose.yml Dockerfile .dockerignore prisma/
git commit -m "feat: add Docker + Prisma schema and initial migration"
```

---

### Task 3: Shared Lib

**Files:**
- Create: `src/lib/types.ts`
- Create: `src/lib/errors.ts`
- Create: `src/lib/prisma.ts`
- Create: `src/lib/jwt.ts`
- Create: `src/lib/password.ts`
- Create: `src/lib/email.ts`
- Create: `src/lib/auth-context.ts`

- [ ] **Step 1: Create `src/lib/types.ts`**

```ts
export type Role = 'owner' | 'admin' | 'member' | 'viewer';
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type Priority = 'low' | 'med' | 'high';
export type ActivityType = 'created' | 'status_changed' | 'assigned' | 'unassigned' | 'commented';

export interface AuthContext {
  userId: string;
}

export interface TenantContext extends AuthContext {
  workspaceId: string;
  role: Role;
}
```

- [ ] **Step 2: Create `src/lib/errors.ts`**

```ts
export class AppError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
    this.name = 'AppError';
  }
}

export function ok<T>(data: T): Response {
  return Response.json({ data, error: null });
}

export function err(statusCode: number, message: string): Response {
  return Response.json({ data: null, error: message }, { status: statusCode });
}

export function handleError(e: unknown): Response {
  if (e instanceof AppError) return err(e.statusCode, e.message);
  if (e instanceof Error && e.name === 'ZodError') return err(400, 'validation_error');
  console.error(e);
  return err(500, 'internal_server_error');
}
```

- [ ] **Step 3: Create `src/lib/prisma.ts`**

```ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

- [ ] **Step 4: Create `src/lib/jwt.ts`**

```ts
import { SignJWT, jwtVerify } from 'jose';

const accessSecret = () => new TextEncoder().encode(process.env.JWT_ACCESS_SECRET!);
const refreshSecret = () => new TextEncoder().encode(process.env.JWT_REFRESH_SECRET!);

export async function signAccess(userId: string): Promise<string> {
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('15m')
    .sign(accessSecret());
}

export async function verifyAccess(token: string): Promise<{ userId: string }> {
  const { payload } = await jwtVerify(token, accessSecret());
  return { userId: payload.userId as string };
}

export async function signRefresh(userId: string): Promise<string> {
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('30d')
    .sign(refreshSecret());
}

export async function verifyRefresh(token: string): Promise<{ userId: string }> {
  const { payload } = await jwtVerify(token, refreshSecret());
  return { userId: payload.userId as string };
}
```

- [ ] **Step 5: Create `src/lib/password.ts`**

```ts
import bcrypt from 'bcryptjs';
export const hash = (plain: string) => bcrypt.hash(plain, 12);
export const compare = (plain: string, hashed: string) => bcrypt.compare(plain, hashed);
```

- [ ] **Step 6: Create `src/lib/email.ts`**

```ts
export function sendEmail(to: string, subject: string, body: string) {
  console.log(`\n[EMAIL] ─────────────────────────\nTo: ${to}\nSubject: ${subject}\n\n${body}\n──────────────────────────────────\n`);
}
```

- [ ] **Step 7: Create `src/lib/auth-context.ts`**

```ts
import { NextRequest } from 'next/server';
import { prisma } from './prisma';
import { AppError } from './errors';
import type { AuthContext, TenantContext } from './types';

export function getAuthContext(req: NextRequest): AuthContext {
  const userId = req.headers.get('x-user-id');
  if (!userId) throw new AppError(401, 'unauthorized');
  return { userId };
}

export async function getTenantContext(req: NextRequest, slug: string): Promise<TenantContext> {
  const { userId } = getAuthContext(req);
  const member = await prisma.workspaceMember.findFirst({
    where: { userId, workspace: { slug } },
  });
  if (!member) throw new AppError(403, 'forbidden');
  return { userId, workspaceId: member.workspaceId, role: member.role as TenantContext['role'] };
}
```

- [ ] **Step 8: Commit**

```bash
git add src/lib/
git commit -m "feat: add shared lib — errors, JWT, password, email, types"
```

---

### Task 4: Middleware

**Files:**
- Create: `src/middleware.ts`

- [ ] **Step 1: Create `src/middleware.ts`**

```ts
import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const PUBLIC = new Set([
  '/api/v1/auth/signup',
  '/api/v1/auth/login',
  '/api/v1/auth/logout',
  '/api/v1/auth/refresh',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
]);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith('/api/v1/')) return NextResponse.next();
  if (PUBLIC.has(pathname)) return NextResponse.next();

  const auth = req.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) {
    return NextResponse.json({ data: null, error: 'unauthorized' }, { status: 401 });
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_ACCESS_SECRET!);
    const { payload } = await jwtVerify(auth.slice(7), secret);
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set('x-user-id', payload.userId as string);
    return NextResponse.next({ request: { headers: requestHeaders } });
  } catch {
    return NextResponse.json({ data: null, error: 'unauthorized' }, { status: 401 });
  }
}

export const config = { matcher: '/api/v1/:path*' };
```

- [ ] **Step 2: Commit**

```bash
git add src/middleware.ts
git commit -m "feat: add auth middleware — JWT verification for /api/v1/*"
```

---

### Task 5: Auth Module

**Files:**
- Create: `src/modules/auth/schemas.ts`
- Create: `src/modules/auth/service.ts`
- Create: `src/modules/auth/router.ts`
- Create: `src/app/api/v1/auth/signup/route.ts`
- Create: `src/app/api/v1/auth/login/route.ts`
- Create: `src/app/api/v1/auth/logout/route.ts`
- Create: `src/app/api/v1/auth/refresh/route.ts`
- Create: `src/app/api/v1/auth/forgot-password/route.ts`
- Create: `src/app/api/v1/auth/reset-password/route.ts`
- Create: `src/app/api/v1/auth/me/route.ts`

- [ ] **Step 1: Create `src/modules/auth/schemas.ts`**

```ts
import { z } from 'zod';

export const SignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
});
export const LoginSchema = z.object({ email: z.string().email(), password: z.string() });
export const RefreshSchema = z.object({ refreshToken: z.string() });
export const ForgotPasswordSchema = z.object({ email: z.string().email() });
export const ResetPasswordSchema = z.object({ token: z.string(), newPassword: z.string().min(8) });
```

- [ ] **Step 2: Create `src/modules/auth/service.ts`**

```ts
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { hash, compare } from '@/lib/password';
import { signAccess, signRefresh, verifyRefresh } from '@/lib/jwt';
import { sendEmail } from '@/lib/email';
import { AppError } from '@/lib/errors';

async function issueTokens(userId: string) {
  const [accessToken, refreshToken] = await Promise.all([signAccess(userId), signRefresh(userId)]);
  await prisma.refreshToken.create({
    data: { userId, token: refreshToken, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
  });
  return { accessToken, refreshToken };
}

export async function signup(email: string, password: string, name: string) {
  if (await prisma.user.findUnique({ where: { email } })) throw new AppError(409, 'email_taken');
  const user = await prisma.user.create({ data: { email, passwordHash: await hash(password), name } });
  return issueTokens(user.id);
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await compare(password, user.passwordHash))) throw new AppError(401, 'invalid_credentials');
  return issueTokens(user.id);
}

export async function logout(refreshToken: string) {
  await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
}

export async function refresh(refreshToken: string) {
  const { userId } = await verifyRefresh(refreshToken).catch(() => { throw new AppError(401, 'invalid_refresh_token'); });
  const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
  if (!stored || stored.expiresAt < new Date()) throw new AppError(401, 'invalid_refresh_token');
  await prisma.refreshToken.delete({ where: { token: refreshToken } });
  return issueTokens(userId);
}

export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return; // silent — don't reveal user existence
  const token = crypto.randomBytes(32).toString('hex');
  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
  await prisma.passwordResetToken.create({
    data: { userId: user.id, token, expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
  });
  sendEmail(email, 'Reset your password', `Use this token to reset your password:\n\n${token}`);
}

export async function resetPassword(token: string, newPassword: string) {
  const record = await prisma.passwordResetToken.findUnique({ where: { token } });
  if (!record || record.expiresAt < new Date()) throw new AppError(400, 'invalid_or_expired_token');
  await prisma.user.update({ where: { id: record.userId }, data: { passwordHash: await hash(newPassword) } });
  await prisma.passwordResetToken.delete({ where: { token } });
}

export async function getMe(userId: string) {
  return prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, email: true, name: true, createdAt: true },
  });
}
```

- [ ] **Step 3: Create `src/modules/auth/router.ts`**

```ts
import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/errors';
import * as svc from './service';
import { SignupSchema, LoginSchema, RefreshSchema, ForgotPasswordSchema, ResetPasswordSchema } from './schemas';

export async function handleSignup(req: NextRequest) {
  try { return ok(await svc.signup(...Object.values(SignupSchema.parse(await req.json())) as [string, string, string])); }
  catch (e) { return handleError(e); }
}

export async function handleLogin(req: NextRequest) {
  try { const b = LoginSchema.parse(await req.json()); return ok(await svc.login(b.email, b.password)); }
  catch (e) { return handleError(e); }
}

export async function handleLogout(req: NextRequest) {
  try { const b = RefreshSchema.parse(await req.json()); await svc.logout(b.refreshToken); return ok(null); }
  catch (e) { return handleError(e); }
}

export async function handleRefresh(req: NextRequest) {
  try { const b = RefreshSchema.parse(await req.json()); return ok(await svc.refresh(b.refreshToken)); }
  catch (e) { return handleError(e); }
}

export async function handleForgotPassword(req: NextRequest) {
  try { const b = ForgotPasswordSchema.parse(await req.json()); await svc.forgotPassword(b.email); return ok(null); }
  catch (e) { return handleError(e); }
}

export async function handleResetPassword(req: NextRequest) {
  try { const b = ResetPasswordSchema.parse(await req.json()); await svc.resetPassword(b.token, b.newPassword); return ok(null); }
  catch (e) { return handleError(e); }
}

export async function handleMe(req: NextRequest) {
  try { return ok(await svc.getMe(req.headers.get('x-user-id')!)); }
  catch (e) { return handleError(e); }
}
```

- [ ] **Step 4: Create thin API route files**

`src/app/api/v1/auth/signup/route.ts`:
```ts
import { handleSignup } from '@/modules/auth/router';
export const POST = handleSignup;
```

`src/app/api/v1/auth/login/route.ts`:
```ts
import { handleLogin } from '@/modules/auth/router';
export const POST = handleLogin;
```

`src/app/api/v1/auth/logout/route.ts`:
```ts
import { handleLogout } from '@/modules/auth/router';
export const POST = handleLogout;
```

`src/app/api/v1/auth/refresh/route.ts`:
```ts
import { handleRefresh } from '@/modules/auth/router';
export const POST = handleRefresh;
```

`src/app/api/v1/auth/forgot-password/route.ts`:
```ts
import { handleForgotPassword } from '@/modules/auth/router';
export const POST = handleForgotPassword;
```

`src/app/api/v1/auth/reset-password/route.ts`:
```ts
import { handleResetPassword } from '@/modules/auth/router';
export const POST = handleResetPassword;
```

`src/app/api/v1/auth/me/route.ts`:
```ts
import { handleMe } from '@/modules/auth/router';
export { handleMe as GET };
export const dynamic = 'force-dynamic';
```

- [ ] **Step 5: Commit**

```bash
git add src/modules/auth/ src/app/api/v1/auth/
git commit -m "feat: add auth module — signup, login, logout, refresh, password reset"
```

---

### Task 6: Workspace Module

**Files:**
- Create: `src/modules/workspace/schemas.ts`
- Create: `src/modules/workspace/service.ts`
- Create: `src/modules/workspace/router.ts`
- Create: `src/app/api/v1/workspaces/route.ts`
- Create: `src/app/api/v1/workspaces/[slug]/route.ts`
- Create: `src/app/api/v1/workspaces/[slug]/invite-link/route.ts`
- Create: `src/app/api/v1/workspaces/[slug]/join/route.ts`
- Create: `src/app/api/v1/workspaces/[slug]/members/route.ts`
- Create: `src/app/api/v1/workspaces/[slug]/members/[userId]/route.ts`

- [ ] **Step 1: Create `src/modules/workspace/schemas.ts`**

```ts
import { z } from 'zod';
export const CreateWorkspaceSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, 'slug must be lowercase alphanumeric with hyphens'),
});
export const UpdateWorkspaceSchema = z.object({ name: z.string().min(1) });
export const JoinSchema = z.object({ token: z.string() });
export const InviteMemberSchema = z.object({ email: z.string().email() });
```

- [ ] **Step 2: Create `src/modules/workspace/service.ts`**

```ts
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/errors';
import { sendEmail } from '@/lib/email';
import type { TenantContext, Role } from '@/lib/types';

function assertRole(ctx: TenantContext, ...allowed: Role[]) {
  if (!allowed.includes(ctx.role)) throw new AppError(403, 'forbidden');
}

export async function listWorkspaces(userId: string) {
  return prisma.workspace.findMany({ where: { members: { some: { userId } } } });
}

export async function createWorkspace(userId: string, name: string, slug: string) {
  if (await prisma.workspace.findUnique({ where: { slug } })) throw new AppError(409, 'slug_taken');
  return prisma.$transaction(async (tx) => {
    const ws = await tx.workspace.create({ data: { name, slug } });
    await tx.workspaceMember.create({ data: { userId, workspaceId: ws.id, role: 'owner' } });
    return ws;
  });
}

export async function getWorkspace(ctx: TenantContext) {
  return prisma.workspace.findUniqueOrThrow({ where: { id: ctx.workspaceId } });
}

export async function updateWorkspace(ctx: TenantContext, name: string) {
  assertRole(ctx, 'owner', 'admin');
  return prisma.workspace.update({ where: { id: ctx.workspaceId }, data: { name } });
}

export async function deleteWorkspace(ctx: TenantContext) {
  assertRole(ctx, 'owner');
  return prisma.workspace.delete({ where: { id: ctx.workspaceId } });
}

export async function generateInviteLink(ctx: TenantContext) {
  assertRole(ctx, 'owner', 'admin');
  const inviteToken = crypto.randomBytes(16).toString('hex');
  await prisma.workspace.update({ where: { id: ctx.workspaceId }, data: { inviteToken } });
  return { inviteToken };
}

export async function joinWorkspace(userId: string, slug: string, token: string) {
  const ws = await prisma.workspace.findUnique({ where: { slug } });
  if (!ws || ws.inviteToken !== token) throw new AppError(400, 'invalid_invite_token');
  const existing = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId: ws.id } },
  });
  if (existing) return existing;
  return prisma.workspaceMember.create({ data: { userId, workspaceId: ws.id, role: 'member' } });
}

export async function listMembers(ctx: TenantContext) {
  return prisma.workspaceMember.findMany({
    where: { workspaceId: ctx.workspaceId },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
}

export async function inviteMember(ctx: TenantContext, email: string) {
  assertRole(ctx, 'owner', 'admin');
  const ws = await prisma.workspace.findUniqueOrThrow({ where: { id: ctx.workspaceId } });
  sendEmail(email, `You've been invited to ${ws.name}`, `Join with token: ${ws.inviteToken ?? '(generate an invite link first)'}`);
  return { sent: true };
}

export async function removeMember(ctx: TenantContext, targetUserId: string) {
  if (ctx.userId !== targetUserId) assertRole(ctx, 'owner', 'admin');
  await prisma.workspaceMember.deleteMany({ where: { userId: targetUserId, workspaceId: ctx.workspaceId } });
}
```

- [ ] **Step 3: Create `src/modules/workspace/router.ts`**

```ts
import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/errors';
import { getAuthContext, getTenantContext } from '@/lib/auth-context';
import * as svc from './service';
import { CreateWorkspaceSchema, UpdateWorkspaceSchema, JoinSchema, InviteMemberSchema } from './schemas';

export async function handleList(req: NextRequest) {
  try { const { userId } = getAuthContext(req); return ok(await svc.listWorkspaces(userId)); }
  catch (e) { return handleError(e); }
}

export async function handleCreate(req: NextRequest) {
  try {
    const { userId } = getAuthContext(req);
    const b = CreateWorkspaceSchema.parse(await req.json());
    return ok(await svc.createWorkspace(userId, b.name, b.slug));
  } catch (e) { return handleError(e); }
}

export async function handleGet(req: NextRequest, slug: string) {
  try { return ok(await svc.getWorkspace(await getTenantContext(req, slug))); }
  catch (e) { return handleError(e); }
}

export async function handleUpdate(req: NextRequest, slug: string) {
  try {
    const ctx = await getTenantContext(req, slug);
    const { name } = UpdateWorkspaceSchema.parse(await req.json());
    return ok(await svc.updateWorkspace(ctx, name));
  } catch (e) { return handleError(e); }
}

export async function handleDelete(req: NextRequest, slug: string) {
  try { await svc.deleteWorkspace(await getTenantContext(req, slug)); return ok(null); }
  catch (e) { return handleError(e); }
}

export async function handleGenerateInviteLink(req: NextRequest, slug: string) {
  try { return ok(await svc.generateInviteLink(await getTenantContext(req, slug))); }
  catch (e) { return handleError(e); }
}

export async function handleJoin(req: NextRequest, slug: string) {
  try {
    const { userId } = getAuthContext(req);
    const { token } = JoinSchema.parse(await req.json());
    return ok(await svc.joinWorkspace(userId, slug, token));
  } catch (e) { return handleError(e); }
}

export async function handleListMembers(req: NextRequest, slug: string) {
  try { return ok(await svc.listMembers(await getTenantContext(req, slug))); }
  catch (e) { return handleError(e); }
}

export async function handleInviteMember(req: NextRequest, slug: string) {
  try {
    const ctx = await getTenantContext(req, slug);
    const { email } = InviteMemberSchema.parse(await req.json());
    return ok(await svc.inviteMember(ctx, email));
  } catch (e) { return handleError(e); }
}

export async function handleRemoveMember(req: NextRequest, slug: string, targetUserId: string) {
  try { await svc.removeMember(await getTenantContext(req, slug), targetUserId); return ok(null); }
  catch (e) { return handleError(e); }
}
```

- [ ] **Step 4: Create API route files**

`src/app/api/v1/workspaces/route.ts`:
```ts
import { handleList, handleCreate } from '@/modules/workspace/router';
export const GET = handleList;
export const POST = handleCreate;
```

`src/app/api/v1/workspaces/[slug]/route.ts`:
```ts
import { NextRequest } from 'next/server';
import { handleGet, handleUpdate, handleDelete } from '@/modules/workspace/router';
type P = { params: { slug: string } };
export const GET = (req: NextRequest, { params }: P) => handleGet(req, params.slug);
export const PATCH = (req: NextRequest, { params }: P) => handleUpdate(req, params.slug);
export const DELETE = (req: NextRequest, { params }: P) => handleDelete(req, params.slug);
```

`src/app/api/v1/workspaces/[slug]/invite-link/route.ts`:
```ts
import { NextRequest } from 'next/server';
import { handleGenerateInviteLink } from '@/modules/workspace/router';
export const POST = (req: NextRequest, { params }: { params: { slug: string } }) =>
  handleGenerateInviteLink(req, params.slug);
```

`src/app/api/v1/workspaces/[slug]/join/route.ts`:
```ts
import { NextRequest } from 'next/server';
import { handleJoin } from '@/modules/workspace/router';
export const POST = (req: NextRequest, { params }: { params: { slug: string } }) =>
  handleJoin(req, params.slug);
```

`src/app/api/v1/workspaces/[slug]/members/route.ts`:
```ts
import { NextRequest } from 'next/server';
import { handleListMembers, handleInviteMember } from '@/modules/workspace/router';
type P = { params: { slug: string } };
export const GET = (req: NextRequest, { params }: P) => handleListMembers(req, params.slug);
export const POST = (req: NextRequest, { params }: P) => handleInviteMember(req, params.slug);
```

`src/app/api/v1/workspaces/[slug]/members/[userId]/route.ts`:
```ts
import { NextRequest } from 'next/server';
import { handleRemoveMember } from '@/modules/workspace/router';
type P = { params: { slug: string; userId: string } };
export const DELETE = (req: NextRequest, { params }: P) =>
  handleRemoveMember(req, params.slug, params.userId);
```

- [ ] **Step 5: Commit**

```bash
git add src/modules/workspace/ src/app/api/v1/workspaces/
git commit -m "feat: add workspace module — CRUD, invite links, members"
```

---

### Task 7: Project Module

**Files:**
- Create: `src/modules/project/schemas.ts`
- Create: `src/modules/project/service.ts`
- Create: `src/modules/project/router.ts`
- Create: `src/app/api/v1/workspaces/[slug]/projects/route.ts`
- Create: `src/app/api/v1/workspaces/[slug]/projects/[projId]/route.ts`

- [ ] **Step 1: Create `src/modules/project/schemas.ts`**

```ts
import { z } from 'zod';
export const CreateProjectSchema = z.object({ name: z.string().min(1) });
export const UpdateProjectSchema = z.object({ name: z.string().min(1) });
```

- [ ] **Step 2: Create `src/modules/project/service.ts`**

```ts
import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/errors';
import type { TenantContext, Role } from '@/lib/types';

function assertRole(ctx: TenantContext, ...allowed: Role[]) {
  if (!allowed.includes(ctx.role)) throw new AppError(403, 'forbidden');
}

function slugify(name: string) {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

async function assertOwnership(ctx: TenantContext, projId: string) {
  const p = await prisma.project.findUnique({ where: { id: projId } });
  if (!p || p.workspaceId !== ctx.workspaceId) throw new AppError(403, 'forbidden');
  return p;
}

export async function listProjects(ctx: TenantContext) {
  return prisma.project.findMany({
    where: { workspaceId: ctx.workspaceId },
    include: { _count: { select: { tasks: true } } },
  });
}

export async function createProject(ctx: TenantContext, name: string) {
  assertRole(ctx, 'owner', 'admin', 'member');
  return prisma.project.create({ data: { name, slug: slugify(name), workspaceId: ctx.workspaceId } });
}

export async function getProject(ctx: TenantContext, projId: string) {
  return assertOwnership(ctx, projId);
}

export async function updateProject(ctx: TenantContext, projId: string, name: string) {
  assertRole(ctx, 'owner', 'admin', 'member');
  await assertOwnership(ctx, projId);
  return prisma.project.update({ where: { id: projId }, data: { name } });
}

export async function deleteProject(ctx: TenantContext, projId: string) {
  assertRole(ctx, 'owner', 'admin', 'member');
  await assertOwnership(ctx, projId);
  return prisma.project.delete({ where: { id: projId } });
}
```

- [ ] **Step 3: Create `src/modules/project/router.ts`**

```ts
import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/errors';
import { getTenantContext } from '@/lib/auth-context';
import * as svc from './service';
import { CreateProjectSchema, UpdateProjectSchema } from './schemas';

export async function handleList(req: NextRequest, slug: string) {
  try { return ok(await svc.listProjects(await getTenantContext(req, slug))); }
  catch (e) { return handleError(e); }
}

export async function handleCreate(req: NextRequest, slug: string) {
  try {
    const ctx = await getTenantContext(req, slug);
    const { name } = CreateProjectSchema.parse(await req.json());
    return ok(await svc.createProject(ctx, name));
  } catch (e) { return handleError(e); }
}

export async function handleGet(req: NextRequest, slug: string, projId: string) {
  try { return ok(await svc.getProject(await getTenantContext(req, slug), projId)); }
  catch (e) { return handleError(e); }
}

export async function handleUpdate(req: NextRequest, slug: string, projId: string) {
  try {
    const ctx = await getTenantContext(req, slug);
    const { name } = UpdateProjectSchema.parse(await req.json());
    return ok(await svc.updateProject(ctx, projId, name));
  } catch (e) { return handleError(e); }
}

export async function handleDelete(req: NextRequest, slug: string, projId: string) {
  try { await svc.deleteProject(await getTenantContext(req, slug), projId); return ok(null); }
  catch (e) { return handleError(e); }
}
```

- [ ] **Step 4: Create API route files**

`src/app/api/v1/workspaces/[slug]/projects/route.ts`:
```ts
import { NextRequest } from 'next/server';
import { handleList, handleCreate } from '@/modules/project/router';
type P = { params: { slug: string } };
export const GET = (req: NextRequest, { params }: P) => handleList(req, params.slug);
export const POST = (req: NextRequest, { params }: P) => handleCreate(req, params.slug);
```

`src/app/api/v1/workspaces/[slug]/projects/[projId]/route.ts`:
```ts
import { NextRequest } from 'next/server';
import { handleGet, handleUpdate, handleDelete } from '@/modules/project/router';
type P = { params: { slug: string; projId: string } };
export const GET = (req: NextRequest, { params }: P) => handleGet(req, params.slug, params.projId);
export const PATCH = (req: NextRequest, { params }: P) => handleUpdate(req, params.slug, params.projId);
export const DELETE = (req: NextRequest, { params }: P) => handleDelete(req, params.slug, params.projId);
```

- [ ] **Step 5: Commit**

```bash
git add src/modules/project/ src/app/api/v1/workspaces/
git commit -m "feat: add project module"
```

---

### Task 8: Task Module + State Machine Tests

**Files:**
- Create: `src/modules/task/schemas.ts`
- Create: `src/modules/task/service.ts`
- Create: `src/modules/task/router.ts`
- Create: `src/modules/task/__tests__/state-machine.test.ts`
- Create: `src/app/api/v1/projects/[projId]/tasks/route.ts`
- Create: `src/app/api/v1/projects/[projId]/tasks/[taskId]/route.ts`

- [ ] **Step 1: Write failing state machine tests**

Create `src/modules/task/__tests__/state-machine.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { validateTransition } from '../service';

describe('state machine', () => {
  it.each([
    ['todo', 'in_progress'],
    ['in_progress', 'in_review'],
    ['in_review', 'done'],
    ['done', 'in_progress'],
  ] as const)('allows %s → %s', (from, to) => {
    expect(() => validateTransition(from, to)).not.toThrow();
  });

  it.each([
    ['todo', 'done'],
    ['todo', 'in_review'],
    ['in_progress', 'todo'],
    ['in_review', 'in_progress'],
    ['in_review', 'todo'],
    ['done', 'todo'],
    ['done', 'in_review'],
  ] as const)('rejects %s → %s', (from, to) => {
    expect(() => validateTransition(from, to)).toThrow('invalid_transition');
  });
});
```

- [ ] **Step 2: Run tests — expect failure**

```bash
pnpm test src/modules/task/__tests__/state-machine.test.ts
```

Expected: FAIL — `validateTransition` is not defined.

- [ ] **Step 3: Create `src/modules/task/schemas.ts`**

```ts
import { z } from 'zod';
export const TaskStatusSchema = z.enum(['todo', 'in_progress', 'in_review', 'done']);
export const PrioritySchema = z.enum(['low', 'med', 'high']);
export const CreateTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  priority: PrioritySchema.default('med'),
  dueDate: z.string().datetime().optional(),
  assigneeId: z.string().optional(),
});
export const UpdateTaskSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  status: TaskStatusSchema.optional(),
  priority: PrioritySchema.optional(),
  dueDate: z.string().datetime().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
});
```

- [ ] **Step 4: Create `src/modules/task/service.ts`**

```ts
import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/errors';
import type { TenantContext, TaskStatus, Priority, Role } from '@/lib/types';

const ALLOWED: Record<TaskStatus, TaskStatus[]> = {
  todo: ['in_progress'],
  in_progress: ['in_review'],
  in_review: ['done'],
  done: ['in_progress'],
};

export function validateTransition(from: TaskStatus, to: TaskStatus) {
  if (!ALLOWED[from].includes(to)) throw new AppError(422, 'invalid_transition');
}

function assertRole(ctx: TenantContext, ...allowed: Role[]) {
  if (!allowed.includes(ctx.role)) throw new AppError(403, 'forbidden');
}

async function assertTaskScope(ctx: TenantContext, taskId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId }, include: { project: true } });
  if (!task || task.project.workspaceId !== ctx.workspaceId) throw new AppError(403, 'forbidden');
  return task;
}

export async function listTasks(ctx: TenantContext, projectId: string, status?: TaskStatus) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project || project.workspaceId !== ctx.workspaceId) throw new AppError(403, 'forbidden');
  return prisma.task.findMany({
    where: { projectId, ...(status ? { status } : {}) },
    orderBy: { position: 'asc' },
  });
}

export async function createTask(
  ctx: TenantContext,
  projectId: string,
  data: { title: string; description?: string; priority: Priority; dueDate?: string; assigneeId?: string },
) {
  assertRole(ctx, 'owner', 'admin', 'member');
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project || project.workspaceId !== ctx.workspaceId) throw new AppError(403, 'forbidden');
  const agg = await prisma.task.aggregate({ where: { projectId, status: 'todo' }, _max: { position: true } });
  const position = (agg._max.position ?? 0) + 1;
  const task = await prisma.task.create({
    data: {
      title: data.title,
      description: data.description,
      priority: data.priority,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      assigneeId: data.assigneeId,
      projectId,
      status: 'todo',
      position,
    },
  });
  await prisma.activityLog.create({
    data: { taskId: task.id, actorId: ctx.userId, type: 'created', metadata: {} },
  });
  return task;
}

export async function getTask(ctx: TenantContext, taskId: string) {
  const task = await assertTaskScope(ctx, taskId);
  const [comments, activity] = await Promise.all([
    prisma.taskComment.findMany({
      where: { taskId, parentId: null },
      include: {
        author: { select: { id: true, name: true } },
        replies: { include: { author: { select: { id: true, name: true } } }, orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.activityLog.findMany({
      where: { taskId },
      include: { actor: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'asc' },
    }),
  ]);
  return { ...task, comments, activity };
}

export async function updateTask(
  ctx: TenantContext,
  taskId: string,
  data: { title?: string; description?: string; status?: TaskStatus; priority?: Priority; dueDate?: string | null; assigneeId?: string | null },
) {
  assertRole(ctx, 'owner', 'admin', 'member');
  const task = await assertTaskScope(ctx, taskId);

  if (data.status && data.status !== task.status) {
    validateTransition(task.status as TaskStatus, data.status);
    await prisma.activityLog.create({
      data: { taskId, actorId: ctx.userId, type: 'status_changed', metadata: { oldStatus: task.status, newStatus: data.status } },
    });
  }

  if ('assigneeId' in data) {
    if (data.assigneeId && data.assigneeId !== task.assigneeId) {
      await prisma.activityLog.create({
        data: { taskId, actorId: ctx.userId, type: 'assigned', metadata: { assigneeId: data.assigneeId } },
      });
    } else if (data.assigneeId === null && task.assigneeId) {
      await prisma.activityLog.create({
        data: { taskId, actorId: ctx.userId, type: 'unassigned', metadata: {} },
      });
    }
  }

  return prisma.task.update({
    where: { id: taskId },
    data: {
      title: data.title,
      description: data.description,
      status: data.status,
      priority: data.priority,
      dueDate: data.dueDate === null ? null : data.dueDate ? new Date(data.dueDate) : undefined,
      assigneeId: data.assigneeId,
    },
  });
}

export async function deleteTask(ctx: TenantContext, taskId: string) {
  assertRole(ctx, 'owner', 'admin', 'member');
  await assertTaskScope(ctx, taskId);
  return prisma.task.delete({ where: { id: taskId } });
}
```

- [ ] **Step 5: Run state machine tests — expect pass**

```bash
pnpm test src/modules/task/__tests__/state-machine.test.ts
```

Expected: 11 tests PASS.

- [ ] **Step 6: Create `src/modules/task/router.ts`**

```ts
import { NextRequest } from 'next/server';
import { ok, handleError, AppError } from '@/lib/errors';
import { getTenantContext } from '@/lib/auth-context';
import { prisma } from '@/lib/prisma';
import type { TaskStatus } from '@/lib/types';
import * as svc from './service';
import { CreateTaskSchema, UpdateTaskSchema, TaskStatusSchema } from './schemas';

async function resolveCtxFromProject(req: NextRequest, projectId: string) {
  const project = await prisma.project.findUnique({ where: { id: projectId }, include: { workspace: true } });
  if (!project) throw new AppError(403, 'forbidden');
  return getTenantContext(req, project.workspace.slug);
}

export async function handleList(req: NextRequest, projId: string) {
  try {
    const ctx = await resolveCtxFromProject(req, projId);
    const statusParam = new URL(req.url).searchParams.get('status');
    const status = statusParam ? TaskStatusSchema.parse(statusParam) : undefined;
    return ok(await svc.listTasks(ctx, projId, status as TaskStatus | undefined));
  } catch (e) { return handleError(e); }
}

export async function handleCreate(req: NextRequest, projId: string) {
  try {
    const ctx = await resolveCtxFromProject(req, projId);
    return ok(await svc.createTask(ctx, projId, CreateTaskSchema.parse(await req.json())));
  } catch (e) { return handleError(e); }
}

export async function handleGet(req: NextRequest, projId: string, taskId: string) {
  try { return ok(await svc.getTask(await resolveCtxFromProject(req, projId), taskId)); }
  catch (e) { return handleError(e); }
}

export async function handleUpdate(req: NextRequest, projId: string, taskId: string) {
  try {
    const ctx = await resolveCtxFromProject(req, projId);
    return ok(await svc.updateTask(ctx, taskId, UpdateTaskSchema.parse(await req.json())));
  } catch (e) { return handleError(e); }
}

export async function handleDelete(req: NextRequest, projId: string, taskId: string) {
  try { await svc.deleteTask(await resolveCtxFromProject(req, projId), taskId); return ok(null); }
  catch (e) { return handleError(e); }
}
```

- [ ] **Step 7: Create API route files**

`src/app/api/v1/projects/[projId]/tasks/route.ts`:
```ts
import { NextRequest } from 'next/server';
import { handleList, handleCreate } from '@/modules/task/router';
type P = { params: { projId: string } };
export const GET = (req: NextRequest, { params }: P) => handleList(req, params.projId);
export const POST = (req: NextRequest, { params }: P) => handleCreate(req, params.projId);
```

`src/app/api/v1/projects/[projId]/tasks/[taskId]/route.ts`:
```ts
import { NextRequest } from 'next/server';
import { handleGet, handleUpdate, handleDelete } from '@/modules/task/router';
type P = { params: { projId: string; taskId: string } };
export const GET = (req: NextRequest, { params }: P) => handleGet(req, params.projId, params.taskId);
export const PATCH = (req: NextRequest, { params }: P) => handleUpdate(req, params.projId, params.taskId);
export const DELETE = (req: NextRequest, { params }: P) => handleDelete(req, params.projId, params.taskId);
```

- [ ] **Step 8: Commit**

```bash
git add src/modules/task/ src/app/api/v1/projects/
git commit -m "feat: add task module with state machine enforcement"
```

---

### Task 9: Authorization Tests

**Files:**
- Create: `src/modules/task/__tests__/authorization.test.ts`

- [ ] **Step 1: Write failing authorization tests**

Create `src/modules/task/__tests__/authorization.test.ts`:
```ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/prisma';
import * as taskSvc from '../service';

describe('task authorization — tenant isolation', () => {
  let ws1Id: string, ws2Id: string, proj1Id: string;
  let user1Id: string, user2Id: string, taskId: string;

  beforeAll(async () => {
    const ts = Date.now();
    const [u1, u2] = await Promise.all([
      prisma.user.create({ data: { email: `u1-${ts}@test.com`, passwordHash: 'x', name: 'U1' } }),
      prisma.user.create({ data: { email: `u2-${ts}@test.com`, passwordHash: 'x', name: 'U2' } }),
    ]);
    user1Id = u1.id; user2Id = u2.id;

    const [ws1, ws2] = await Promise.all([
      prisma.workspace.create({ data: { name: 'WS1', slug: `ws1-${ts}` } }),
      prisma.workspace.create({ data: { name: 'WS2', slug: `ws2-${ts}` } }),
    ]);
    ws1Id = ws1.id; ws2Id = ws2.id;

    await Promise.all([
      prisma.workspaceMember.create({ data: { userId: user1Id, workspaceId: ws1Id, role: 'member' } }),
      prisma.workspaceMember.create({ data: { userId: user2Id, workspaceId: ws2Id, role: 'member' } }),
    ]);

    const proj = await prisma.project.create({ data: { name: 'P1', slug: 'p1', workspaceId: ws1Id } });
    proj1Id = proj.id;
    const task = await prisma.task.create({ data: { title: 'T1', projectId: proj1Id, status: 'todo', priority: 'med', position: 1 } });
    taskId = task.id;
  });

  afterAll(async () => {
    await prisma.task.deleteMany({ where: { projectId: proj1Id } });
    await prisma.project.delete({ where: { id: proj1Id } });
    await prisma.workspaceMember.deleteMany({ where: { workspaceId: { in: [ws1Id, ws2Id] } } });
    await prisma.workspace.deleteMany({ where: { id: { in: [ws1Id, ws2Id] } } });
    await prisma.user.deleteMany({ where: { id: { in: [user1Id, user2Id] } } });
  });

  it('rejects cross-workspace task read', async () => {
    await expect(
      taskSvc.getTask({ userId: user2Id, workspaceId: ws2Id, role: 'member' }, taskId),
    ).rejects.toThrow('forbidden');
  });

  it('allows same-workspace member to read', async () => {
    const task = await taskSvc.getTask({ userId: user1Id, workspaceId: ws1Id, role: 'member' }, taskId);
    expect(task.id).toBe(taskId);
  });

  it('rejects viewer from creating a task', async () => {
    await expect(
      taskSvc.createTask({ userId: user1Id, workspaceId: ws1Id, role: 'viewer' }, proj1Id, { title: 'X', priority: 'low' }),
    ).rejects.toThrow('forbidden');
  });
});
```

- [ ] **Step 2: Run tests**

```bash
pnpm test src/modules/task/__tests__/authorization.test.ts
```

Expected: 3 tests PASS (these test against a live DB — ensure Postgres is running and DATABASE_URL is set).

- [ ] **Step 3: Commit**

```bash
git add src/modules/task/__tests__/authorization.test.ts
git commit -m "test: add authorization and tenant isolation tests"
```

---

### Task 10: Comment Module

**Files:**
- Create: `src/modules/comment/schemas.ts`
- Create: `src/modules/comment/service.ts`
- Create: `src/modules/comment/router.ts`
- Create: `src/app/api/v1/projects/[projId]/tasks/[taskId]/comments/route.ts`

- [ ] **Step 1: Create `src/modules/comment/schemas.ts`**

```ts
import { z } from 'zod';
export const CreateCommentSchema = z.object({
  body: z.string().min(1),
  parentId: z.string().optional(),
});
```

- [ ] **Step 2: Create `src/modules/comment/service.ts`**

```ts
import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/errors';
import type { TenantContext, Role } from '@/lib/types';

function assertRole(ctx: TenantContext, ...allowed: Role[]) {
  if (!allowed.includes(ctx.role)) throw new AppError(403, 'forbidden');
}

async function assertTaskScope(ctx: TenantContext, taskId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId }, include: { project: true } });
  if (!task || task.project.workspaceId !== ctx.workspaceId) throw new AppError(403, 'forbidden');
}

export async function listComments(ctx: TenantContext, taskId: string) {
  await assertTaskScope(ctx, taskId);
  return prisma.taskComment.findMany({
    where: { taskId, parentId: null },
    include: {
      author: { select: { id: true, name: true } },
      replies: { include: { author: { select: { id: true, name: true } } }, orderBy: { createdAt: 'asc' } },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function createComment(ctx: TenantContext, taskId: string, body: string, parentId?: string) {
  assertRole(ctx, 'owner', 'admin', 'member');
  await assertTaskScope(ctx, taskId);
  if (parentId) {
    const parent = await prisma.taskComment.findUnique({ where: { id: parentId } });
    if (!parent || parent.taskId !== taskId) throw new AppError(400, 'invalid_parent');
    if (parent.parentId) throw new AppError(400, 'max_thread_depth_exceeded');
  }
  const comment = await prisma.taskComment.create({ data: { taskId, authorId: ctx.userId, body, parentId } });
  await prisma.activityLog.create({
    data: { taskId, actorId: ctx.userId, type: 'commented', metadata: { commentId: comment.id } },
  });
  return comment;
}
```

- [ ] **Step 3: Create `src/modules/comment/router.ts`**

```ts
import { NextRequest } from 'next/server';
import { ok, handleError, AppError } from '@/lib/errors';
import { getTenantContext } from '@/lib/auth-context';
import { prisma } from '@/lib/prisma';
import * as svc from './service';
import { CreateCommentSchema } from './schemas';

async function ctxFromTask(req: NextRequest, taskId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId }, include: { project: { include: { workspace: true } } } });
  if (!task) throw new AppError(403, 'forbidden');
  return getTenantContext(req, task.project.workspace.slug);
}

export async function handleList(req: NextRequest, taskId: string) {
  try { return ok(await svc.listComments(await ctxFromTask(req, taskId), taskId)); }
  catch (e) { return handleError(e); }
}

export async function handleCreate(req: NextRequest, taskId: string) {
  try {
    const ctx = await ctxFromTask(req, taskId);
    const { body, parentId } = CreateCommentSchema.parse(await req.json());
    return ok(await svc.createComment(ctx, taskId, body, parentId));
  } catch (e) { return handleError(e); }
}
```

- [ ] **Step 4: Create API route file**

`src/app/api/v1/projects/[projId]/tasks/[taskId]/comments/route.ts`:
```ts
import { NextRequest } from 'next/server';
import { handleList, handleCreate } from '@/modules/comment/router';
type P = { params: { taskId: string } };
export const GET = (req: NextRequest, { params }: P) => handleList(req, params.taskId);
export const POST = (req: NextRequest, { params }: P) => handleCreate(req, params.taskId);
```

- [ ] **Step 5: Commit**

```bash
git add src/modules/comment/ src/app/api/v1/projects/
git commit -m "feat: add comment module with threaded replies"
```

---

### Task 11: Digest Job + Tests

**Files:**
- Create: `src/modules/digest/service.ts`
- Create: `src/modules/digest/__tests__/digest.test.ts`
- Create: `src/modules/digest/job.ts`

- [ ] **Step 1: Write failing digest tests**

Create `src/modules/digest/__tests__/digest.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { composeDigest } from '../service';

describe('digest composition', () => {
  it('includes unread comment with task title and author', () => {
    const out = composeDigest({
      userId: 'u1',
      comments: [{ taskTitle: 'Fix bug', authorName: 'Alice', body: 'LGTM' }],
      statusChanges: [],
    });
    expect(out).toContain('Fix bug');
    expect(out).toContain('Alice');
    expect(out).toContain('LGTM');
  });

  it('includes status change with task title and actors', () => {
    const out = composeDigest({
      userId: 'u1',
      comments: [],
      statusChanges: [{ taskTitle: 'Deploy', oldStatus: 'in_progress', newStatus: 'done', actorName: 'Bob' }],
    });
    expect(out).toContain('Deploy');
    expect(out).toContain('in_progress');
    expect(out).toContain('done');
    expect(out).toContain('Bob');
  });

  it('returns empty message when no activity', () => {
    const out = composeDigest({ userId: 'u1', comments: [], statusChanges: [] });
    expect(out).toContain('No new activity');
  });
});
```

- [ ] **Step 2: Run tests — expect failure**

```bash
pnpm test src/modules/digest/__tests__/digest.test.ts
```

Expected: FAIL — `composeDigest` is not defined.

- [ ] **Step 3: Create `src/modules/digest/service.ts`**

```ts
interface DigestComment { taskTitle: string; authorName: string; body: string; }
interface DigestStatusChange { taskTitle: string; oldStatus: string; newStatus: string; actorName: string; }
interface DigestInput { userId: string; comments: DigestComment[]; statusChanges: DigestStatusChange[]; }

export function composeDigest({ userId, comments, statusChanges }: DigestInput): string {
  if (comments.length === 0 && statusChanges.length === 0) {
    return `Digest for ${userId}: No new activity since last digest.`;
  }
  const lines: string[] = [`Nightly Digest`, ''];
  if (comments.length > 0) {
    lines.push('=== New Comments ===');
    for (const c of comments) lines.push(`[${c.taskTitle}] ${c.authorName}: ${c.body}`);
    lines.push('');
  }
  if (statusChanges.length > 0) {
    lines.push('=== Status Changes ===');
    for (const s of statusChanges) lines.push(`[${s.taskTitle}] ${s.actorName}: ${s.oldStatus} → ${s.newStatus}`);
  }
  return lines.join('\n');
}
```

- [ ] **Step 4: Run tests — expect pass**

```bash
pnpm test src/modules/digest/__tests__/digest.test.ts
```

Expected: 3 tests PASS.

- [ ] **Step 5: Create `src/modules/digest/job.ts`**

```ts
import PgBoss from 'pg-boss';
import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/lib/email';
import { composeDigest } from './service';

const JOB_NAME = 'nightly-digest';

export async function startDigestWorker(boss: PgBoss) {
  await boss.schedule(JOB_NAME, '0 8 * * *');
  await boss.work(JOB_NAME, async () => {
    const users = await prisma.user.findMany({ select: { id: true, email: true } });
    for (const user of users) {
      const state = await prisma.digestState.findUnique({ where: { userId: user.id } });
      const since = state?.lastSentAt ?? new Date(0);

      const [rawComments, rawChanges] = await Promise.all([
        prisma.taskComment.findMany({
          where: { createdAt: { gt: since }, authorId: { not: user.id } },
          include: { task: { select: { title: true } }, author: { select: { name: true } } },
        }),
        prisma.activityLog.findMany({
          where: { type: 'status_changed', createdAt: { gt: since }, actorId: { not: user.id } },
          include: { task: { select: { title: true } }, actor: { select: { name: true } } },
        }),
      ]);

      const body = composeDigest({
        userId: user.id,
        comments: rawComments.map(c => ({ taskTitle: c.task.title, authorName: c.author.name, body: c.body })),
        statusChanges: rawChanges.map(s => ({
          taskTitle: s.task.title,
          oldStatus: (s.metadata as Record<string, string>).oldStatus,
          newStatus: (s.metadata as Record<string, string>).newStatus,
          actorName: s.actor.name,
        })),
      });

      sendEmail(user.email, 'Your nightly digest', body);
      await prisma.digestState.upsert({
        where: { userId: user.id },
        update: { lastSentAt: new Date() },
        create: { userId: user.id, lastSentAt: new Date() },
      });
    }
  });
}
```

- [ ] **Step 6: Commit**

```bash
git add src/modules/digest/
git commit -m "feat: add nightly digest job via pg-boss"
```

---

### Task 12: Run All Tests

- [ ] **Step 1: Run full test suite**

```bash
pnpm test
```

Expected: all unit tests PASS (state machine × 11, authorization × 3, digest × 3 = 17 total).

- [ ] **Step 2: Commit if any fixes were needed**

```bash
git add -A && git commit -m "test: fix any issues found during full suite run"
```

Skip this step if no changes were needed.

---

### Task 13: Auth UI Pages

**Files:**
- Create: `src/app/(auth)/login/page.tsx`
- Create: `src/app/(auth)/signup/page.tsx`
- Create: `src/app/(auth)/forgot-password/page.tsx`

- [ ] **Step 1: Create `src/app/(auth)/login/page.tsx`**

```tsx
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error); return; }
    localStorage.setItem('accessToken', json.data.accessToken);
    localStorage.setItem('refreshToken', json.data.refreshToken);
    router.push('/');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded shadow w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Sign in</h1>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <input className="w-full border rounded px-3 py-2 text-sm" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input className="w-full border rounded px-3 py-2 text-sm" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
        <button className="w-full bg-indigo-600 text-white rounded px-3 py-2 text-sm font-medium hover:bg-indigo-700" type="submit">Sign in</button>
        <p className="text-sm text-gray-600">No account? <Link href="/signup" className="text-indigo-600 hover:underline">Sign up</Link></p>
        <p className="text-sm text-gray-600"><Link href="/forgot-password" className="text-indigo-600 hover:underline">Forgot password?</Link></p>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: Create `src/app/(auth)/signup/page.tsx`**

```tsx
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/v1/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error); return; }
    localStorage.setItem('accessToken', json.data.accessToken);
    localStorage.setItem('refreshToken', json.data.refreshToken);
    router.push('/');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded shadow w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Create account</h1>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <input className="w-full border rounded px-3 py-2 text-sm" type="text" placeholder="Name" value={name} onChange={e => setName(e.target.value)} required />
        <input className="w-full border rounded px-3 py-2 text-sm" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input className="w-full border rounded px-3 py-2 text-sm" type="password" placeholder="Password (8+ chars)" value={password} onChange={e => setPassword(e.target.value)} required />
        <button className="w-full bg-indigo-600 text-white rounded px-3 py-2 text-sm font-medium hover:bg-indigo-700" type="submit">Create account</button>
        <p className="text-sm text-gray-600">Already have an account? <Link href="/login" className="text-indigo-600 hover:underline">Sign in</Link></p>
      </form>
    </div>
  );
}
```

- [ ] **Step 3: Create `src/app/(auth)/forgot-password/page.tsx`**

```tsx
'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/v1/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) { setError('Something went wrong.'); return; }
    setSent(true);
  }

  if (sent) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded shadow w-full max-w-sm text-center space-y-4">
        <p className="text-green-600 font-medium">Check your console for the reset token.</p>
        <Link href="/login" className="text-indigo-600 hover:underline text-sm">Back to login</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded shadow w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Reset password</h1>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <input className="w-full border rounded px-3 py-2 text-sm" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <button className="w-full bg-indigo-600 text-white rounded px-3 py-2 text-sm font-medium hover:bg-indigo-700" type="submit">Send reset token</button>
        <p className="text-sm text-gray-600"><Link href="/login" className="text-indigo-600 hover:underline">Back to login</Link></p>
      </form>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/\(auth\)/
git commit -m "feat: add auth UI pages — login, signup, forgot-password"
```

---

### Task 14: App Shell + Sidebar

**Files:**
- Create: `src/app/(app)/layout.tsx`
- Create: `src/app/(app)/page.tsx`
- Create: `src/modules/workspace/components/Sidebar.tsx`

- [ ] **Step 1: Create `src/modules/workspace/components/Sidebar.tsx`**

```tsx
'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Workspace { id: string; name: string; slug: string; }
interface Project { id: string; name: string; }

interface SidebarProps {
  workspaces: Workspace[];
  projects: Project[];
  currentSlug: string;
}

export function Sidebar({ workspaces, projects, currentSlug }: SidebarProps) {
  const router = useRouter();

  function logout() {
    const rt = localStorage.getItem('refreshToken') ?? '';
    fetch('/api/v1/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: rt }) });
    localStorage.clear();
    router.push('/login');
  }

  return (
    <aside className="w-56 bg-gray-900 text-white flex flex-col h-full shrink-0">
      <div className="p-3 border-b border-gray-800">
        <select
          className="w-full bg-gray-800 text-white rounded px-2 py-1 text-sm"
          value={currentSlug}
          onChange={e => router.push(`/w/${e.target.value}`)}
        >
          {workspaces.map(ws => <option key={ws.id} value={ws.slug}>{ws.name}</option>)}
        </select>
      </div>
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <p className="text-xs text-gray-500 uppercase mb-2">Projects</p>
        {projects.map(p => (
          <Link key={p.id} href={`/w/${currentSlug}/p/${p.id}`}
            className="block px-2 py-1 rounded text-sm hover:bg-gray-800 truncate">
            {p.name}
          </Link>
        ))}
      </nav>
      <div className="p-3 border-t border-gray-800 space-y-2">
        <Link href={`/w/${currentSlug}`} className="block text-xs text-gray-400 hover:text-white">+ New project</Link>
        <button onClick={logout} className="text-xs text-gray-400 hover:text-white">Sign out</button>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Create `src/app/(app)/layout.tsx`**

```tsx
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Sidebar } from '@/modules/workspace/components/Sidebar';

async function fetchWithToken(url: string, token: string) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (!res.ok) return null;
  const json = await res.json();
  return json.data;
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Access token is passed via cookie for SSR (set by client on login)
  const cookieStore = cookies();
  const accessToken = cookieStore.get('accessToken')?.value;
  if (!accessToken) redirect('/login');

  const base = 'http://localhost:3000';
  const [me, workspaces] = await Promise.all([
    fetchWithToken(`${base}/api/v1/auth/me`, accessToken),
    fetchWithToken(`${base}/api/v1/workspaces`, accessToken),
  ]);
  if (!me) redirect('/login');

  const slug = workspaces?.[0]?.slug ?? '';
  const projects = slug
    ? await fetchWithToken(`${base}/api/v1/workspaces/${slug}/projects`, accessToken) ?? []
    : [];

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar workspaces={workspaces ?? []} projects={projects} currentSlug={slug} />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
```

- [ ] **Step 3: Create `src/app/(app)/page.tsx`**

```tsx
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

export default async function RootPage() {
  const token = cookies().get('accessToken')?.value;
  if (!token) redirect('/login');

  const res = await fetch('http://localhost:3000/api/v1/workspaces', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) redirect('/login');
  const { data } = await res.json();
  if (data?.length) redirect(`/w/${data[0].slug}`);
  redirect('/login');
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/\(app\)/ src/modules/workspace/components/
git commit -m "feat: add app shell with sidebar and workspace switcher"
```

---

### Task 15: Workspace Dashboard

**Files:**
- Create: `src/app/(app)/w/[slug]/page.tsx`

- [ ] **Step 1: Create `src/app/(app)/w/[slug]/page.tsx`**

```tsx
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';

interface Project { id: string; name: string; _count: { tasks: number } }

export default async function WorkspacePage({ params }: { params: { slug: string } }) {
  const token = cookies().get('accessToken')?.value;
  if (!token) redirect('/login');

  const res = await fetch(`http://localhost:3000/api/v1/workspaces/${params.slug}/projects`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) redirect('/login');
  const { data: projects }: { data: Project[] } = await res.json();

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Projects</h1>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map(p => (
          <Link key={p.id} href={`/w/${params.slug}/p/${p.id}`}
            className="border rounded-lg p-4 hover:border-indigo-400 hover:shadow transition-shadow">
            <h2 className="font-semibold">{p.name}</h2>
            <p className="text-sm text-gray-500 mt-1">{p._count.tasks} tasks</p>
          </Link>
        ))}
        {projects.length === 0 && (
          <p className="text-gray-500 col-span-3">No projects yet. Create one from the sidebar.</p>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/\(app\)/w/
git commit -m "feat: add workspace dashboard page"
```

---

### Task 16: Kanban Board

**Files:**
- Create: `src/modules/task/components/TaskCard.tsx`
- Create: `src/modules/task/components/TaskDetailPanel.tsx`
- Create: `src/modules/comment/components/CommentThread.tsx`
- Create: `src/modules/task/components/KanbanBoard.tsx`
- Create: `src/app/(app)/w/[slug]/p/[projId]/page.tsx`

- [ ] **Step 1: Create `src/modules/task/components/TaskCard.tsx`**

```tsx
const PRIORITY_COLOR = { low: 'bg-gray-200 text-gray-700', med: 'bg-yellow-100 text-yellow-800', high: 'bg-red-100 text-red-800' };

interface Task { id: string; title: string; priority: string; assigneeId: string | null; dueDate: string | null; }

export function TaskCard({ task, onClick }: { task: Task; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full text-left bg-white border rounded-lg p-3 shadow-sm hover:shadow transition-shadow">
      <p className="text-sm font-medium">{task.title}</p>
      <div className="flex items-center gap-2 mt-2">
        <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${PRIORITY_COLOR[task.priority as keyof typeof PRIORITY_COLOR]}`}>
          {task.priority}
        </span>
        {task.dueDate && (
          <span className="text-xs text-gray-500">{new Date(task.dueDate).toLocaleDateString()}</span>
        )}
      </div>
    </button>
  );
}
```

- [ ] **Step 2: Create `src/modules/comment/components/CommentThread.tsx`**

```tsx
'use client';
import { useState } from 'react';

interface Comment { id: string; body: string; author: { name: string }; replies: Comment[]; }

interface CommentThreadProps {
  projId: string;
  taskId: string;
  comments: Comment[];
  token: string;
  onCommentAdded: () => void;
}

export function CommentThread({ projId, taskId, comments, token, onCommentAdded }: CommentThreadProps) {
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');

  async function postComment(b: string, parentId?: string) {
    await fetch(`/api/v1/projects/${projId}/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ body: b, parentId }),
    });
    onCommentAdded();
  }

  return (
    <div className="space-y-3">
      {comments.map(c => (
        <div key={c.id} className="border rounded p-3">
          <p className="text-xs font-semibold text-gray-700">{c.author.name}</p>
          <p className="text-sm mt-1">{c.body}</p>
          <button className="text-xs text-indigo-600 mt-1" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Reply</button>
          {replyTo === c.id && (
            <div className="mt-2 flex gap-2">
              <input className="flex-1 border rounded px-2 py-1 text-sm" value={replyBody} onChange={e => setReplyBody(e.target.value)} placeholder="Reply..." />
              <button className="bg-indigo-600 text-white px-3 py-1 rounded text-sm" onClick={async () => { await postComment(replyBody, c.id); setReplyBody(''); setReplyTo(null); }}>Send</button>
            </div>
          )}
          {c.replies.map(r => (
            <div key={r.id} className="ml-4 mt-2 border-l pl-3">
              <p className="text-xs font-semibold text-gray-700">{r.author.name}</p>
              <p className="text-sm">{r.body}</p>
            </div>
          ))}
        </div>
      ))}
      <div className="flex gap-2 mt-3">
        <input className="flex-1 border rounded px-2 py-1 text-sm" value={body} onChange={e => setBody(e.target.value)} placeholder="Add a comment..." />
        <button className="bg-indigo-600 text-white px-3 py-1 rounded text-sm" onClick={async () => { await postComment(body); setBody(''); }}>Send</button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create `src/modules/task/components/TaskDetailPanel.tsx`**

```tsx
'use client';
import { useEffect, useState } from 'react';
import { CommentThread } from '@/modules/comment/components/CommentThread';

const STATUSES = ['todo', 'in_progress', 'in_review', 'done'];
const PRIORITIES = ['low', 'med', 'high'];

interface TaskDetail {
  id: string; title: string; description: string | null; status: string; priority: string;
  assigneeId: string | null; dueDate: string | null;
  comments: any[]; activity: any[];
}

interface Props {
  taskId: string;
  projId: string;
  onClose: () => void;
  onUpdate: (t: Partial<TaskDetail>) => void;
}

export function TaskDetailPanel({ taskId, projId, onClose, onUpdate }: Props) {
  const [task, setTask] = useState<TaskDetail | null>(null);
  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') ?? '' : '';

  async function load() {
    const res = await fetch(`/api/v1/projects/${projId}/tasks/${taskId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) { const { data } = await res.json(); setTask(data); }
  }

  useEffect(() => { load(); }, [taskId]);

  async function patch(data: Record<string, unknown>) {
    const res = await fetch(`/api/v1/projects/${projId}/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (res.ok) { const { data: updated } = await res.json(); setTask(t => t ? { ...t, ...updated } : t); onUpdate(updated); }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!task) return null;

  return (
    <div className="fixed inset-0 z-40 flex" onClick={onClose}>
      <div className="flex-1 bg-black/20" />
      <div className="w-[480px] bg-white h-full overflow-y-auto shadow-xl p-6 space-y-4" onClick={e => e.stopPropagation()}>
        <button className="text-gray-400 hover:text-gray-600 text-sm" onClick={onClose}>✕ Close</button>

        <input
          className="w-full text-xl font-bold border-b pb-1 focus:outline-none"
          value={task.title}
          onChange={e => setTask(t => t ? { ...t, title: e.target.value } : t)}
          onBlur={() => patch({ title: task.title })}
        />

        <textarea
          className="w-full border rounded p-2 text-sm resize-none"
          rows={3}
          placeholder="Description..."
          value={task.description ?? ''}
          onChange={e => setTask(t => t ? { ...t, description: e.target.value } : t)}
          onBlur={() => patch({ description: task.description })}
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-500">Status</label>
            <select className="w-full border rounded px-2 py-1 text-sm mt-1" value={task.status}
              onChange={e => { patch({ status: e.target.value }); }}>
              {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Priority</label>
            <select className="w-full border rounded px-2 py-1 text-sm mt-1" value={task.priority}
              onChange={e => patch({ priority: e.target.value })}>
              {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>

        <div>
          <p className="text-xs text-gray-500 font-medium mb-2">Activity</p>
          <div className="space-y-1 text-xs text-gray-600">
            {task.activity.map((a: any) => (
              <p key={a.id}><span className="font-medium">{a.actor.name}</span> — {a.type.replace('_', ' ')}</p>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs text-gray-500 font-medium mb-2">Comments</p>
          <CommentThread projId={projId} taskId={taskId} comments={task.comments} token={token} onCommentAdded={load} />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create `src/modules/task/components/KanbanBoard.tsx`**

```tsx
'use client';
import { useState } from 'react';
import { TaskCard } from './TaskCard';
import { TaskDetailPanel } from './TaskDetailPanel';

const COLUMNS = [
  { status: 'todo', label: 'Todo' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'in_review', label: 'In Review' },
  { status: 'done', label: 'Done' },
] as const;

interface Task { id: string; title: string; status: string; priority: string; assigneeId: string | null; dueDate: string | null; }

export function KanbanBoard({ initialTasks, projId }: { initialTasks: Task[]; projId: string }) {
  const [tasks, setTasks] = useState(initialTasks);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div className="flex gap-4 p-6 overflow-x-auto h-full">
      {COLUMNS.map(col => (
        <div key={col.status} className="shrink-0 w-72">
          <h3 className="text-xs font-semibold uppercase text-gray-500 mb-3">{col.label}
            <span className="ml-2 text-gray-400">{tasks.filter(t => t.status === col.status).length}</span>
          </h3>
          <div className="space-y-2">
            {tasks.filter(t => t.status === col.status).map(t => (
              <TaskCard key={t.id} task={t} onClick={() => setSelectedId(t.id)} />
            ))}
          </div>
        </div>
      ))}
      {selectedId && (
        <TaskDetailPanel
          taskId={selectedId}
          projId={projId}
          onClose={() => setSelectedId(null)}
          onUpdate={updated => setTasks(prev => prev.map(t => t.id === selectedId ? { ...t, ...updated } : t))}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 5: Create `src/app/(app)/w/[slug]/p/[projId]/page.tsx`**

```tsx
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { KanbanBoard } from '@/modules/task/components/KanbanBoard';

export default async function BoardPage({ params }: { params: { slug: string; projId: string } }) {
  const token = cookies().get('accessToken')?.value;
  if (!token) redirect('/login');

  const res = await fetch(`http://localhost:3000/api/v1/projects/${params.projId}/tasks`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) redirect(`/w/${params.slug}`);
  const { data: tasks } = await res.json();

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4 border-b">
        <h1 className="text-lg font-semibold">Board</h1>
      </div>
      <KanbanBoard initialTasks={tasks} projId={params.projId} />
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add src/modules/task/components/ src/modules/comment/components/ src/app/\(app\)/w/
git commit -m "feat: add kanban board with task cards and detail panel"
```

---

### Task 17: Token Cookie Sync

The SSR layout reads the access token from a cookie, but client login stores it in localStorage. Add a small client utility that syncs the token to a cookie after login.

**Files:**
- Modify: `src/app/(auth)/login/page.tsx`
- Modify: `src/app/(auth)/signup/page.tsx`

- [ ] **Step 1: Update login redirect to set cookie**

In `src/app/(auth)/login/page.tsx`, replace the `handleSubmit` success block:

```ts
// replace:
localStorage.setItem('accessToken', json.data.accessToken);
localStorage.setItem('refreshToken', json.data.refreshToken);
router.push('/');

// with:
localStorage.setItem('accessToken', json.data.accessToken);
localStorage.setItem('refreshToken', json.data.refreshToken);
document.cookie = `accessToken=${json.data.accessToken}; path=/; max-age=900; SameSite=Lax`;
router.push('/');
```

- [ ] **Step 2: Same update in signup page**

In `src/app/(auth)/signup/page.tsx`, same replacement in `handleSubmit`:

```ts
localStorage.setItem('accessToken', json.data.accessToken);
localStorage.setItem('refreshToken', json.data.refreshToken);
document.cookie = `accessToken=${json.data.accessToken}; path=/; max-age=900; SameSite=Lax`;
router.push('/');
```

- [ ] **Step 3: Commit**

```bash
git add src/app/\(auth\)/
git commit -m "feat: sync access token to cookie for SSR"
```

---

### Task 18: README + SECURITY.md

**Files:**
- Create: `README.md`
- Create: `SECURITY.md`

- [ ] **Step 1: Create `README.md`**

````md
# Linear-lite

A lightweight project tracker.

## Quick Start

```bash
docker-compose up -d        # start Postgres
pnpm install
pnpm prisma migrate deploy  # run migrations
pnpm dev                    # start dev server at http://localhost:3000
```

## One-liner boot

```bash
docker-compose up && pnpm install && pnpm prisma migrate deploy && pnpm dev
```

## Environment

Copy `.env` and adjust as needed:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Postgres connection string |
| `JWT_ACCESS_SECRET` | Secret for signing 15-minute access tokens |
| `JWT_REFRESH_SECRET` | Secret for signing 30-day refresh tokens |

## Tests

```bash
pnpm test          # unit tests (Vitest)
pnpm test:e2e      # E2E tests (Playwright) — requires running server
```

## Stack

Next.js 14 App Router · TypeScript · Prisma · Postgres · Tailwind · jose · Zod · pg-boss · Vitest · Playwright
````

- [ ] **Step 2: Create `SECURITY.md`**

````md
# Security: Tenant Isolation

## How It Works

All workspace-scoped resources are protected by two layers:

### Layer 1 — Auth Middleware (`src/middleware.ts`)

Every request to `/api/v1/*` (except public auth routes) must carry a valid JWT in the `Authorization: Bearer <token>` header. The middleware:
1. Verifies the token using `jose` and the `JWT_ACCESS_SECRET`
2. Rejects invalid/expired tokens with `401 unauthorized`
3. Forwards the verified `userId` via the `x-user-id` request header

### Layer 2 — Tenant Context (`src/lib/auth-context.ts`)

Every workspace-scoped route calls `getTenantContext(req, slug)` which:
1. Reads `userId` from the verified `x-user-id` header
2. Queries `WorkspaceMember` for a row matching `(userId, workspace.slug)`
3. Returns `403 forbidden` if no membership row exists
4. Attaches `{ workspaceId, role }` to the context passed into service functions

### Layer 3 — Ownership Checks (service layer)

Service functions that access projects or tasks verify that the resource's `workspaceId` matches the context's `workspaceId`. Cross-workspace access returns `403 forbidden` even when the requester is authenticated.

## What This Prevents

- **Cross-tenant reads:** User in Workspace A cannot read tasks in Workspace B, even by guessing IDs
- **Cross-tenant writes:** Same isolation for PATCH and DELETE
- **Unauthenticated access:** All non-auth routes require a valid JWT
- **Privilege escalation:** Role checks are enforced in the service layer for every mutating action

## Token Lifecycle

- Access tokens: 15-minute expiry, HS256 signed
- Refresh tokens: 30-day sliding window, stored in the database; each refresh invalidates the previous token
- Refresh tokens are deleted on logout
````

- [ ] **Step 3: Commit**

```bash
git add README.md SECURITY.md
git commit -m "docs: add README with setup + SECURITY.md with tenant isolation notes"
```

---

### Task 19: Playwright E2E

**Files:**
- Create: `playwright.config.ts`
- Create: `e2e/auth.spec.ts`

- [ ] **Step 1: Create `playwright.config.ts`**

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
  },
});
```

- [ ] **Step 2: Create `e2e/auth.spec.ts`**

```ts
import { test, expect } from '@playwright/test';

const ts = Date.now();
const email = `e2e-${ts}@test.com`;
const password = 'password123';
const name = `E2E User ${ts}`;

test('signup → auto redirect to workspace', async ({ page }) => {
  await page.goto('/signup');
  await page.fill('input[placeholder="Name"]', name);
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(/\/w\/|\/login/, { timeout: 10000 });
});

test('login with valid credentials', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await expect(page).not.toHaveURL('/login', { timeout: 10000 });
});

test('login with bad credentials shows error', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', 'wrongpassword');
  await page.click('button[type="submit"]');
  await expect(page.locator('p.text-red-600')).toBeVisible();
});
```

- [ ] **Step 3: Install Playwright browsers**

```bash
pnpm exec playwright install chromium
```

- [ ] **Step 4: Commit**

```bash
git add playwright.config.ts e2e/
git commit -m "test: add Playwright E2E auth flow"
```

---

### Task 20: Final Verification

- [ ] **Step 1: Run unit tests**

```bash
pnpm test
```

Expected: 17 tests PASS.

- [ ] **Step 2: Verify build**

```bash
pnpm build
```

Expected: build completes without TypeScript errors.

- [ ] **Step 3: Boot via one-liner**

```bash
docker-compose up -d && pnpm install && pnpm prisma migrate deploy && pnpm dev
```

Expected: server starts at http://localhost:3000, DB migrations applied.

- [ ] **Step 4: Run E2E tests**

```bash
pnpm test:e2e
```

Expected: 3 E2E tests PASS.

- [ ] **Step 5: Final commit if any fixes applied**

```bash
git add -A && git commit -m "fix: final verification fixes"
```
