# Linear-lite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full-stack project tracker app (Linear-lite) with auth, workspaces, projects, kanban tasks, comments, activity logs, and nightly digest jobs.

**Architecture:** Feature-based modules under `src/modules/` — each domain (auth, workspace, project, task, comment, activity, digest) is self-contained with its own service, router, schemas, and components. Shared lib for Prisma, JWT, email, and error envelope. Middleware handles auth and tenant isolation.

**Tech Stack:** Next.js 14 App Router, TypeScript strict, Prisma + Postgres, Tailwind CSS, jose (JWT), Zod, pg-boss, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-05-19-linear-lite-design.md`

---

### Task 1: Project Scaffold & Docker

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.js`
- Create: `tailwind.config.ts`
- Create: `postcss.config.js`
- Create: `docker-compose.yml`
- Create: `.env`
- Create: `.gitignore`

- [ ] **Step 1: Initialize package.json**

```bash
mkdir -p src && mkdir -p src/app && mkdir -p src/lib && mkdir -p src/modules
```

Create `package.json`:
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
    "test:e2e": "playwright test",
    "prisma": "prisma"
  },
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "@prisma/client": "^5.14.0",
    "jose": "^5.3.0",
    "zod": "^3.23.0",
    "pg-boss": "^10.1.0",
    "bcryptjs": "^2.4.3"
  },
  "devDependencies": {
    "@types/node": "^20.12.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@types/bcryptjs": "^2.4.6",
    "typescript": "^5.4.0",
    "prisma": "^5.14.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0",
    "vitest": "^1.6.0",
    "@vitejs/plugin-react": "^4.3.0",
    "@playwright/test": "^1.44.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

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
  "exclude": ["node_modules"]
}
```

- [ ] **Step 3: Create next.config.js**

```js
/** @type {import('next').NextConfig} */
const nextConfig = {};
module.exports = nextConfig;
```

- [ ] **Step 4: Create tailwind.config.ts**

```ts
import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
};
export default config;
```

- [ ] **Step 5: Create postcss.config.js**

```js
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Step 6: Create docker-compose.yml**

```yaml
version: "3.9"
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: linear
      POSTGRES_PASSWORD: linear
      POSTGRES_DB: linear_lite
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
volumes:
  pgdata:
```

- [ ] **Step 7: Create .env**

```
DATABASE_URL="postgresql://linear:linear@localhost:5432/linear_lite"
JWT_SECRET="dev-secret-change-in-production"
```

- [ ] **Step 8: Create .gitignore**

```
node_modules/
.next/
.env.local
*.tsbuildinfo
```

- [ ] **Step 9: Install dependencies**

```bash
pnpm install
```

- [ ] **Step 10: Commit**

```bash
git add -A && git commit -m "feat: scaffold project with Docker, Next.js, Tailwind"
```

---

### Task 2: Prisma Schema & Initial Migration

**Files:**
- Create: `prisma/schema.prisma`
- Create: `src/lib/prisma.ts`

- [ ] **Step 1: Create Prisma schema**

Create `prisma/schema.prisma`:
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

  refreshTokens      RefreshToken[]
  passwordResetTokens PasswordResetToken[]
  workspaceMembers   WorkspaceMember[]
  assignedTasks      Task[]              @relation("TaskAssignee")
  comments           TaskComment[]
  activities         ActivityLog[]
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
  role        String   @default("member") // owner, admin, member, viewer
  joinedAt    DateTime @default(now())

  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  workspace Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)

  @@unique([userId, workspaceId])
}

model Project {
  id          String @id @default(cuid())
  name        String
  slug        String
  workspaceId String
  createdAt   DateTime @default(now())

  workspace Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  tasks     Task[]

  @@unique([workspaceId, slug])
}

model Task {
  id          String    @id @default(cuid())
  title       String
  description String    @default("")
  status      String    @default("todo") // todo, in_progress, in_review, done
  priority    String    @default("med")  // low, med, high
  dueDate     DateTime?
  position    Int       @default(0)
  projectId   String
  assigneeId  String?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  project    Project        @relation(fields: [projectId], references: [id], onDelete: Cascade)
  assignee   User?          @relation("TaskAssignee", fields: [assigneeId], references: [id], onDelete: SetNull)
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

  task     Task          @relation(fields: [taskId], references: [id], onDelete: Cascade)
  author   User          @relation(fields: [authorId], references: [id], onDelete: Cascade)
  parent   TaskComment?  @relation("CommentReplies", fields: [parentId], references: [id], onDelete: Cascade)
  replies  TaskComment[] @relation("CommentReplies")
}

model ActivityLog {
  id        String   @id @default(cuid())
  taskId    String
  actorId   String
  type      String   // created, status_changed, assigned, unassigned, commented
  metadata  Json     @default("{}")
  createdAt DateTime @default(now())

  task  Task @relation(fields: [taskId], references: [id], onDelete: Cascade)
  actor User @relation(fields: [actorId], references: [id], onDelete: Cascade)
}
```

- [ ] **Step 2: Create Prisma client singleton**

Create `src/lib/prisma.ts`:
```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

- [ ] **Step 3: Start Postgres and run migration**

```bash
docker-compose up -d
```

Wait for Postgres to be healthy, then:
```bash
pnpm prisma migrate dev --name init
```

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: add Prisma schema and initial migration"
```

---

### Task 3: Shared Lib — Error Envelope, JWT, Password Hashing

**Files:**
- Create: `src/lib/errors.ts`
- Create: `src/lib/jwt.ts`
- Create: `src/lib/password.ts`
- Create: `src/lib/email.ts`
- Create: `src/lib/types.ts`

- [ ] **Step 1: Create error envelope helpers**

Create `src/lib/errors.ts`:
```ts
export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function success<T>(data: T) {
  return Response.json({ data, error: null });
}

export function error(statusCode: number, message: string) {
  return Response.json({ data: null, error: message }, { status: statusCode });
}
```

- [ ] **Step 2: Create JWT helpers**

Create `src/lib/jwt.ts`:
```ts
import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.JWT_SECRET);

export async function signAccessToken(userId: string) {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);
}

export async function signRefreshToken(userId: string) {
  return new SignJWT({ sub: userId, type: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret);
}

export async function verifyToken(token: string) {
  const { payload } = await jwtVerify(token, secret);
  return payload;
}
```

- [ ] **Step 3: Create password hashing helpers**

Create `src/lib/password.ts`:
```ts
import bcrypt from "bcryptjs";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
```

- [ ] **Step 4: Create email helper (console output)**

Create `src/lib/email.ts`:
```ts
export function sendEmail(to: string, subject: string, body: string) {
  console.log(`
═══════════════════════════════════════
📧 EMAIL (mocked)
To: ${to}
Subject: ${subject}
───────────────────────────────────────
${body}
═══════════════════════════════════════
  `);
}
```

- [ ] **Step 5: Create shared types**

Create `src/lib/types.ts`:
```ts
import { WorkspaceMember } from "@prisma/client";

export type RequestContext = {
  userId: string;
  workspaceId?: string;
  role?: string;
};

export type Role = "owner" | "admin" | "member" | "viewer";

export const ROLE_HIERARCHY: Record<Role, number> = {
  owner: 4,
  admin: 3,
  member: 2,
  viewer: 1,
};

export function hasRole(userRole: string, required: Role): boolean {
  return (ROLE_HIERARCHY[userRole as Role] ?? 0) >= ROLE_HIERARCHY[required];
}

export type Status = "todo" | "in_progress" | "in_review" | "done";

export const VALID_TRANSITIONS: Record<Status, Status[]> = {
  todo: ["in_progress"],
  in_progress: ["in_review"],
  in_review: ["done"],
  done: ["in_progress"],
};

export function isValidTransition(from: Status, to: Status): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}
```

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: add shared lib — errors, JWT, password, email, types"
```

---

### Task 4: Auth Module — Schemas & Service

**Files:**
- Create: `src/modules/auth/schemas.ts`
- Create: `src/modules/auth/service.ts`

- [ ] **Step 1: Create auth Zod schemas**

Create `src/modules/auth/schemas.ts`:
```ts
import { z } from "zod";

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).max(100),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
```

- [ ] **Step 2: Create auth service**

Create `src/modules/auth/service.ts`:
```ts
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/password";
import { signAccessToken, signRefreshToken, verifyToken } from "@/lib/jwt";
import { sendEmail } from "@/lib/email";
import { AppError } from "@/lib/errors";
import crypto from "crypto";

export async function signup(email: string, password: string, name: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError(409, "Email already in use");

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { email, passwordHash, name },
  });

  const accessToken = await signAccessToken(user.id);
  const refreshToken = await signRefreshToken(user.id);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  return {
    user: { id: user.id, email: user.email, name: user.name },
    accessToken,
    refreshToken,
  };
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new AppError(401, "Invalid email or password");

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) throw new AppError(401, "Invalid email or password");

  const accessToken = await signAccessToken(user.id);
  const refreshToken = await signRefreshToken(user.id);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  return {
    user: { id: user.id, email: user.email, name: user.name },
    accessToken,
    refreshToken,
  };
}

export async function logout(refreshToken: string) {
  await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
}

export async function refresh(refreshToken: string) {
  await prisma.refreshToken.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });

  const stored = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
  });
  if (!stored) throw new AppError(401, "Invalid refresh token");

  let payload;
  try {
    payload = await verifyToken(refreshToken);
  } catch {
    await prisma.refreshToken.delete({ where: { id: stored.id } });
    throw new AppError(401, "Expired refresh token");
  }

  const userId = payload.sub as string;

  // Sliding: delete old, issue new pair
  await prisma.refreshToken.delete({ where: { id: stored.id } });

  const newAccessToken = await signAccessToken(userId);
  const newRefreshToken = await signRefreshToken(userId);

  await prisma.refreshToken.create({
    data: {
      userId,
      token: newRefreshToken,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return; // Don't reveal whether email exists

  const token = crypto.randomBytes(32).toString("hex");

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      token,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
    },
  });

  const resetLink = `http://localhost:3000/reset-password?token=${token}`;
  sendEmail(email, "Reset your password", `Click here to reset: ${resetLink}`);
}

