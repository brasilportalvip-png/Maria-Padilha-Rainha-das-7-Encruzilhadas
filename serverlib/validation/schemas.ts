import { z } from 'zod';

const dateRegex = /^(\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const ChatMessageSchema = z.object({
  message: z.string().min(1, 'Mensagem não pode ser vazia').max(2000, 'Mensagem muito longa (máximo 2000 caracteres)'),
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    text: z.string().max(12000)
  })).max(20).optional().default([]),
  pomboGiraName: z.string().max(100).optional().default('Maria Padilha Rainha das 7 Encruzilhadas'),
  idempotencyKey: z.string().max(100).optional(),
});

export const RegisterRequestSchema = z.object({
  fullName: z.string().min(2, 'Nome muito curto').max(150),
  email: z.string().email('E-mail inválido').max(150),
  phone: z.string().min(8, 'Telefone inválido').max(25).optional().or(z.literal('')),
  birthDate: z.string().regex(dateRegex, 'Data de nascimento inválida (use AAAA-MM-DD ou DD/MM/AAAA)'),
  birthTime: z.string().regex(timeRegex, 'Horário inválido (use HH:mm)').optional().or(z.literal('')).nullable(),
  password: z.string().min(8, 'Senha deve ter no mínimo 8 caracteres').max(100),
  timezone: z.string().max(50).optional().default('America/Sao_Paulo'),
  deviceId: z.string().max(150).optional(),
});

export const UpdateNatalSchema = z.object({
  birthDate: z.string().regex(dateRegex, 'Data de nascimento inválida'),
  birthTime: z.string().regex(timeRegex, 'Horário inválido (use HH:mm)').optional().or(z.literal('')).nullable(),
  timezone: z.string().max(50).optional().default('America/Sao_Paulo'),
});

export const CreatePaymentRequestSchema = z.object({
  planId: z.enum(['prata', 'ouro', 'diamante']),
  idempotencyKey: z.string().min(1, 'idempotencyKey é obrigatória para criação de pagamento').max(100),
});

export const UpdateCreditsSchema = z.object({
  targetUid: z.string().min(1),
  creditsDelta: z.number().int().min(-1000).max(1000),
  reason: z.string().min(2).max(255),
});

export const BlockUserSchema = z.object({
  targetUid: z.string().min(1),
  isBlocked: z.boolean(),
  reason: z.string().min(2).max(255),
});

export const DeleteAccountSchema = z.object({
  confirmation: z.literal('QUERO_EXCLUIR_MINHA_CONTA'),
});
