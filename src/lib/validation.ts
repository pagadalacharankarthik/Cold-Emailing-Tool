import { z } from "zod";

export const uuidSchema = z.string().trim().uuid("Invalid identifier format.");

export const outreachStatusSchema = z.enum([
  "draft",
  "sent",
  "replied",
  "no_reply",
  "meeting",
]);

const trimmedArraySchema = z
  .array(z.string().trim().min(1).max(120))
  .max(40)
  .default([]);

export const profileSchema = z
  .object({
    name: z.string().trim().max(120).optional().default(""),
    city: z.string().trim().max(100).optional().default(""),
    education: trimmedArraySchema,
    companies: trimmedArraySchema,
    skills: trimmedArraySchema,
    interests: trimmedArraySchema,
  })
  .refine(
    (data) =>
      Boolean(data.name) ||
      data.education.length > 0 ||
      data.companies.length > 0 ||
      data.skills.length > 0 ||
      data.interests.length > 0,
    {
      message:
        "Add your name or at least one background detail (education, company, skill, or interest) before saving.",
    }
  );

export const shortlistSchema = z.object({
  founder_id: uuidSchema,
});

export const outreachPostSchema = z.object({
  founder_id: uuidSchema,
  subject: z.string().trim().min(1, "Subject cannot be empty.").max(150),
  body: z.string().trim().min(1, "Email body cannot be empty.").max(4000),
  status: outreachStatusSchema.optional().default("draft"),
  notes: z.string().max(1000).optional(),
});

export const outreachPatchSchema = z
  .object({
    id: uuidSchema,
    status: outreachStatusSchema.optional(),
    notes: z.string().max(1000).optional(),
  })
  .refine(
    (data) => data.status !== undefined || data.notes !== undefined,
    {
      message: "Provide status or notes to update.",
    }
  );

export const sendTestSchema = z.object({
  founder_id: z.string().trim().optional().default(""),
  subject: z.string().min(1).max(200),
  body: z.string().min(1).max(2500),
});
