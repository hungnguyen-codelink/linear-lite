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