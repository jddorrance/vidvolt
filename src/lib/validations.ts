import { z } from "zod";

// ── Auth ─────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const resetPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

// ── Brief Form ────────────────────────────────────────────────────

export const VIDEO_TYPES = [
  "Product Launch",
  "Brand Story",
  "Testimonial / Case Study",
  "Social Ad",
  "Explainer",
  "Event Highlights",
  "Tutorial / How-To",
  "Other",
] as const;

export const VIDEO_DURATIONS = [
  "Under 30 seconds",
  "30–60 seconds",
  "60–90 seconds",
  "2–3 minutes",
  "3–5 minutes",
  "5+ minutes",
] as const;

export const VIDEO_TONES = [
  "Professional",
  "Friendly & Conversational",
  "Bold & Energetic",
  "Warm & Inspirational",
  "Minimalist & Clean",
  "Fun & Playful",
] as const;

export const briefSchema = z.object({
  videoType: z.enum(VIDEO_TYPES, { required_error: "Select a video type" }),
  targetAudience: z.string().min(5, "Describe your target audience"),
  keyMessage: z.string().min(10, "What's the key message? (min 10 chars)"),
  duration: z.enum(VIDEO_DURATIONS, { required_error: "Select a target duration" }),
  tone: z.enum(VIDEO_TONES, { required_error: "Select a tone" }),
  references: z.string().optional(),
  additionalNotes: z.string().optional(),
});

export const createProjectSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  brief: briefSchema,
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type BriefInput = z.infer<typeof briefSchema>;

// ── Admin schemas ─────────────────────────────────────────────────

export const updateProjectStatusSchema = z.object({
  status: z.enum([
    "submitted",
    "brief_review",
    "filming",
    "editing",
    "internal_review",
    "client_review",
    "revisions",
    "completed",
    "cancelled",
  ]),
  adminNotes: z.string().optional(),
});

export const attachDeliverableSchema = z.object({
  label: z.string().min(1, "Label is required"),
  videoUrl: z.string().url("Enter a valid video URL"),
});

export const createCommentSchema = z.object({
  body: z.string().min(1, "Comment cannot be empty"),
  deliverableId: z.string().optional(),
  isInternal: z.boolean().optional().default(false),
});

export const createClientSchema = z.object({
  name: z.string().min(2, "Client name required"),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and hyphens only"),
  packageId: z.string().min(1, "Select a package"),
  adminEmail: z.string().email("Admin email required"),
  adminName: z.string().min(2, "Admin name required"),
  adminPassword: z.string().min(8, "Password must be at least 8 characters"),
});

export const createPackageSchema = z.object({
  name: z.string().min(2),
  pricePence: z.number().int().positive(),
  videosPerMonth: z.number().int().positive(),
  maxRevisions: z.number().int().min(1).max(5),
  slaDays: z.number().int().positive(),
  features: z.array(z.string()),
});
