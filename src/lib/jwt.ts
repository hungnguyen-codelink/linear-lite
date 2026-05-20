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
