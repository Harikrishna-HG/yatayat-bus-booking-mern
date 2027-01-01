const { z } = require('zod');
const HttpError = require('./http-error');

const pageSchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(100),
});

// Turns ?page=2&limit=20 into what MongoDB needs.
const parsePage = (query) => {
  const result = pageSchema.safeParse(query);
  if (!result.success) throw new HttpError(400, 'Invalid page or limit');
  const { page, limit } = result.data;
  return { skip: (page - 1) * limit, limit };
};

module.exports = parsePage;
