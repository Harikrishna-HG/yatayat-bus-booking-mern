const { z } = require('zod');

const DEV_CLIENT_URL = 'http://localhost:5173';
const DEV_ADMIN_URL = 'http://localhost:5174';
const MIN_SECRET_LENGTH = 32;

// An origin has no path and no trailing slash, which is how browsers send it.
const origin = z.url({ protocol: /^https?$/ }).transform((value) => new URL(value).origin);

const schema = z
  .object({
    // Defaults to production so a host that forgets NODE_ENV gets the strict settings.
    NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
    PORT: z.coerce.number().int().min(0).max(65535).default(5000),
    MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must be a MongoDB connection string'),
    JWT_SECRET_KEY: z.string().min(1),
    JWT_EXPIRES_IN: z.string().regex(/^\d+[mhd]$/, 'must look like 30m, 12h or 7d').default('1d'),
    CLIENT_URL: origin.optional(),
    ADMIN_URL: origin.optional(),
    COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    // Number of reverse proxies in front of the app. Needed for correct client IPs.
    TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
    // Requests allowed per IP address every 15 minutes. Mobile networks share addresses.
    RATE_LIMIT_API: z.coerce.number().int().min(10).max(100_000).default(600),

    // A gateway is switched on by giving its keys. No key means it is not offered.
    PAYMENT_MODE: z.enum(['sandbox', 'production']).optional(),
    ESEWA_PRODUCT_CODE: z.string().optional(),
    ESEWA_SECRET_KEY: z.string().optional(),
    KHALTI_SECRET_KEY: z.string().optional(),
    // Sends gateway calls to a local stand-in. Only for automated tests.
    PAYMENT_TEST_URL: z.url().optional(),

    // For example smtps://user:password@smtp.example.com
    SMTP_URL: z.string().regex(/^smtps?:\/\//, 'must start with smtp:// or smtps://').optional(),
    MAIL_FROM: z.string().default('Yatayat <no-reply@localhost>'),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    if (env.JWT_SECRET_KEY.length < MIN_SECRET_LENGTH) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_SECRET_KEY'],
        message: `must be at least ${MIN_SECRET_LENGTH} characters in production`,
      });
    }
    for (const key of ['CLIENT_URL', 'ADMIN_URL']) {
      if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'is required in production' });
    }
    if (env.PAYMENT_TEST_URL) {
      ctx.addIssue({ code: 'custom', path: ['PAYMENT_TEST_URL'], message: 'is not allowed in production' });
    }
    // Sandbox wallets are public. A live site in sandbox mode would give away tickets.
    if ((env.ESEWA_SECRET_KEY || env.KHALTI_SECRET_KEY) && !env.PAYMENT_MODE) {
      ctx.addIssue({ code: 'custom', path: ['PAYMENT_MODE'], message: 'must be set to sandbox or production' });
    }
  });

// Throws an error that names the bad variables but never includes their values.
const loadConfig = (source = process.env) => {
  // Treat `KEY=` in a .env file the same as a missing key.
  const present = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
  const result = schema.safeParse(present);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`);
  }

  const env = result.data;
  return {
    nodeEnv: env.NODE_ENV,
    isProduction: env.NODE_ENV === 'production',
    port: env.PORT,
    mongoUri: env.MONGODB_URI,
    jwtSecret: env.JWT_SECRET_KEY,
    jwtExpiresIn: env.JWT_EXPIRES_IN,
    allowedOrigins: [env.CLIENT_URL || DEV_CLIENT_URL, env.ADMIN_URL || DEV_ADMIN_URL],
    cookieSameSite: env.COOKIE_SAMESITE,
    trustProxy: env.TRUST_PROXY,
    clientUrl: env.CLIENT_URL || DEV_CLIENT_URL,
    rateLimitApi: env.RATE_LIMIT_API,
    payments: {
      mode: env.PAYMENT_MODE || 'sandbox',
      testUrl: env.PAYMENT_TEST_URL,
      esewa: { productCode: env.ESEWA_PRODUCT_CODE, secretKey: env.ESEWA_SECRET_KEY },
      khalti: { secretKey: env.KHALTI_SECRET_KEY },
    },
    mail: { smtpUrl: env.SMTP_URL, from: env.MAIL_FROM },
    hasWeakSecret: env.JWT_SECRET_KEY.length < MIN_SECRET_LENGTH,
  };
};

let cached;
const getConfig = () => {
  cached ??= loadConfig();
  return cached;
};

module.exports = { loadConfig, getConfig };