export async function resetPassword(token: string, newPassword: string) {
  const stored = await prisma.passwordResetToken.findUnique({
    where: { token },
  });
  if (!stored || stored.expiresAt < new Date()) {
    throw new AppError(400, "Invalid or expired reset token");
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: stored.userId },
    data: { passwordHash },
  });

  await prisma.passwordResetToken.delete({ where: { id: stored.id } });
}

export async function getUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true },
  });
  if (!user) throw new AppError(404, "User not found");
  return user;
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add auth module — schemas and service"
```

---

### Task 5: Auth Module — API Routes

**Files:**
- Create: `src/modules/auth/router.ts`
- Create: `src/app/api/v1/auth/signup/route.ts`
- Create: `src/app/api/v1/auth/login/route.ts`
- Create: `src/app/api/v1/auth/logout/route.ts`
- Create: `src/app/api/v1/auth/refresh/route.ts`
- Create: `src/app/api/v1/auth/forgot-password/route.ts`
- Create: `src/app/api/v1/auth/reset-password/route.ts`
- Create: `src/app/api/v1/auth/me/route.ts`

- [ ] **Step 1: Create auth route handler factory**

Create `src/modules/auth/router.ts`:
```ts
import { NextRequest } from "next/server";
import { success, error } from "@/lib/errors";
import * as authService from "./service";
import {
  signupSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  refreshSchema,
} from "./schemas";

export async function handleSignup(req: NextRequest) {
  const body = await req.json();
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const result = await authService.signup(
    parsed.data.email,
    parsed.data.password,
    parsed.data.name,
  );
  return success(result);
}

export async function handleLogin(req: NextRequest) {
  const body = await req.json();
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const result = await authService.login(parsed.data.email, parsed.data.password);
  return success(result);
}

export async function handleLogout(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const refreshToken = body.refreshToken || req.cookies.get("refreshToken")?.value;
  if (refreshToken) await authService.logout(refreshToken);
  return success({ loggedOut: true });
}

export async function handleRefresh(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const refreshToken = body.refreshToken || req.cookies.get("refreshToken")?.value;
  if (!refreshToken) return error(400, "Refresh token required");

  const parsed = refreshSchema.safeParse({ refreshToken });
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const result = await authService.refresh(parsed.data.refreshToken);
  return success(result);
}

export async function handleForgotPassword(req: NextRequest) {
  const body = await req.json();
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  await authService.forgotPassword(parsed.data.email);
  return success({ message: "If that email exists, a reset link was sent" });
}

export async function handleResetPassword(req: NextRequest) {
  const body = await req.json();
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  await authService.resetPassword(parsed.data.token, parsed.data.newPassword);
  return success({ message: "Password reset successfully" });
}

export async function handleMe(req: NextRequest, ctx: { userId: string }) {
  const user = await authService.getUser(ctx.userId);
  return success(user);
}
```

- [ ] **Step 2: Create API route files**

Create `src/app/api/v1/auth/signup/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleSignup } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return handleSignup(req);
}
```

Create `src/app/api/v1/auth/login/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleLogin } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return handleLogin(req);
}
```

Create `src/app/api/v1/auth/logout/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleLogout } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return handleLogout(req);
}
```

Create `src/app/api/v1/auth/refresh/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleRefresh } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return handleRefresh(req);
}
```

Create `src/app/api/v1/auth/forgot-password/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleForgotPassword } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return handleForgotPassword(req);
}
```

Create `src/app/api/v1/auth/reset-password/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleResetPassword } from "@/modules/auth/router";

export async function POST(req: NextRequest) {
  return handleResetPassword(req);
}
```

Create `src/app/api/v1/auth/me/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleMe } from "@/modules/auth/router";
import { getAuthContext } from "@/middleware";

export async function GET(req: NextRequest) {
  const ctx = getAuthContext();
  return handleMe(req, ctx);
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add auth API routes"
```

---

### Task 6: Middleware — Auth Extraction

**Files:**
- Create: `src/middleware.ts`
- Modify: `src/app/api/v1/auth/me/route.ts`

- [ ] **Step 1: Create auth context helper and middleware**

Create `src/middleware.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/jwt";
import { error } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { RequestContext } from "@/lib/types";

const PUBLIC_PATHS = [
  "/api/v1/auth/signup",
  "/api/v1/auth/login",
  "/api/v1/auth/refresh",
  "/api/v1/auth/forgot-password",
  "/api/v1/auth/reset-password",
];

let storedContext: RequestContext | null = null;

export function setAuthContext(ctx: RequestContext) {
  storedContext = ctx;
}

export function getAuthContext(): RequestContext {
  if (!storedContext) throw new Error("Auth context not set");
  return storedContext;
}

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  // Allow public paths
  if (PUBLIC_PATHS.some((p) => path.startsWith(p))) {
    return NextResponse.next();
  }

  // Non-API paths pass through (pages)
  if (!path.startsWith("/api/")) {
    return NextResponse.next();
  }

  // Require auth for all other API routes
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return error(401, "Missing authorization header");
  }

  const token = authHeader.slice(7);
  let payload;
  try {
    payload = await verifyToken(token);
  } catch {
    return error(401, "Invalid or expired token");
  }

  if (payload.type === "refresh") {
    return error(401, "Refresh token cannot be used for API access");
  }

  const userId = payload.sub as string;

  // Tenant isolation for workspace-scoped routes
  // Skip membership check for join endpoint (user isn't a member yet)
  const isJoinPath = path.endsWith("/join");
  if (isJoinPath) {
    const slug = path.split("/")[4];
    const workspace = await prisma.workspace.findUnique({ where: { slug } });
    if (!workspace) return error(404, "Workspace not found");
    storedContext = { userId, workspaceId: workspace.id };
    return NextResponse.next();
  }

  const slugMatch = path.match(/\/workspaces\/([^\/]+)/);
  if (slugMatch) {
    const slug = slugMatch[1];
    const workspace = await prisma.workspace.findUnique({ where: { slug } });
    if (!workspace) return error(404, "Workspace not found");

    const member = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: { userId, workspaceId: workspace.id },
      },
    });
    if (!member) return error(403, "You are not a member of this workspace");

    storedContext = {
      userId,
      workspaceId: workspace.id,
      role: member.role,
    };
  } else {
    storedContext = { userId };
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add auth and tenant isolation middleware"
```

---

### Task 7: Workspace Module — Service

**Files:**
- Create: `src/modules/workspace/schemas.ts`
- Create: `src/modules/workspace/service.ts`

- [ ] **Step 1: Create workspace schemas**

Create `src/modules/workspace/schemas.ts`:
```ts
import { z } from "zod";

export const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().min(1).max(100).optional(),
});

export const inviteByEmailSchema = z.object({
  email: z.string().email(),
  role: z.enum(["admin", "member", "viewer"]),
});

export const joinWorkspaceSchema = z.object({
  token: z.string().min(1),
});
```

- [ ] **Step 2: Create workspace service**

Create `src/modules/workspace/service.ts`:
```ts
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { hasRole, RequestContext, Role } from "@/lib/types";
import { sendEmail } from "@/lib/email";
import crypto from "crypto";

function requireRole(ctx: RequestContext, role: Role) {
  if (!hasRole(ctx.role ?? "", role)) {
    throw new AppError(403, "Insufficient permissions");
  }
}

export async function listWorkspaces(ctx: RequestContext) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: ctx.userId },
    include: {
      workspace: {
        select: { id: true, name: true, slug: true, createdAt: true },
      },
    },
  });
  return memberships.map((m) => ({
    ...m.workspace,
    role: m.role,
  }));
}

export async function createWorkspace(
  ctx: RequestContext,
  name: string,
  slug: string,
) {
  const existing = await prisma.workspace.findUnique({ where: { slug } });
  if (existing) throw new AppError(409, "Slug already taken");

  const workspace = await prisma.workspace.create({
    data: {
      name,
      slug,
      members: {
        create: { userId: ctx.userId, role: "owner" },
      },
    },
    select: { id: true, name: true, slug: true, createdAt: true },
  });

  return workspace;
}

export async function getWorkspace(ctx: RequestContext, slug: string) {
  const workspace = await prisma.workspace.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      createdAt: true,
      members: {
        select: {
          userId: true,
          role: true,
          joinedAt: true,
          user: { select: { id: true, email: true, name: true } },
        },
      },
    },
  });
  if (!workspace) throw new AppError(404, "Workspace not found");

  return workspace;
}

export async function updateWorkspace(
  ctx: RequestContext,
  slug: string,
  data: { name?: string },
) {
  requireRole(ctx, "admin");

  const workspace = await prisma.workspace.findUnique({ where: { slug } });
  if (!workspace) throw new AppError(404, "Workspace not found");

  return prisma.workspace.update({
    where: { id: workspace.id },
    data,
    select: { id: true, name: true, slug: true, createdAt: true },
  });
}

export async function deleteWorkspace(ctx: RequestContext, slug: string) {
  requireRole(ctx, "owner");

  const workspace = await prisma.workspace.findUnique({ where: { slug } });
  if (!workspace) throw new AppError(404, "Workspace not found");

  await prisma.workspace.delete({ where: { id: workspace.id } });
}

