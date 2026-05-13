import { z } from 'zod';

/* ── Auth ─────────────────────────────────── */
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'E-mail obrigatório')
    .email('E-mail inválido'),
  password: z
    .string()
    .min(6, 'Senha deve ter no mínimo 6 caracteres')
    .max(72, 'Senha muito longa'),
});

export const signupSchema = loginSchema.extend({
  password: z
    .string()
    .min(8, 'Senha deve ter no mínimo 8 caracteres')
    .max(72, 'Senha muito longa')
    .regex(/[A-Z]/, 'Deve conter ao menos uma letra maiúscula')
    .regex(/[0-9]/, 'Deve conter ao menos um número'),
});

export type LoginInput  = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;

/* ── Diagnóstico ──────────────────────────── */
export const diagnosisObservationsSchema = z.object({
  observations: z
    .string()
    .max(500, 'Observações devem ter no máximo 500 caracteres')
    .optional()
    .default(''),
});

export type DiagnosisObservationsInput = z.infer<typeof diagnosisObservationsSchema>;

/* ── Chat ─────────────────────────────────── */
export const chatMessageSchema = z.object({
  message: z
    .string()
    .min(1, 'Mensagem não pode ser vazia')
    .max(2000, 'Mensagem muito longa (máx. 2000 caracteres)')
    .transform(v => v.trim()),
});

export type ChatMessageInput = z.infer<typeof chatMessageSchema>;

/* ── Helpers ──────────────────────────────── */
export const sanitizeText = (input: string): string =>
  input
    // Strip script blocks (including multiline and encoded variants)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    // Strip style blocks
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    // Strip any remaining HTML tags (including ones with event handlers and data URIs)
    .replace(/<[^>]+>/g, '')
    // Remove javascript: and data: URI schemes that survive tag stripping
    .replace(/javascript\s*:/gi, '')
    .replace(/data\s*:/gi, '')
    .trim();
