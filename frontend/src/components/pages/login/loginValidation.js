import { z } from 'zod';

export const emailSchema = z.string().email('Enter a valid email address');