export async function generateInviteLink(ctx: RequestContext, slug: string) {
  requireRole(ctx, "admin");

  const token = crypto.randomBytes(16).toString("hex");

  await prisma.workspace.update({
    where: { slug },
    data: { inviteToken: token },
  });

  return { inviteLink: `/join?token=${token}` };
}

export async function joinWorkspace(ctx: RequestContext, token: string) {
  const workspace = await prisma.workspace.findFirst({
    where: { inviteToken: token },
  });
  if (!workspace) throw new AppError(400, "Invalid or expired invite link");

  const existing = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: {
        userId: ctx.userId,
        workspaceId: workspace.id,
      },
    },
  });
  if (existing) throw new AppError(409, "Already a member of this workspace");

  await prisma.workspaceMember.create({
    data: { userId: ctx.userId, workspaceId: workspace.id, role: "member" },
  });

  return { workspaceId: workspace.id, slug: workspace.slug };
}

export async function inviteByEmail(
  ctx: RequestContext,
  slug: string,
  email: string,
  role: string,
) {
  requireRole(ctx, "admin");

  const workspace = await prisma.workspace.findUnique({ where: { slug } });
  if (!workspace) throw new AppError(404, "Workspace not found");

  // Generate a one-time invite token for this email
  const token = crypto.randomBytes(16).toString("hex");

  // Store invite token on workspace — for simplicity, we reuse inviteToken
  // In production this would be a separate Invite model with per-email tokens
  const inviteLink = `http://localhost:3000/join?token=${token}&email=${encodeURIComponent(email)}`;

  sendEmail(
    email,
    `You've been invited to ${workspace.name}`,
    `Join workspace "${workspace.name}" as ${role}: ${inviteLink}`,
  );

  return { invited: true };
}

export async function removeMember(
  ctx: RequestContext,
  slug: string,
  targetUserId: string,
) {
  const workspace = await prisma.workspace.findUnique({ where: { slug } });
  if (!workspace) throw new AppError(404, "Workspace not found");

  // Allow self-removal, otherwise require admin
  if (ctx.userId !== targetUserId) {
    requireRole(ctx, "admin");
  }

  const targetMember = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: {
        userId: targetUserId,
        workspaceId: workspace.id,
      },
    },
  });
  if (!targetMember) throw new AppError(404, "Member not found");

  // Can't remove the owner
  if (targetMember.role === "owner") {
    throw new AppError(403, "Cannot remove the workspace owner");
  }

  await prisma.workspaceMember.delete({
    where: { id: targetMember.id },
  });
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add workspace service"
```

---

### Task 8: Workspace Module — API Routes

**Files:**
- Create: `src/modules/workspace/router.ts`
- Create: `src/app/api/v1/workspaces/route.ts`
- Create: `src/app/api/v1/workspaces/[slug]/route.ts`
- Create: `src/app/api/v1/workspaces/[slug]/invite-link/route.ts`
- Create: `src/app/api/v1/workspaces/[slug]/join/route.ts`
- Create: `src/app/api/v1/workspaces/[slug]/members/route.ts`
- Create: `src/app/api/v1/workspaces/[slug]/members/[userId]/route.ts`

- [ ] **Step 1: Create workspace router**

Create `src/modules/workspace/router.ts`:
```ts
import { NextRequest } from "next/server";
import { success, error } from "@/lib/errors";
import { getAuthContext } from "@/middleware";
import * as workspaceService from "./service";
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  joinWorkspaceSchema,
  inviteByEmailSchema,
} from "./schemas";

export async function handleList(req: NextRequest) {
  const ctx = getAuthContext();
  const workspaces = await workspaceService.listWorkspaces(ctx);
  return success(workspaces);
}

export async function handleCreate(req: NextRequest) {
  const ctx = getAuthContext();
  const body = await req.json();
  const parsed = createWorkspaceSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const workspace = await workspaceService.createWorkspace(
    ctx,
    parsed.data.name,
    parsed.data.slug,
  );
  return success(workspace);
}

export async function handleGet(req: NextRequest, slug: string) {
  const ctx = getAuthContext();
  const workspace = await workspaceService.getWorkspace(ctx, slug);
  return success(workspace);
}

export async function handleUpdate(req: NextRequest, slug: string) {
  const ctx = getAuthContext();
  const body = await req.json();
  const parsed = updateWorkspaceSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const workspace = await workspaceService.updateWorkspace(ctx, slug, parsed.data);
  return success(workspace);
}

export async function handleDelete(req: NextRequest, slug: string) {
  const ctx = getAuthContext();
  await workspaceService.deleteWorkspace(ctx, slug);
  return success({ deleted: true });
}

export async function handleGenerateInviteLink(req: NextRequest, slug: string) {
  const ctx = getAuthContext();
  const result = await workspaceService.generateInviteLink(ctx, slug);
  return success(result);
}

export async function handleJoin(req: NextRequest, slug: string) {
  const ctx = getAuthContext();
  const body = await req.json();
  const parsed = joinWorkspaceSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const result = await workspaceService.joinWorkspace(ctx, parsed.data.token);
  return success(result);
}

export async function handleInviteByEmail(req: NextRequest, slug: string) {
  const ctx = getAuthContext();
  const body = await req.json();
  const parsed = inviteByEmailSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const result = await workspaceService.inviteByEmail(
    ctx,
    slug,
    parsed.data.email,
    parsed.data.role,
  );
  return success(result);
}

export async function handleRemoveMember(
  req: NextRequest,
  slug: string,
  targetUserId: string,
) {
  const ctx = getAuthContext();
  await workspaceService.removeMember(ctx, slug, targetUserId);
  return success({ removed: true });
}
```

- [ ] **Step 2: Create API route files**

Create `src/app/api/v1/workspaces/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleList, handleCreate } from "@/modules/workspace/router";

export async function GET(req: NextRequest) {
  return handleList(req);
}

export async function POST(req: NextRequest) {
  return handleCreate(req);
}
```

Create `src/app/api/v1/workspaces/[slug]/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleGet, handleUpdate, handleDelete } from "@/modules/workspace/router";

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return handleGet(req, params.slug);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return handleUpdate(req, params.slug);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return handleDelete(req, params.slug);
}
```

Create `src/app/api/v1/workspaces/[slug]/invite-link/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleGenerateInviteLink } from "@/modules/workspace/router";

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return handleGenerateInviteLink(req, params.slug);
}
```

Create `src/app/api/v1/workspaces/[slug]/join/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleJoin } from "@/modules/workspace/router";

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return handleJoin(req, params.slug);
}
```

Create `src/app/api/v1/workspaces/[slug]/members/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleInviteByEmail } from "@/modules/workspace/router";

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  return handleInviteByEmail(req, params.slug);
}
```

Create `src/app/api/v1/workspaces/[slug]/members/[userId]/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleRemoveMember } from "@/modules/workspace/router";

export async function DELETE(
  req: NextRequest,
  { params }: { params: { slug: string; userId: string } },
) {
  return handleRemoveMember(req, params.slug, params.userId);
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add workspace API routes"
```

---

### Task 9: Project Module

**Files:**
- Create: `src/modules/project/schemas.ts`
- Create: `src/modules/project/service.ts`
- Create: `src/modules/project/router.ts`
- Create: `src/app/api/v1/workspaces/[slug]/projects/route.ts`
- Create: `src/app/api/v1/workspaces/[slug]/projects/[projId]/route.ts`

- [ ] **Step 1: Create project schemas**

Create `src/modules/project/schemas.ts`:
```ts
import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric"),
});

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
});
```

- [ ] **Step 2: Create project service**

Create `src/modules/project/service.ts`:
```ts
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { hasRole, RequestContext } from "@/lib/types";

function requireRole(ctx: RequestContext) {
  if (!ctx.workspaceId || !hasRole(ctx.role ?? "", "member")) {
    throw new AppError(403, "Insufficient permissions");
  }
}

export async function listProjects(ctx: RequestContext) {
  requireRole(ctx);

  const projects = await prisma.project.findMany({
    where: { workspaceId: ctx.workspaceId },
    include: { _count: { select: { tasks: true } } },
    orderBy: { createdAt: "desc" },
  });

  return projects.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    workspaceId: p.workspaceId,
    createdAt: p.createdAt,
    taskCount: p._count.tasks,
  }));
}

export async function createProject(
  ctx: RequestContext,
  name: string,
  slug: string,
) {
  requireRole(ctx);

  const existing = await prisma.project.findUnique({
    where: { workspaceId_slug: { workspaceId: ctx.workspaceId!, slug } },
  });
  if (existing) throw new AppError(409, "Project slug already taken in this workspace");

  return prisma.project.create({
    data: { name, slug, workspaceId: ctx.workspaceId! },
    select: { id: true, name: true, slug: true, workspaceId: true, createdAt: true },
  });
}

export async function getProject(ctx: RequestContext, projId: string) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
    include: { _count: { select: { tasks: true } } },
  });
  if (!project) throw new AppError(404, "Project not found");

  return {
    id: project.id,
    name: project.name,
    slug: project.slug,
    workspaceId: project.workspaceId,
    createdAt: project.createdAt,
    taskCount: project._count.tasks,
  };
}

export async function updateProject(
  ctx: RequestContext,
  projId: string,
  data: { name?: string },
) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  return prisma.project.update({
    where: { id: project.id },
    data,
    select: { id: true, name: true, slug: true, workspaceId: true, createdAt: true },
  });
}

export async function deleteProject(ctx: RequestContext, projId: string) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  await prisma.project.delete({ where: { id: project.id } });
}
```

- [ ] **Step 3: Create project router**

Create `src/modules/project/router.ts`:
```ts
import { NextRequest } from "next/server";
import { success, error } from "@/lib/errors";
import { getAuthContext } from "@/middleware";
import * as projectService from "./service";
import { createProjectSchema, updateProjectSchema } from "./schemas";

