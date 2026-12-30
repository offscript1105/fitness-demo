import { z } from "zod";

export const PROGRAM_OPTIONS = [
  "Strength training",
  "HIIT training",
  "Yoga & mobility",
  "Personal training",
] as const;

// Shared by the enquiry form and the server function that stores it.
export const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  program: z.union([z.enum(PROGRAM_OPTIONS), z.literal("")]),
  message: z.string().trim().max(4000),
  trap: z.string().max(200),
});

export type ContactInput = z.infer<typeof contactSchema>;
