const { z } = require('zod');

const contactSchema = z.object({
  username: z
    .string({ error: 'Name is required' })
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name must be at most 100 characters long'),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .max(255, 'Email must be at most 255 characters long')
    .pipe(z.email('Enter a valid email address')),
  message: z
    .string({ error: 'Message is required' })
    .trim()
    .min(1, 'Message is required')
    .max(2000, 'Message must be at most 2000 characters long'),
});

module.exports = { contactSchema };
