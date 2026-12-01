import { z } from "zod";

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const BootstrapSchema = z.object({
  token: z.string().min(20),
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(10).max(200),
});

export const CreateAccountSchema = z.object({
  fullName: z.string().min(2).max(120),
  username: z
    .string()
    .min(3)
    .max(60)
    .regex(/^[a-zA-Z0-9_.-]+$/, "Only letters, numbers, _ . -"),
  email: z.string().email(),
  password: z.string().min(10).max(200),
  role: z.enum(["admin", "employee", "publisher", "affiliate"]),
  parentId: z.string().uuid(),
  whatsapp: z.string().max(30).optional(),
  company: z.string().max(120).optional(),
  notes: z.string().max(2000).optional(),
});

export const UpdateAccountSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  whatsapp: z.string().max(30).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  status: z.enum(["active", "suspended", "archived"]).optional(),
});