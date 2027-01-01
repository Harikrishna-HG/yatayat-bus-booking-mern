const { z } = require('zod');

// bcrypt ignores everything after 72 bytes.
const BCRYPT_MAX_BYTES = 72;

// Creating schema for signup
const signupSchema = z.object({
  username: z
    .string({ error: 'Username is required' })
    .trim()
    .min(3, 'Username must be at least 3 characters long')
    .max(255, 'Username must be at most 255 characters long'),

  email: z
    .string({ error: 'Email is required' })
    .trim()
    .max(255, 'Email must be at most 255 characters long')
    .pipe(z.email('Enter a valid email address')),

  phone: z
    .string({ error: 'Phone is required' })
    .trim()
    .min(10, 'Phone must be at least 10 characters long')
    .max(20, 'Phone must be at most 20 characters long')
    .regex(/^\+?[\d\s()-]+$/, 'Enter a valid phone number'),

  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters long')
    .refine((value) => Buffer.byteLength(value) <= BCRYPT_MAX_BYTES, 'Password is too long'),
});

// Login accepts any existing password, including ones created under older rules.
const loginSchema = z.object({
  email: z.string({ error: 'Email is required' }).trim().min(1, 'Email is required').max(255, 'Email is too long'),
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required').max(1025, 'Password is too long'),
});

module.exports = { signupSchema, loginSchema };
