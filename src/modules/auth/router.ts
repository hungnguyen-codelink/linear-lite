import { NextRequest } from "next/server";
import { success, error } from "@/lib/errors";
import { getUserId } from "@/lib/auth-context";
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

export async function handleMe(req: NextRequest) {
  const userId = await getUserId(req);
  const user = await authService.getUser(userId);
  return success(user);
}
