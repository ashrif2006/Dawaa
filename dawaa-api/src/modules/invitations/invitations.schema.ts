import { z } from 'zod';

const arabicName = z
  .string()
  .trim()
  .min(2)
  .max(40)
  .regex(/^[\u0600-\u06FF\s]+$/, 'Must be written in Arabic');

const englishName = z
  .string()
  .trim()
  .min(2)
  .max(40)
  .regex(/^[A-Za-z\s.'-]+$/, 'Must be written in English');

export const createInvitationSchema = z.object({
  groomNameAr: arabicName,
  groomNameEn: englishName,
  brideNameAr: arabicName,
  brideNameEn: englishName,
  // لازم ISO مع timezone، زي 2027-02-12T20:00:00+02:00
  weddingDate: z.iso.datetime({ offset: true }).transform((s) => new Date(s)),
  venueName: z.string().trim().max(100).nullish(),
  venueAddress: z.string().trim().max(200).nullish(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const updateInvitationSchema = createInvitationSchema
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, 'At least one field is required');

export type CreateInvitationInput = z.infer<typeof createInvitationSchema>;
export type UpdateInvitationInput = z.infer<typeof updateInvitationSchema>;