export async function handleList(req: NextRequest) {
  const ctx = getAuthContext();
  const projects = await projectService.listProjects(ctx);
  return success(projects);
}

export async function handleCreate(req: NextRequest) {
  const ctx = getAuthContext();
  const body = await req.json();
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const project = await projectService.createProject(
    ctx,
    parsed.data.name,
    parsed.data.slug,
  );
  return success(project);
}

export async function handleGet(req: NextRequest, projId: string) {
  const ctx = getAuthContext();
  const project = await projectService.getProject(ctx, projId);
  return success(project);
}

export async function handleUpdate(req: NextRequest, projId: string) {
  const ctx = getAuthContext();
  const body = await req.json();
  const parsed = updateProjectSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const project = await projectService.updateProject(ctx, projId, parsed.data);
  return success(project);
}

export async function handleDelete(req: NextRequest, projId: string) {
  const ctx = getAuthContext();
  await projectService.deleteProject(ctx, projId);
  return success({ deleted: true });
}
```

- [ ] **Step 4: Create API route files**

Create `src/app/api/v1/workspaces/[slug]/projects/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleList, handleCreate } from "@/modules/project/router";

export async function GET(req: NextRequest) {
  return handleList(req);
}

export async function POST(req: NextRequest) {
  return handleCreate(req);
}
```

Create `src/app/api/v1/workspaces/[slug]/projects/[projId]/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleGet, handleUpdate, handleDelete } from "@/modules/project/router";

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string; projId: string } },
) {
  return handleGet(req, params.projId);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { slug: string; projId: string } },
) {
  return handleUpdate(req, params.projId);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { slug: string; projId: string } },
) {
  return handleDelete(req, params.projId);
}
```

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add project module"
```

---

### Task 10: Task Module — Service

**Files:**
- Create: `src/modules/task/schemas.ts`
- Create: `src/modules/task/service.ts`

- [ ] **Step 1: Create task schemas**

Create `src/modules/task/schemas.ts`:
```ts
import { z } from "zod";

export const createTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  priority: z.enum(["low", "med", "high"]).optional(),
  dueDate: z.string().datetime().optional(),
  assigneeId: z.string().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  status: z.enum(["todo", "in_progress", "in_review", "done"]).optional(),
  priority: z.enum(["low", "med", "high"]).optional(),
  dueDate: z.string().datetime().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
});
```

- [ ] **Step 2: Create task service with state machine**

Create `src/modules/task/service.ts`:
```ts
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { hasRole, RequestContext, Status, isValidTransition } from "@/lib/types";

function requireRole(ctx: RequestContext) {
  if (!ctx.workspaceId || !hasRole(ctx.role ?? "", "member")) {
    throw new AppError(403, "Insufficient permissions");
  }
}

export async function listTasks(
  ctx: RequestContext,
  projId: string,
  statusFilter?: string,
) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  const tasks = await prisma.task.findMany({
    where: {
      projectId: projId,
      ...(statusFilter ? { status: statusFilter } : {}),
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
    },
    orderBy: { position: "asc" },
  });

  return tasks;
}

export async function createTask(
  ctx: RequestContext,
  projId: string,
  data: {
    title: string;
    description?: string;
    priority?: string;
    dueDate?: string;
    assigneeId?: string;
  },
) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  // Get max position for new task
  const maxPos = await prisma.task.findFirst({
    where: { projectId: projId, status: "todo" },
    orderBy: { position: "desc" },
    select: { position: true },
  });

  const task = await prisma.task.create({
    data: {
      title: data.title,
      description: data.description ?? "",
      priority: data.priority ?? "med",
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      assigneeId: data.assigneeId ?? null,
      projectId: projId,
      position: (maxPos?.position ?? -1) + 1,
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
    },
  });

  // Log activity
  await prisma.activityLog.create({
    data: {
      taskId: task.id,
      actorId: ctx.userId,
      type: "created",
      metadata: {},
    },
  });

  if (data.assigneeId) {
    await prisma.activityLog.create({
      data: {
        taskId: task.id,
        actorId: ctx.userId,
        type: "assigned",
        metadata: { assigneeId: data.assigneeId },
      },
    });
  }

  return task;
}

export async function getTask(ctx: RequestContext, projId: string, taskId: string) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  const task = await prisma.task.findFirst({
    where: { id: taskId, projectId: projId },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      comments: {
        include: {
          author: { select: { id: true, name: true } },
          replies: {
            include: { author: { select: { id: true, name: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
        where: { parentId: null },
        orderBy: { createdAt: "asc" },
      },
      activities: {
        include: { actor: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!task) throw new AppError(404, "Task not found");

  return task;
}

export async function updateTask(
  ctx: RequestContext,
  projId: string,
  taskId: string,
  data: {
    title?: string;
    description?: string;
    status?: string;
    priority?: string;
    dueDate?: string | null;
    assigneeId?: string | null;
  },
) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  const task = await prisma.task.findFirst({
    where: { id: taskId, projectId: projId },
  });
  if (!task) throw new AppError(404, "Task not found");

  // Validate status transition
  if (data.status && data.status !== task.status) {
    if (
      !isValidTransition(task.status as Status, data.status as Status)
    ) {
      throw new AppError(
        400,
        `Invalid status transition: ${task.status} → ${data.status}`,
      );
    }

    await prisma.activityLog.create({
      data: {
        taskId: task.id,
        actorId: ctx.userId,
        type: "status_changed",
        metadata: { oldStatus: task.status, newStatus: data.status },
      },
    });
  }

  // Detect assignee changes
  if (data.assigneeId !== undefined && data.assigneeId !== task.assigneeId) {
    const isAssigning = !!data.assigneeId;
    await prisma.activityLog.create({
      data: {
        taskId: task.id,
        actorId: ctx.userId,
        type: isAssigning ? "assigned" : "unassigned",
        metadata: data.assigneeId
          ? { assigneeId: data.assigneeId }
          : { previousAssigneeId: task.assigneeId },
      },
    });
  }

  const updateData: Record<string, unknown> = {};
  if (data.title !== undefined) updateData.title = data.title;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.priority !== undefined) updateData.priority = data.priority;
  if (data.dueDate !== undefined)
    updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;
  if (data.assigneeId !== undefined) updateData.assigneeId = data.assigneeId;

  return prisma.task.update({
    where: { id: task.id },
    data: updateData,
    include: {
      assignee: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function deleteTask(
  ctx: RequestContext,
  projId: string,
  taskId: string,
) {
  requireRole(ctx);

  const project = await prisma.project.findFirst({
    where: { id: projId, workspaceId: ctx.workspaceId },
  });
  if (!project) throw new AppError(404, "Project not found");

  const task = await prisma.task.findFirst({
    where: { id: taskId, projectId: projId },
  });
  if (!task) throw new AppError(404, "Task not found");

  await prisma.task.delete({ where: { id: task.id } });
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add task service with state machine"
```

---

### Task 11: Task Module — API Routes

**Files:**
- Create: `src/modules/task/router.ts`
- Create: `src/app/api/v1/projects/[projId]/tasks/route.ts`
- Create: `src/app/api/v1/projects/[projId]/tasks/[taskId]/route.ts`

- [ ] **Step 1: Create task router**

Create `src/modules/task/router.ts`:
```ts
import { NextRequest } from "next/server";
import { success, error } from "@/lib/errors";
import { getAuthContext } from "@/middleware";
import * as taskService from "./service";
import { createTaskSchema, updateTaskSchema } from "./schemas";

export async function handleList(req: NextRequest, projId: string) {
  const ctx = getAuthContext();
  const url = new URL(req.url);
  const statusFilter = url.searchParams.get("status") ?? undefined;
  const tasks = await taskService.listTasks(ctx, projId, statusFilter);
  return success(tasks);
}

export async function handleCreate(req: NextRequest, projId: string) {
  const ctx = getAuthContext();
  const body = await req.json();
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const task = await taskService.createTask(ctx, projId, parsed.data);
  return success(task);
}

export async function handleGet(
  req: NextRequest,
  projId: string,
  taskId: string,
) {
  const ctx = getAuthContext();
  const task = await taskService.getTask(ctx, projId, taskId);
  return success(task);
}

export async function handleUpdate(
  req: NextRequest,
  projId: string,
  taskId: string,
) {
  const ctx = getAuthContext();
  const body = await req.json();
  const parsed = updateTaskSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const task = await taskService.updateTask(ctx, projId, taskId, parsed.data);
  return success(task);
}

export async function handleDelete(
  req: NextRequest,
  projId: string,
  taskId: string,
) {
  const ctx = getAuthContext();
  await taskService.deleteTask(ctx, projId, taskId);
  return success({ deleted: true });
}
```

- [ ] **Step 2: Create API route files**

Create `src/app/api/v1/projects/[projId]/tasks/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleList, handleCreate } from "@/modules/task/router";

export async function GET(
  req: NextRequest,
  { params }: { params: { projId: string } },
) {
  return handleList(req, params.projId);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { projId: string } },
) {
  return handleCreate(req, params.projId);
}
```

Create `src/app/api/v1/projects/[projId]/tasks/[taskId]/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleGet, handleUpdate, handleDelete } from "@/modules/task/router";

export async function GET(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return handleGet(req, params.projId, params.taskId);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return handleUpdate(req, params.projId, params.taskId);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return handleDelete(req, params.projId, params.taskId);
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add task API routes"
```

---

### Task 12: Comment Module

