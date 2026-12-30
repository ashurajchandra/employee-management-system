import { z } from 'zod';
import { HttpError } from './errors.js';

const text = (label, max) =>
  z.string({ error: `Enter ${label}` }).trim().min(1, `Enter ${label}`).max(max, `Use ${max} characters or fewer`);

export const departmentSchema = z.object({
  name: text('a department name', 60),
  description: z.string().trim().max(200, 'Use 200 characters or fewer').default(''),
  color: z.string({ error: 'Pick a colour' }).regex(/^#[0-9a-fA-F]{6}$/, 'Pick a colour'),
});

const departmentId = z.coerce.number({ error: 'Choose a department' }).int().positive('Choose a department').max(2147483647);
const percentage = z
  .number({ error: 'Enter a percentage' })
  .int('Use whole percentages')
  .min(1, 'Use a percentage from 1 to 100')
  .max(100, 'Use a percentage from 1 to 100');

export const employeeSchema = z.object({
  firstName: text('a first name', 60),
  lastName: text('a last name', 60),
  username: z
    .string({ error: 'Enter a username' })
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9._-]{2,29}$/, 'Use 3 to 30 letters, numbers, dots, dashes or underscores'),
  email: z.string({ error: 'Enter an email' }).trim().toLowerCase().max(200).pipe(z.email('Enter a valid email address')),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9 ()-]{7,20})?$/, 'Enter a valid phone number')
    .default(''),
  jobTitle: text('a job title', 80),
  allocations: z
    .array(z.object({ departmentId, percentage }))
    .min(1, 'Add at least one department')
    .max(20, 'Use 20 departments or fewer')
    .refine((list) => new Set(list.map((a) => a.departmentId)).size === list.length, 'Choose each department only once')
    .refine((list) => list.reduce((sum, a) => sum + a.percentage, 0) <= 100, 'Allocations can add up to 100% at most')
    .optional(),
  // Sent by the website version from before allocations. Remove it in the clean-up release.
  departmentId: departmentId.optional(),
  joiningDate: z.iso.date('Enter a valid joining date'),
  status: z.enum(['active', 'left']).default('active'),
}).refine((e) => e.allocations || e.departmentId, { path: ['allocations'], error: 'Add at least one department' });

export const listSchema = z.object({
  search: z.string().trim().max(100).default(''),
  departmentId: z.coerce.number().int().positive().max(2147483647).optional(),
  status: z.enum(['active', 'left']).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export function parse(schema, input) {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const fields = {};
  for (const issue of result.error.issues) {
    // Problems inside one allocation are shown on the allocation list as a whole.
    const field = issue.path[0] === 'allocations' ? 'allocations' : issue.path.join('.');
    fields[field] ??= issue.message;
  }
  throw new HttpError(400, 'Check the highlighted fields', fields);
}

export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw new HttpError(404, 'Not found');
  return id;
}
