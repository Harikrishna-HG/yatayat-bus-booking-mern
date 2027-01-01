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
    hasWeakSecret: env.JWT_SECRET_KEY.length < MIN_SECRET_LENGTH,
  };
};

let cached;
const getConfig = () => {
  cached ??= loadConfig();
  return cached;
};

module.exports = { loadConfig, getConfig };