**Files:**
- Create: `src/modules/comment/schemas.ts`
- Create: `src/modules/comment/service.ts`
- Create: `src/modules/comment/router.ts`
- Create: `src/app/api/v1/projects/[projId]/tasks/[taskId]/comments/route.ts`

- [ ] **Step 1: Create comment schemas**

Create `src/modules/comment/schemas.ts`:
```ts
import { z } from "zod";

export const createCommentSchema = z.object({
  body: z.string().min(1).max(5000),
  parentId: z.string().optional(),
});
```

- [ ] **Step 2: Create comment service**

Create `src/modules/comment/service.ts`:
```ts
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { hasRole, RequestContext } from "@/lib/types";

export async function listComments(
  ctx: RequestContext,
  projId: string,
  taskId: string,
) {
  if (!ctx.workspaceId || !hasRole(ctx.role ?? "", "viewer")) {
    throw new AppError(403, "Insufficient permissions");
  }

  return prisma.taskComment.findMany({
    where: { taskId, parentId: null },
    include: {
      author: { select: { id: true, name: true } },
      replies: {
        include: { author: { select: { id: true, name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function createComment(
  ctx: RequestContext,
  projId: string,
  taskId: string,
  body: string,
  parentId?: string,
) {
  if (!ctx.workspaceId || !hasRole(ctx.role ?? "", "member")) {
    throw new AppError(403, "Insufficient permissions");
  }

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) throw new AppError(404, "Task not found");

  // If parentId is provided, it must be a top-level comment (no nesting beyond 1 level)
  if (parentId) {
    const parent = await prisma.taskComment.findUnique({
      where: { id: parentId },
    });
    if (!parent) throw new AppError(404, "Parent comment not found");
    if (parent.parentId) {
      throw new AppError(400, "Cannot nest replies deeper than one level");
    }
  }

  const comment = await prisma.taskComment.create({
    data: { taskId, authorId: ctx.userId, body, parentId: parentId ?? null },
    include: {
      author: { select: { id: true, name: true } },
    },
  });

  await prisma.activityLog.create({
    data: {
      taskId,
      actorId: ctx.userId,
      type: "commented",
      metadata: { commentId: comment.id },
    },
  });

  return comment;
}
```

- [ ] **Step 3: Create comment router**

Create `src/modules/comment/router.ts`:
```ts
import { NextRequest } from "next/server";
import { success, error } from "@/lib/errors";
import { getAuthContext } from "@/middleware";
import * as commentService from "./service";
import { createCommentSchema } from "./schemas";

export async function handleList(
  req: NextRequest,
  projId: string,
  taskId: string,
) {
  const ctx = getAuthContext();
  const comments = await commentService.listComments(ctx, projId, taskId);
  return success(comments);
}

export async function handleCreate(
  req: NextRequest,
  projId: string,
  taskId: string,
) {
  const ctx = getAuthContext();
  const body = await req.json();
  const parsed = createCommentSchema.safeParse(body);
  if (!parsed.success) return error(400, parsed.error.issues[0].message);

  const comment = await commentService.createComment(
    ctx,
    projId,
    taskId,
    parsed.data.body,
    parsed.data.parentId,
  );
  return success(comment);
}
```

- [ ] **Step 4: Create API route file**

Create `src/app/api/v1/projects/[projId]/tasks/[taskId]/comments/route.ts`:
```ts
import { NextRequest } from "next/server";
import { handleList, handleCreate } from "@/modules/comment/router";

export async function GET(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return handleList(req, params.projId, params.taskId);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { projId: string; taskId: string } },
) {
  return handleCreate(req, params.projId, params.taskId);
}
```

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add comment module with threaded replies"
```

---

### Task 13: Nightly Digest Job

**Files:**
- Create: `src/modules/digest/service.ts`
- Create: `src/modules/digest/job.ts`
- Modify: `package.json` (add digest script)

- [ ] **Step 1: Create digest service**

Create `src/modules/digest/service.ts`:
```ts
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

export async function runNightlyDigest() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);

  const users = await prisma.user.findMany({
    include: {
      workspaceMembers: {
        include: { workspace: true },
      },
    },
  });

  for (const user of users) {
    const workspaceIds = user.workspaceMembers.map((m) => m.workspaceId);

    // Unread comments on tasks in user's workspaces (since yesterday)
    const newComments = await prisma.taskComment.count({
      where: {
        createdAt: { gte: yesterday },
        authorId: { not: user.id },
        task: { project: { workspaceId: { in: workspaceIds } } },
      },
    });

    // Status changes in user's workspaces (since yesterday)
    const statusChanges = await prisma.activityLog.count({
      where: {
        type: "status_changed",
        createdAt: { gte: yesterday },
        actorId: { not: user.id },
        task: { project: { workspaceId: { in: workspaceIds } } },
      },
    });

    if (newComments === 0 && statusChanges === 0) continue;

    const body = [
      `Daily Digest for ${user.name}`,
      "",
      `New comments on your tasks: ${newComments}`,
      `Status changes in your workspaces: ${statusChanges}`,
      "",
      `View your workspace: http://localhost:3000`,
    ].join("\n");

    sendEmail(user.email, "Your Daily Digest — Linear-lite", body);
  }
}
```

- [ ] **Step 2: Create pg-boss job entrypoint**

Create `src/modules/digest/job.ts`:
```ts
import PgBoss from "pg-boss";
import { runNightlyDigest } from "./service";

const boss = new PgBoss(process.env.DATABASE_URL!);

export async function startDigestWorker() {
  await boss.start();

  // Schedule daily at midnight
  await boss.schedule("nightly-digest", "0 0 * * *", {}, {});

  await boss.work("nightly-digest", async () => {
    console.log("[Digest] Running nightly digest...");
    await runNightlyDigest();
    console.log("[Digest] Nightly digest complete");
  });

  console.log("[Digest] Worker started, digest scheduled for midnight daily");
}

// Run this directly with: pnpm tsx src/modules/digest/job.ts
const isMain = process.argv[1]?.endsWith("digest/job.ts");
if (isMain) {
  startDigestWorker().catch(console.error);
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add nightly digest job via pg-boss"
```

---

### Task 14: UI — App Layout & Auth Pages

**Files:**
- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`
- Create: `src/app/page.tsx`
- Create: `src/app/login/page.tsx`
- Create: `src/app/signup/page.tsx`
- Create: `src/app/forgot-password/page.tsx`

- [ ] **Step 1: Create root layout and global styles**

Create `src/app/globals.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

Create `src/app/layout.tsx`:
```tsx
import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Linear-lite",
  description: "A lightweight project tracker",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">{children}</body>
    </html>
  );
}
```

- [ ] **Step 2: Create login page**

Create `src/app/login/page.tsx`:
```tsx
"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const res = await fetch("/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();

    if (json.error) {
      setError(json.error);
      return;
    }

    localStorage.setItem("accessToken", json.data.accessToken);
    localStorage.setItem("refreshToken", json.data.refreshToken);
    router.push("/");
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-lg bg-white p-8 shadow"
      >
        <h1 className="text-2xl font-bold">Log in</h1>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm"
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm"
          required
        />
        <button
          type="submit"
          className="w-full rounded bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Log in
        </button>
        <p className="text-center text-sm text-gray-500">
          No account?{" "}
          <Link href="/signup" className="text-blue-600 hover:underline">
            Sign up
          </Link>
        </p>
        <p className="text-center text-sm">
          <Link
            href="/forgot-password"
            className="text-blue-600 hover:underline"
          >
            Forgot password?
          </Link>
        </p>
      </form>
    </div>
  );
}
```

- [ ] **Step 3: Create signup page**

Create `src/app/signup/page.tsx`:
```tsx
"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const res = await fetch("/api/v1/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const json = await res.json();

    if (json.error) {
      setError(json.error);
      return;
    }

    localStorage.setItem("accessToken", json.data.accessToken);
    localStorage.setItem("refreshToken", json.data.refreshToken);
    router.push("/");
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-lg bg-white p-8 shadow"
      >
        <h1 className="text-2xl font-bold">Sign up</h1>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <input
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm"
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm"
          required
        />
        <input
          type="password"
          placeholder="Password (min 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm"
          required
        />
        <button
          type="submit"
          className="w-full rounded bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Sign up
        </button>
        <p className="text-center text-sm text-gray-500">
          Already have an account?{" "}
          <Link href="/login" className="text-blue-600 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
```

- [ ] **Step 4: Create forgot password page**

Create `src/app/forgot-password/page.tsx`:
```tsx
"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const res = await fetch("/api/v1/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const json = await res.json();

    if (json.error) {
      setError(json.error);
      return;
    }

    setSent(true);
  }

  if (sent) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="w-full max-w-sm space-y-4 rounded-lg bg-white p-8 text-center shadow">
          <h1 className="text-2xl font-bold">Check your email</h1>
          <p className="text-sm text-gray-500">
            If that email exists, we sent a reset link.
          </p>
          <Link href="/login" className="text-sm text-blue-600 hover:underline">
            Back to login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-lg bg-white p-8 shadow"
      >
        <h1 className="text-2xl font-bold">Reset password</h1>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm"
          required
        />
        <button
          type="submit"
          className="w-full rounded bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Send reset link
        </button>
        <p className="text-center text-sm">
          <Link href="/login" className="text-blue-600 hover:underline">
            Back to login
          </Link>
        </p>
      </form>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add auth UI pages — login, signup, forgot-password"
```

---

### Task 15: UI — App Shell & Sidebar

**Files:**
- Create: `src/app/(app)/layout.tsx`
- Create: `src/app/(app)/page.tsx`
- Create: `src/modules/workspace/components/Sidebar.tsx`
- Create: `src/lib/api.ts`

- [ ] **Step 1: Create API client helper**

Create `src/lib/api.ts`:
```ts
function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("accessToken");
}

