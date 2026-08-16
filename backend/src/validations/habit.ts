import { z } from "zod";

export const createHabitSchema = z.object({
  name: z.string().min(1, "Habit name is required").max(100, "Name is too long"),
  category: z.enum([
    "water",
    "sleep",
    "exercise",
    "nutrition",
    "mindfulness",
    "productivity",
    "general",
  ]).default("general"),
  targetValue: z.number().int().positive("Target value must be at least 1").default(1),
  unit: z.string().min(1).default("times"),
  userId: z.string().default("default_user"),
});

export const updateHabitSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  category: z.enum([
    "water",
    "sleep",
    "exercise",
    "nutrition",
    "mindfulness",
    "productivity",
    "general",
  ]).optional(),
  targetValue: z.number().int().positive().optional(),
  unit: z.string().min(1).optional(),
});

export const toggleHabitSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  completed: z.boolean().optional(),
});

export const logHabitSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  value: z.number().int().nonnegative("Value must be 0 or positive"),
  completed: z.boolean().optional(),
});
