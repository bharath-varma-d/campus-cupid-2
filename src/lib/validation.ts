import { z } from "zod";
import { calculateAge } from "./utils";

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password is too long")
  .regex(/[A-Z]/, "Include at least one uppercase letter")
  .regex(/[a-z]/, "Include at least one lowercase letter")
  .regex(/[0-9]/, "Include at least one number");

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(180),
  password: passwordSchema,
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  dateOfBirth: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), "Enter a valid date of birth")
    .refine((val) => calculateAge(val) >= 18, "You must be at least 18 years old to join Campus Cupid")
    .refine((val) => calculateAge(val) <= 100, "Please enter a valid date of birth"),
  university: z.string().trim().min(2, "Enter your university or college").max(120),
  agreeToGuidelines: z.literal(true, {
    errorMap: () => ({ message: "You must agree to the community guidelines and confirm you are 18+" }),
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required").max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, "Invalid reset token"),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: passwordSchema,
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  gender: z.enum(["WOMAN", "MAN", "NON_BINARY", "OTHER", "PREFER_NOT_TO_SAY"]).optional(),
  pronouns: z.string().trim().max(40).optional().nullable(),
  university: z.string().trim().min(2).max(120).optional(),
  course: z.string().trim().min(1).max(100).optional(),
  department: z.string().trim().min(1).max(100).optional(),
  yearOfStudy: z.string().trim().min(1).max(60).optional(),
  location: z.string().trim().min(1).max(120).optional(),
  city: z.string().trim().max(80).optional(),
  bio: z.string().trim().max(600).optional(),
  hobbies: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  favouriteMusic: z.array(z.string().trim().min(1).max(50)).max(15).optional(),
  favouriteMovies: z.array(z.string().trim().min(1).max(60)).max(15).optional(),
  favouriteSports: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
  personalityTraits: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  lifestyle: z.record(z.string().max(40), z.string().max(60)).optional(),
  relationshipIntention: z
    .enum([
      "SERIOUS_RELATIONSHIP",
      "LONG_TERM_OPEN",
      "CASUAL_DATING",
      "FIGURING_IT_OUT",
      "OPEN_TO_BOTH",
      "FRIENDSHIP_ONLY",
    ])
    .optional(),
  friendshipPreference: z
    .enum([
      "STUDY_PARTNER",
      "GYM_BUDDY",
      "CLUB_AND_EVENTS",
      "GAMING_CREW",
      "TRAVEL_EXPLORER",
      "STUDY_AND_SOCIAL",
      "CREATIVE_COLLAB",
    ])
    .optional(),
  datingEnabled: z.boolean().optional(),
  friendshipEnabled: z.boolean().optional(),
  activeMode: z.enum(["DATING", "FRIENDSHIP"]).optional(),
  isOnboarded: z.boolean().optional(),
  discoverable: z.boolean().optional(),
  promptQuestion: z.string().trim().max(160).optional().nullable(),
  promptAnswer: z.string().trim().max(300).optional().nullable(),
  interestIds: z.array(z.string()).max(20).optional(),
  visibilitySettings: z
    .object({
      showAge: z.boolean(),
      showUniversity: z.boolean(),
      showDepartment: z.boolean(),
      showLocation: z.boolean(),
      showMusic: z.boolean(),
      showMovies: z.boolean(),
      showSports: z.boolean(),
      showOnlineStatus: z.boolean(),
      showLastActive: z.boolean(),
      showCompatibility: z.boolean(),
    })
    .partial()
    .optional(),
});

export const preferencesUpdateSchema = z.object({
  minAge: z.number().int().min(18).max(80).optional(),
  maxAge: z.number().int().min(18).max(99).optional(),
  maxDistanceKm: z.number().int().min(1).max(500).optional(),
  preferredGenders: z.array(z.string()).max(6).optional(),
  sameUniversityOnly: z.boolean().optional(),
  preferredIntentions: z.array(z.string()).max(8).optional(),
  preferredFriendshipGoal: z.array(z.string()).max(8).optional(),
  personalityFocus: z.enum(["SIMILAR", "COMPLEMENTARY", "BALANCED"]).optional(),
  emailNotifications: z.boolean().optional(),
  matchAlerts: z.boolean().optional(),
  messageAlerts: z.boolean().optional(),
  likeAlerts: z.boolean().optional(),
  securityAlerts: z.boolean().optional(),
  showReadReceipts: z.boolean().optional(),
});

export const likeSchema = z.object({
  targetUserId: z.string().min(1),
  mode: z.enum(["DATING", "FRIENDSHIP"]).default("DATING"),
  action: z.enum(["LIKE", "SUPER_LIKE", "PASS"]).default("LIKE"),
});

export const messageSchema = z.object({
  content: z.string().trim().min(1, "Message cannot be empty").max(2000, "Message is too long"),
  messageType: z.enum(["TEXT", "EMOJI", "ICEBREAKER"]).default("TEXT"),
});

export const reportSchema = z.object({
  reportedUserId: z.string().min(1),
  messageId: z.string().optional(),
  reason: z.enum([
    "HARASSMENT",
    "FAKE_PROFILE",
    "SPAM",
    "INAPPROPRIATE_CONTENT",
    "UNDERAGE",
    "SAFETY_CONCERN",
    "OTHER",
  ]),
  details: z.string().trim().max(1000).default(""),
});

export const blockSchema = z.object({
  blockedUserId: z.string().min(1),
  reason: z.string().trim().max(240).optional(),
});