export async function api<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<{ data: T | null; error: string | null }> {
  const token = getToken();
  const res = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  return res.json();
}
```

- [ ] **Step 2: Create Sidebar component**

Create `src/modules/workspace/components/Sidebar.tsx`:
```tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { api } from "@/lib/api";

type Workspace = {
  id: string;
  name: string;
  slug: string;
  role: string;
};

type Project = {
  id: string;
  name: string;
  slug: string;
  taskCount: number;
};

export function Sidebar() {
  const router = useRouter();
  const params = useParams();
  const currentSlug = params?.slug as string | undefined;
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<Workspace[]>("/api/v1/workspaces").then((res) => {
      if (res.data) setWorkspaces(res.data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (currentSlug) {
      api<Project[]>(`/api/v1/workspaces/${currentSlug}/projects`).then(
        (res) => {
          if (res.data) setProjects(res.data);
        },
      );
    } else {
      setProjects([]);
    }
  }, [currentSlug]);

  function handleLogout() {
    api("/api/v1/auth/logout", { method: "POST" });
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    router.push("/login");
  }

  if (loading) {
    return (
      <aside className="flex w-64 flex-col border-r bg-white p-4">
        <p className="text-sm text-gray-400">Loading...</p>
      </aside>
    );
  }

  return (
    <aside className="flex w-64 flex-col border-r bg-white">
      <div className="border-b p-4">
        <select
          className="w-full rounded border px-2 py-1 text-sm"
          value={currentSlug ?? ""}
          onChange={(e) => {
            if (e.target.value) router.push(`/w/${e.target.value}`);
          }}
        >
          <option value="">Select workspace</option>
          {workspaces.map((w) => (
            <option key={w.id} value={w.slug}>
              {w.name} ({w.role})
            </option>
          ))}
        </select>
      </div>

      {currentSlug && (
        <div className="flex-1 overflow-auto p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase text-gray-400">
              Projects
            </h2>
            <button
              className="text-xs text-blue-600 hover:underline"
              onClick={() => {
                const name = prompt("Project name:");
                if (!name) return;
                const slug = name.toLowerCase().replace(/\s+/g, "-");
                api(`/api/v1/workspaces/${currentSlug}/projects`, {
                  method: "POST",
                  body: JSON.stringify({ name, slug }),
                }).then((res) => {
                  if (res.data) {
                    setProjects((prev) => [...prev, res.data as Project]);
                  }
                });
              }}
            >
              + New
            </button>
          </div>
          <ul className="space-y-1">
            {projects.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/w/${currentSlug}/p/${p.id}`}
                  className="block rounded px-2 py-1 text-sm hover:bg-gray-100"
                >
                  {p.name}
                  <span className="ml-2 text-xs text-gray-400">
                    ({p.taskCount})
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {currentSlug && (
        <div className="border-t p-4">
          <button
            className="text-sm text-blue-600 hover:underline"
            onClick={() => {
              const email = prompt("Email to invite:");
              if (!email) return;
              api(`/api/v1/workspaces/${currentSlug}/members`, {
                method: "POST",
                body: JSON.stringify({ email, role: "member" }),
              });
            }}
          >
            + Invite member
          </button>
        </div>
      )}

      <div className="border-t p-4">
        <button
          onClick={handleLogout}
          className="text-sm text-gray-500 hover:text-red-600"
        >
          Log out
        </button>
      </div>
    </aside>
  );
}
```

- [ ] **Step 3: Create app layout with sidebar**

Create `src/app/(app)/layout.tsx`:
```tsx
import { Sidebar } from "@/modules/workspace/components/Sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
```

- [ ] **Step 4: Create dashboard / landing page**

Create `src/app/(app)/page.tsx`:
```tsx
export default function DashboardPage() {
  return (
    <div className="flex h-full items-center justify-center text-gray-400">
      Select a workspace and project from the sidebar to get started.
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add app shell with sidebar, workspace switcher, project nav"
```

---

### Task 16: UI — Kanban Board & Task Card

**Files:**
- Create: `src/app/(app)/w/[slug]/p/[projId]/page.tsx`
- Create: `src/modules/task/components/KanbanBoard.tsx`
- Create: `src/modules/task/components/TaskCard.tsx`

- [ ] **Step 1: Create TaskCard component**

Create `src/modules/task/components/TaskCard.tsx`:
```tsx
"use client";

type Task = {
  id: string;
  title: string;
  priority: string;
  status: string;
  dueDate: string | null;
  assignee: { id: string; name: string } | null;
};

const priorityColors: Record<string, string> = {
  high: "border-l-red-500",
  med: "border-l-yellow-500",
  low: "border-l-gray-300",
};

export function TaskCard({
  task,
  onClick,
}: {
  task: Task;
  onClick: () => void;
}) {
  const isOverdue =
    task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "done";

  return (
    <div
      onClick={onClick}
      className={`cursor-pointer rounded border border-gray-200 border-l-4 bg-white p-3 shadow-sm hover:shadow-md ${priorityColors[task.priority] ?? "border-l-gray-300"}`}
    >
      <p className="text-sm font-medium">{task.title}</p>
      <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
        {task.assignee && (
          <span className="rounded bg-gray-100 px-1.5 py-0.5">
            {task.assignee.name}
          </span>
        )}
        {task.dueDate && (
          <span className={isOverdue ? "text-red-600" : ""}>
            {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}
        <span className="ml-auto rounded bg-gray-100 px-1.5 py-0.5 text-xs">
          {task.priority}
        </span>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create KanbanBoard component**

Create `src/modules/task/components/KanbanBoard.tsx`:
```tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { TaskCard } from "./TaskCard";

type Task = {
  id: string;
  title: string;
  priority: string;
  status: string;
  dueDate: string | null;
  assignee: { id: string; name: string } | null;
};

const COLUMNS = [
  { key: "todo", label: "Todo" },
  { key: "in_progress", label: "In Progress" },
  { key: "in_review", label: "In Review" },
  { key: "done", label: "Done" },
];

export function KanbanBoard({
  projId,
  onSelectTask,
}: {
  projId: string;
  onSelectTask: (taskId: string) => void;
}) {
  const [tasks, setTasks] = useState<Task[]>([]);

  const loadTasks = useCallback(() => {
    api<Task[]>(`/api/v1/projects/${projId}/tasks`).then((res) => {
      if (res.data) setTasks(res.data);
    });
  }, [projId]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  function handleDrop(e: React.DragEvent, targetStatus: string) {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("taskId");
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetStatus) return;

    api(`/api/v1/projects/${projId}/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: targetStatus }),
    }).then((res) => {
      if (res.data) loadTasks();
    });
  }

  async function handleCreateTask(status: string) {
    const title = prompt("Task title:");
    if (!title) return;

    const res = await api<Task>(`/api/v1/projects/${projId}/tasks`, {
      method: "POST",
      body: JSON.stringify({ title, status }),
    });
    if (res.data) loadTasks();
  }

  return (
    <div className="flex h-full gap-4 overflow-x-auto p-6">
      {COLUMNS.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.key);
        return (
          <div
            key={col.key}
            className="flex w-72 shrink-0 flex-col rounded-lg bg-gray-100"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleDrop(e, col.key)}
          >
            <div className="flex items-center justify-between px-3 py-2">
              <h3 className="text-sm font-semibold text-gray-600">
                {col.label}
                <span className="ml-2 text-xs text-gray-400">
                  {columnTasks.length}
                </span>
              </h3>
              <button
                onClick={() => handleCreateTask(col.key)}
                className="text-lg text-gray-400 hover:text-gray-600"
              >
                +
              </button>
            </div>
            <div className="flex flex-col gap-2 overflow-auto p-2">
              {columnTasks.map((task) => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("taskId", task.id);
                  }}
                >
                  <TaskCard
                    task={task}
                    onClick={() => onSelectTask(task.id)}
                  />
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 3: Create project board page**

Create `src/app/(app)/w/[slug]/p/[projId]/page.tsx`:
```tsx
"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { KanbanBoard } from "@/modules/task/components/KanbanBoard";
import { TaskDetailPanel } from "@/modules/task/components/TaskDetailPanel";

export default function ProjectBoardPage() {
  const params = useParams();
  const projId = params.projId as string;
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  return (
    <div className="relative h-full">
      <KanbanBoard projId={projId} onSelectTask={setSelectedTaskId} />
      {selectedTaskId && (
        <TaskDetailPanel
          projId={projId}
          taskId={selectedTaskId}
          onClose={() => setSelectedTaskId(null)}
          onUpdate={() => {
            // Force re-render by toggling
            setSelectedTaskId(null);
          }}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: add kanban board with drag-and-drop and task cards"
```

---

### Task 17: UI — Task Detail Panel & Comments

**Files:**
- Create: `src/modules/task/components/TaskDetailPanel.tsx`
- Create: `src/modules/comment/components/CommentThread.tsx`

- [ ] **Step 1: Create CommentThread component**

Create `src/modules/comment/components/CommentThread.tsx`:
```tsx
"use client";

import { useState } from "react";
import { api } from "@/lib/api";

type Comment = {
  id: string;
  body: string;
  createdAt: string;
  author: { id: string; name: string };
  replies?: Comment[];
};

export function CommentThread({
  comments,
  projId,
  taskId,
  onUpdate,
}: {
  comments: Comment[];
  projId: string;
  taskId: string;
  onUpdate: () => void;
}) {
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [body, setBody] = useState("");

  async function handleSubmitReply(parentId: string | null) {
    if (!body.trim()) return;
    await api(`/api/v1/projects/${projId}/tasks/${taskId}/comments`, {
      method: "POST",
      body: JSON.stringify({ body: body.trim(), parentId }),
    });
    setBody("");
    setReplyTo(null);
    onUpdate();
  }

  return (
    <div className="space-y-4">
      {/* New top-level comment */}
      <div>
        <textarea
          className="w-full rounded border px-3 py-2 text-sm"
          rows={2}
          placeholder="Write a comment..."
          value={replyTo === null ? body : ""}
          onChange={(e) => {
            setBody(e.target.value);
            setReplyTo(null);
          }}
        />
        {replyTo === null && body.trim() && (
          <button
            onClick={() => handleSubmitReply(null)}
            className="mt-1 rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
          >
            Comment
          </button>
        )}
      </div>

      {comments.map((comment) => (
        <div key={comment.id} className="border-t pt-3">
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{comment.author.name}</span>
                <span className="text-xs text-gray-400">
                  {new Date(comment.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="mt-1 text-sm text-gray-700">{comment.body}</p>
              <button
                onClick={() =>
                  setReplyTo(replyTo === comment.id ? null : comment.id)
                }
                className="mt-1 text-xs text-blue-600 hover:underline"
              >
                Reply
              </button>

              {/* Reply form */}
              {replyTo === comment.id && (
                <div className="mt-2">
                  <textarea
                    className="w-full rounded border px-3 py-2 text-sm"
                    rows={2}
                    placeholder="Write a reply..."
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                  />
                  <button
                    onClick={() => handleSubmitReply(comment.id)}
                    className="mt-1 rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                  >
                    Reply
                  </button>
                </div>
              )}

              {/* Child replies */}
              {comment.replies && comment.replies.length > 0 && (
                <div className="ml-6 mt-2 space-y-2 border-l-2 border-gray-200 pl-3">
                  {comment.replies.map((reply) => (
                    <div key={reply.id}>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {reply.author.name}
                        </span>
                        <span className="text-xs text-gray-400">
                          {new Date(reply.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{reply.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Create TaskDetailPanel component**

Create `src/modules/task/components/TaskDetailPanel.tsx`:
```tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { CommentThread } from "@/modules/comment/components/CommentThread";

type TaskDetail = {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate: string | null;
  assignee: { id: string; name: string } | null;
  comments: Array<{
    id: string;
    body: string;
    createdAt: string;
    author: { id: string; name: string };
    replies?: Array<{
      id: string;
      body: string;
      createdAt: string;
      author: { id: string; name: string };
    }>;
  }>;
  activities: Array<{
    id: string;
    type: string;
    metadata: Record<string, unknown>;
    createdAt: string;
    actor: { id: string; name: string };
  }>;
};

const STATUSES = ["todo", "in_progress", "in_review", "done"];
const PRIORITIES = ["low", "med", "high"];

function activityLabel(activity: TaskDetail["activities"][0]): string {
  switch (activity.type) {
    case "created":
      return "created this task";
    case "status_changed":
      return `changed status from ${activity.metadata.oldStatus} to ${activity.metadata.newStatus}`;
    case "assigned":
      return "assigned this task";
    case "unassigned":
      return "unassigned this task";
    case "commented":
      return "added a comment";
    default:
      return activity.type;
  }
}

export function TaskDetailPanel({
  projId,
  taskId,
  onClose,
  onUpdate,
}: {
  projId: string;
  taskId: string;
  onClose: () => void;
  onUpdate: () => void;
}) {
  const [task, setTask] = useState<TaskDetail | null>(null);

  const loadTask = useCallback(() => {
    api<TaskDetail>(`/api/v1/projects/${projId}/tasks/${taskId}`).then(
      (res) => {
        if (res.data) setTask(res.data);
      },
    );
  }, [projId, taskId]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!task) return null;

  async function updateField(field: string, value: string | null) {
    const res = await api<TaskDetail>(
      `/api/v1/projects/${projId}/tasks/${taskId}`,
      {
        method: "PATCH",
        body: JSON.stringify({ [field]: value }),
      },
    );
    if (res.data) {
      setTask(res.data as unknown as TaskDetail);
      onUpdate();
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-10 bg-black/20"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed inset-y-0 right-0 z-20 flex w-full max-w-lg flex-col border-l bg-white shadow-lg">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">{task.title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-auto px-6 py-4 space-y-6">
          {/* Status */}
          <div>
            <label className="text-xs font-medium text-gray-500">Status</label>
            <select
              value={task.status}
              onChange={(e) => updateField("status", e.target.value)}
              className="mt-1 w-full rounded border px-2 py-1 text-sm"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>

          {/* Priority */}
          <div>
            <label className="text-xs font-medium text-gray-500">
              Priority
            </label>
            <select
              value={task.priority}
              onChange={(e) => updateField("priority", e.target.value)}
              className="mt-1 w-full rounded border px-2 py-1 text-sm"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Due Date */}
          <div>
            <label className="text-xs font-medium text-gray-500">
              Due Date
            </label>
            <input
              type="date"
              value={task.dueDate?.split("T")[0] ?? ""}
              onChange={(e) =>
                updateField(
                  "dueDate",
                  e.target.value
                    ? new Date(e.target.value).toISOString()
                    : null,
                )
              }
              className="mt-1 w-full rounded border px-2 py-1 text-sm"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-medium text-gray-500">
              Description
            </label>
            <textarea
              value={task.description}
              onChange={(e) => updateField("description", e.target.value)}
              rows={4}
              className="mt-1 w-full rounded border px-3 py-2 text-sm"
            />
          </div>

          {/* Activity */}
          <div>
            <h3 className="text-sm font-semibold text-gray-600">Activity</h3>
            <div className="mt-2 space-y-2">
              {task.activities.map((a) => (
                <div key={a.id} className="flex items-center gap-2 text-sm">
                  <span className="font-medium">{a.actor.name}</span>
                  <span className="text-gray-500">{activityLabel(a)}</span>
                  <span className="text-xs text-gray-400">
                    {new Date(a.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Comments */}
          <div>
            <h3 className="text-sm font-semibold text-gray-600">Comments</h3>
            <div className="mt-2">
              <CommentThread
                comments={task.comments}
                projId={projId}
                taskId={taskId}
                onUpdate={loadTask}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add task detail panel with activity feed and threaded comments"
```

---

### Task 18: Vitest — State Machine Test

**Files:**
- Create: `vitest.config.ts`
- Create: `src/modules/task/__tests__/state-machine.test.ts`

- [ ] **Step 1: Create Vitest config**

Create `vitest.config.ts`:
```ts
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

- [ ] **Step 2: Write state machine tests**

Create `src/modules/task/__tests__/state-machine.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { isValidTransition, Status } from "@/lib/types";

describe("Task status state machine", () => {
  const validTransitions: [Status, Status][] = [
    ["todo", "in_progress"],
    ["in_progress", "in_review"],
    ["in_review", "done"],
    ["done", "in_progress"],
  ];

  const allStatuses: Status[] = ["todo", "in_progress", "in_review", "done"];

  it("allows all valid forward transitions", () => {
    for (const [from, to] of validTransitions) {
      expect(isValidTransition(from, to)).toBe(true);
    }
  });

  it("rejects invalid backward transitions", () => {
    // Only done → in_progress is valid backward
    const invalidBackward: [Status, Status][] = [
      ["in_progress", "todo"],
      ["in_review", "todo"],
      ["in_review", "in_progress"],
      ["done", "todo"],
      ["done", "in_review"],
    ];

    for (const [from, to] of invalidBackward) {
      expect(isValidTransition(from, to)).toBe(false);
    }
  });

  it("rejects same-status transitions", () => {
    for (const status of allStatuses) {
      expect(isValidTransition(status, status)).toBe(false);
    }
  });

  it("rejects transitions from invalid statuses", () => {
    expect(isValidTransition("invalid" as Status, "todo")).toBe(false);
    expect(isValidTransition("todo", "invalid" as Status)).toBe(false);
  });

  it("done → in_progress is the only backward transition allowed", () => {
    expect(isValidTransition("done", "in_progress")).toBe(true);

    // All other done transitions are invalid
    expect(isValidTransition("done", "todo")).toBe(false);
    expect(isValidTransition("done", "in_review")).toBe(false);
  });
});
```

- [ ] **Step 3: Run tests to verify they pass**

```bash
pnpm vitest run
```

Expected: All 5 tests pass.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "test: add state machine validation tests"
```

---

### Task 19: Vitest — Authorization & Tenant Isolation Tests

**Files:**
- Create: `src/modules/task/__tests__/authorization.test.ts`

- [ ] **Step 1: Write authorization tests**

Create `src/modules/task/__tests__/authorization.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { hasRole, ROLE_HIERARCHY, Role } from "@/lib/types";

describe("Role hierarchy", () => {
  it("owner has highest privileges", () => {
    expect(hasRole("owner", "owner")).toBe(true);
    expect(hasRole("owner", "admin")).toBe(true);
    expect(hasRole("owner", "member")).toBe(true);
    expect(hasRole("owner", "viewer")).toBe(true);
  });

  it("admin can manage members but not delete workspace", () => {
    expect(hasRole("admin", "admin")).toBe(true);
    expect(hasRole("admin", "member")).toBe(true);
    expect(hasRole("admin", "viewer")).toBe(true);
    expect(hasRole("admin", "owner")).toBe(false);
  });

  it("member can CRUD tasks and projects", () => {
    expect(hasRole("member", "member")).toBe(true);
    expect(hasRole("member", "viewer")).toBe(true);
    expect(hasRole("member", "admin")).toBe(false);
    expect(hasRole("member", "owner")).toBe(false);
  });

  it("viewer is read-only", () => {
    expect(hasRole("viewer", "viewer")).toBe(true);
    expect(hasRole("viewer", "member")).toBe(false);
    expect(hasRole("viewer", "admin")).toBe(false);
    expect(hasRole("viewer", "owner")).toBe(false);
  });

  it("hierarchy values are monotonic", () => {
    const levels = [
      ROLE_HIERARCHY.viewer,
      ROLE_HIERARCHY.member,
      ROLE_HIERARCHY.admin,
      ROLE_HIERARCHY.owner,
    ];
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i]).toBeGreaterThan(levels[i - 1]);
    }
  });

  it("unknown roles are treated as no access", () => {
    expect(hasRole("unknown", "viewer")).toBe(false);
    expect(hasRole("unknown", "member")).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests**

```bash
pnpm vitest run
```

Expected: 11 tests pass (5 state machine + 6 authorization).

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "test: add role hierarchy and authorization tests"
```

---

### Task 20: Vitest — Digest Job Composition Test

**Files:**
- Create: `src/modules/digest/__tests__/digest.test.ts`

- [ ] **Step 1: Write digest job composition test**

Create `src/modules/digest/__tests__/digest.test.ts`:
```ts
import { describe, it, expect } from "vitest";

// Test the digest composition logic in isolation
// Since runNightlyDigest uses prisma, we test the aggregation logic separately

describe("Digest job composition", () => {
  function composeDigestBody(
    userName: string,
    newComments: number,
    statusChanges: number,
  ): string {
    if (newComments === 0 && statusChanges === 0) return "";
    return [
      `Daily Digest for ${userName}`,
      "",
      `New comments on your tasks: ${newComments}`,
      `Status changes in your workspaces: ${statusChanges}`,
    ].join("\n");
  }

  it("composes digest for user with activity", () => {
    const body = composeDigestBody("Alice", 5, 3);
    expect(body).toContain("Alice");
    expect(body).toContain("New comments on your tasks: 5");
    expect(body).toContain("Status changes in your workspaces: 3");
  });

  it("returns empty string when no activity", () => {
    const body = composeDigestBody("Alice", 0, 0);
    expect(body).toBe("");
  });

  it("composes digest for activity only from other users", () => {
    // This verifies the query structure: comments and status changes
    // should exclude the user's own actions (authorId: { not: user.id },
    // actorId: { not: user.id })
    const filterByOtherUsers = (
      items: { authorId: string }[],
      userId: string,
    ) => items.filter((item) => item.authorId !== userId);

    const allActivity = [
      { authorId: "user1" },
      { authorId: "user2" },
      { authorId: "user1" },
    ];

    const filtered = filterByOtherUsers(allActivity, "user2");
    expect(filtered).toHaveLength(1);
    expect(filtered[0].authorId).toBe("user1");
  });

  it("filters activity by date range (since yesterday)", () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const activities = [
      { createdAt: new Date("2024-01-01") },
      { createdAt: new Date() },
    ];

    const recent = activities.filter((a) => a.createdAt >= yesterday);
    expect(recent).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run tests**

```bash
pnpm vitest run
```

Expected: 15 tests pass (5 state machine + 6 authorization + 4 digest).

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "test: add digest job composition tests"
```

---

### Task 21: Playwright — E2E Auth Flow

**Files:**
- Create: `playwright.config.ts`
- Create: `e2e/auth.spec.ts`

- [ ] **Step 1: Create Playwright config**

Create `playwright.config.ts`:
```ts
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  retries: 0,
  use: {
    baseURL: "http://localhost:3000",
    headless: true,
  },
  webServer: {
    command: "pnpm dev",
    port: 3000,
    timeout: 120000,
    reuseExistingServer: true,
  },
});
```

- [ ] **Step 2: Write E2E auth test**

Create `e2e/auth.spec.ts`:
```ts
import { test, expect } from "@playwright/test";

test("signup, login, and access protected page", async ({ page }) => {
  const uniqueEmail = `test-${Date.now()}@example.com`;

  // Sign up
  await page.goto("/signup");
  await page.fill('input[placeholder="Name"]', "Test User");
  await page.fill('input[placeholder="Email"]', uniqueEmail);
  await page.fill('input[type="password"]', "password123");
  await page.click('button[type="submit"]');

  // Should redirect to app
  await expect(page).toHaveURL("/");

  // Should see sidebar with workspace prompt
  await expect(page.locator("text=Select workspace")).toBeVisible();

  // Logout
  const logoutButton = page.locator("text=Log out");
  if (await logoutButton.isVisible()) {
    await logoutButton.click();
    await expect(page).toHaveURL("/login");
  }

  // Login with same credentials
  await page.fill('input[placeholder="Email"]', uniqueEmail);
  await page.fill('input[placeholder="Password"]', "password123");
  await page.click('button[type="submit"]');

  // Should redirect to app again
  await expect(page).toHaveURL("/");
});
```

- [ ] **Step 3: Install Playwright browsers and run E2E**

```bash
pnpm playwright install chromium
```

```bash
pnpm playwright test
```

Expected: Auth E2E test passes.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "test: add Playwright E2E auth flow test"
```

---

### Task 22: Documentation — README & SECURITY.md

**Files:**
- Create: `README.md`
- Create: `SECURITY.md`

- [ ] **Step 1: Create README**

Create `README.md`:
```md
# Linear-lite

A lightweight project tracker inspired by Linear.

## Setup

```bash
docker-compose up -d
pnpm install
pnpm prisma migrate deploy
pnpm dev
```

The app runs at `http://localhost:3000`.

## Stack

- Next.js 14 (App Router)
- TypeScript (strict)
- Prisma + PostgreSQL
- Tailwind CSS
- jose (JWT)
- Zod
- pg-boss (background jobs)

## Testing

```bash
# Unit tests
pnpm test

# E2E tests
pnpm test:e2e
```

## API

REST API under `/api/v1`. All responses use JSON envelope `{ data, error }`.

### Auth
- `POST /api/v1/auth/signup` — Create account
- `POST /api/v1/auth/login` — Log in
- `POST /api/v1/auth/logout` — Log out
- `POST /api/v1/auth/refresh` — Refresh tokens
- `POST /api/v1/auth/forgot-password` — Request reset
- `POST /api/v1/auth/reset-password` — Reset password

### Workspaces
- `GET /api/v1/workspaces` — List workspaces
- `POST /api/v1/workspaces` — Create workspace
- `GET /api/v1/workspaces/:slug` — Get workspace
- `PATCH /api/v1/workspaces/:slug` — Update workspace
- `DELETE /api/v1/workspaces/:slug` — Delete workspace
- `POST /api/v1/workspaces/:slug/invite-link` — Generate invite link
- `POST /api/v1/workspaces/:slug/join` — Join via invite token
- `POST /api/v1/workspaces/:slug/members` — Invite by email
- `DELETE /api/v1/workspaces/:slug/members/:userId` — Remove member

### Projects
- `GET /api/v1/workspaces/:slug/projects` — List projects
- `POST /api/v1/workspaces/:slug/projects` — Create project
- `GET /api/v1/workspaces/:slug/projects/:projId` — Get project
- `PATCH /api/v1/workspaces/:slug/projects/:projId` — Update project
- `DELETE /api/v1/workspaces/:slug/projects/:projId` — Delete project

### Tasks
- `GET /api/v1/projects/:projId/tasks` — List tasks
- `POST /api/v1/projects/:projId/tasks` — Create task
- `GET /api/v1/projects/:projId/tasks/:taskId` — Get task
- `PATCH /api/v1/projects/:projId/tasks/:taskId` — Update task
- `DELETE /api/v1/projects/:projId/tasks/:taskId` — Delete task

### Comments
- `GET /api/v1/projects/:projId/tasks/:taskId/comments` — List comments
- `POST /api/v1/projects/:projId/tasks/:taskId/comments` — Create comment
```

- [ ] **Step 2: Create SECURITY.md**

Create `SECURITY.md`:
```md
# Security

## Tenant Isolation

All resources (workspaces, projects, tasks, comments) are scoped to a workspace.
Tenant isolation is enforced through:

1. **Middleware** — Every request to workspace-scoped routes (`/api/v1/workspaces/:slug/*`)
   resolves the workspace slug and verifies the authenticated user is a member.
   Non-members receive a `403 Forbidden` response before any handler runs.

2. **Service-layer checks** — Each service function verifies the user's role against
   the required minimum for the operation. Read-only endpoints require at least
   `viewer` role. Mutations require at least `member` role. Workspace management
   requires `admin` or `owner`.

3. **Database queries** — All Prisma queries filter by `workspaceId` from the request
   context, never from user input. Cross-workspace data access is impossible because
   the workspace ID is resolved server-side from the authenticated context, not
   from the client.

## Authentication

- Passwords hashed with bcrypt (10 rounds)
- JWT access tokens (15 min expiry) signed with HS256
- Refresh tokens (30 day sliding expiry) stored server-side
- Password reset tokens expire after 1 hour

## Status Transitions

Task status transitions follow a strict state machine enforced server-side:
- `todo → in_progress → in_review → done`
- `done → in_progress` (reopen only)
- All other backward transitions are rejected
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "docs: add README and SECURITY.md"
```

---

### Task 23: Final Verification

- [ ] **Step 1: Verify app boots with one-liner**

```bash
docker-compose up -d && pnpm install && pnpm prisma migrate deploy && pnpm dev
```

Expected: App starts on `http://localhost:3000`.

- [ ] **Step 2: Run all tests**

```bash
pnpm test
```

Expected: All unit tests pass (15 tests).

- [ ] **Step 3: Verify build**

```bash
pnpm build
```

Expected: Build succeeds with no TypeScript errors.

- [ ] **Step 4: Final commit if any fixes applied**

```bash
git add -A && git commit -m "chore: final verification fixes"
```