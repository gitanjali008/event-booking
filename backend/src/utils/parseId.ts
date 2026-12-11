import { z } from 'zod';

const idSchema = z.coerce.number().int().positive();

/** Reads a numeric id from a URL parameter, e.g. "/api/events/:id". Invalid ids become a 400 error. */
export function parseId(value: string): number {
  return idSchema.parse(value);
}
