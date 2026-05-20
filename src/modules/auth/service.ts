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
