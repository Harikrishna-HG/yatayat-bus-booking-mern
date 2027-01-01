const { z } = require('zod');
const { phone, email, text } = require('./common');

// bcrypt ignores everything after 72 bytes.
const BCRYPT_MAX_BYTES = 72;

const username = z
  .string({ error: 'Username is required' })
  .trim()
  .min(3, 'Username must be at least 3 characters long')
  .max(255, 'Username must be at most 255 characters long');

const newPassword = z
  .string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters long')
  .refine((value) => Buffer.byteLength(value) <= BCRYPT_MAX_BYTES, 'Password is too long');

const anyPassword = z
  .string({ error: 'Password is required' })
  .min(1, 'Password is required')
  .max(1025, 'Password is too long');

const code = z.string({ error: 'Enter the code' }).trim().regex(/^\d{6}$/, 'Enter the 6-digit code');
const linkCode = text('Link code', 200);

const signupSchema = z.object({ username, email, phone, password: newPassword });

// Login accepts any existing password, including ones created under older rules.
const loginSchema = z.object({
  email: text('Email', 255),
  password: anyPassword,
  code: code.optional(),
});

const profileSchema = z.object({ username, phone });
const passwordSchema = z.object({ currentPassword: anyPassword, newPassword });
const forgotSchema = z.object({ email });
const resetSchema = z.object({ code: linkCode, password: newPassword });
const verifyEmailSchema = z.object({ code: linkCode });
const mfaStartSchema = z.object({ password: anyPassword });
const mfaSchema = z.object({ code, enabled: z.boolean() });

module.exports = {
  signupSchema, loginSchema, profileSchema, passwordSchema, forgotSchema, resetSchema, verifyEmailSchema,
  mfaStartSchema, mfaSchema,
};
