import { z } from 'zod';

import { type PhoneNumber, paisa } from '@/core';

/**
 * What the API sends, checked and turned into the app's own types. A server that changes shape
 * fails here with a clear message instead of breaking a screen.
 */
const money = z
  .number()
  .int()
  .nonnegative()
  .transform((value) => paisa(value));
const date = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'not a date')
  .transform((value) => new Date(value));
const phone = z.string().transform((value) => value as PhoneNumber);
const role = z.enum(['customer', 'reception', 'staff', 'owner']);

export const sessionSchema = z.object({
  userId: z.string(),
  name: z.string(),
  role,
  mustChangePassword: z.boolean(),
  customerId: z.string().nullable(),
  staffId: z.string().nullable(),
});

export const authResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  session: sessionSchema,
});

export const teamMemberSchema = z.object({
  userId: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(['reception', 'staff']),
  active: z.boolean(),
  invitePending: z.boolean(),
  staffId: z.string().nullable(),
});

export const temporaryPasswordSchema = z.object({ temporaryPassword: z.string() });

export const salonSchema = z.object({
  name: z.string(),
  openMinutes: z.number().int(),
  closeMinutes: z.number().int(),
  merchantTitle: z.string(),
  jazzCashTill: z.string(),
  easypaisaTill: z.string(),
});

export const serviceSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: money,
  durationMinutes: z.number().int(),
  reminderAfterDays: z.number().int().nullable(),
  active: z.boolean(),
});

export const staffSchema = z.object({
  id: z.string(),
  name: z.string(),
  chair: z.number().int(),
  commissionPercent: z.number(),
  active: z.boolean(),
});

export const bookingSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  customerName: z.string(),
  staffId: z.string(),
  serviceIds: z.array(z.string()),
  startsAt: date,
  durationMinutes: z.number().int(),
  startedAt: date.nullable(),
  source: z.enum(['booking', 'walk-in']),
  status: z.enum(['upcoming', 'in-progress', 'done', 'cancelled', 'no-show']),
  token: z.number().int(),
});

export const slotSchema = z.object({ startsAt: date, available: z.boolean() });

export const queueEntrySchema = z.object({
  token: z.number().int(),
  displayName: z.string(),
  isMine: z.boolean(),
  staffId: z.string(),
  serviceIds: z.array(z.string()),
  status: z.enum(['in-progress', 'upcoming']),
  durationMinutes: z.number().int(),
  startedAt: date.nullable(),
});

export const customerSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone,
  note: z.string(),
});

export const billSchema = z.object({
  id: z.string(),
  bookingId: z.string(),
  customerId: z.string(),
  customerName: z.string(),
  staffId: z.string(),
  source: z.enum(['booking', 'walk-in']),
  lines: z.array(z.object({ serviceId: z.string(), name: z.string(), price: money })),
  total: money,
  method: z.enum(['cash', 'jazzcash', 'easypaisa']),
  transactionId: z.string().nullable(),
  commissionPercent: z.number(),
  paidAt: date,
});
