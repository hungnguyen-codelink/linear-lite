import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/errors';
import * as svc from './service';
import { SignupSchema, LoginSchema, RefreshSchema, ForgotPasswordSchema, ResetPasswordSchema } from './schemas';

export async function handleSignup(req: NextRequest) {
  try {
    const b = SignupSchema.parse(await req.json());
    return ok(await svc.signup(b.email, b.password, b.name));
  } catch (e) { return handleError(e); }
}

export async function handleLogin(req: NextRequest) {
  try {
    const b = LoginSchema.parse(await req.json());
    return ok(await svc.login(b.email, b.password));
  } catch (e) { return handleError(e); }
}

export async function handleLogout(req: NextRequest) {
  try {
    const b = RefreshSchema.parse(await req.json());
    await svc.logout(b.refreshToken);
    return ok(null);
  } catch (e) { return handleError(e); }
}

export async function handleRefresh(req: NextRequest) {
  try {
    const b = RefreshSchema.parse(await req.json());
    return ok(await svc.refresh(b.refreshToken));
  } catch (e) { return handleError(e); }
}

export async function handleForgotPassword(req: NextRequest) {
  try {
    const b = ForgotPasswordSchema.parse(await req.json());
    await svc.forgotPassword(b.email);
    return ok(null);
  } catch (e) { return handleError(e); }
}

export async function handleResetPassword(req: NextRequest) {
  try {
    const b = ResetPasswordSchema.parse(await req.json());
    await svc.resetPassword(b.token, b.newPassword);
    return ok(null);
  } catch (e) { return handleError(e); }
}

export async function handleMe(req: NextRequest) {
  try {
    return ok(await svc.getMe(req.headers.get('x-user-id')!));
  } catch (e) { return handleError(e); }
}
