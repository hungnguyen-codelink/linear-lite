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
