import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import {
  createHabitSchema,
  updateHabitSchema,
  toggleHabitSchema,
  logHabitSchema,
} from "../validations/habit.js";
import {
  getTodayDateString,
  getPastDates,
  calculateStreaks,
} from "../utils/habitUtils.js";

export const habitRouter = Router();
const USER_ID = "default_user";

function getParamId(req: Request): string | null {
  const raw = req.params["id"];
  if (typeof raw === "string" && raw.length > 0) {
    return raw;
  }
  if (Array.isArray(raw) && typeof raw[0] === "string" && raw[0].length > 0) {
    return raw[0];
  }
  return null;
}

// GET /api/habits - Fetch all habits with log info for a selected date
habitRouter.get("/", async (req: Request, res: Response) => {
  try {
    const queryDate = req.query["date"];
    const selectedDate =
      typeof queryDate === "string" && queryDate.length > 0
        ? queryDate
        : getTodayDateString();

    const past7Days = getPastDates(7, selectedDate);

    const habits = await prisma.habit.findMany({
      where: { userId: USER_ID },
      include: {
        logs: {
          orderBy: { date: "desc" },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const enrichedHabits = habits.map((habit) => {
      const todayLog = habit.logs.find((log) => log.date === selectedDate);
      const { currentStreak, longestStreak } = calculateStreaks(habit.logs);

      // Create map of past 7 days completion
      const recentHistory = past7Days.map((d) => {
        const log = habit.logs.find((l) => l.date === d);
        return {
          date: d,
          completed: log?.completed ?? false,
          value: log?.value ?? 0,
        };
      });

      return {
        id: habit.id,
        name: habit.name,
        category: habit.category,
        targetValue: habit.targetValue,
        unit: habit.unit,
        createdAt: habit.createdAt,
        currentStreak,
        longestStreak,
        isCompleted: todayLog?.completed ?? false,
        currentValue: todayLog?.value ?? 0,
        recentHistory,
      };
    });

    res.json({
      date: selectedDate,
      habits: enrichedHabits,
    });
  } catch (error) {
    console.error("Failed to fetch habits:", error);
    res.status(500).json({ error: "Failed to fetch habits" });
  }
});

// GET /api/habits/stats/summary - Aggregate metrics and analytics
habitRouter.get("/stats/summary", async (_req: Request, res: Response) => {
  try {
    const today = getTodayDateString();
    const past7Days = getPastDates(7, today);

    const habits = await prisma.habit.findMany({
      where: { userId: USER_ID },
      include: { logs: true },
    });

    const totalHabits = habits.length;
    let completedTodayCount = 0;
    let bestCurrentStreak = 0;

    const categoryStats: Record<
      string,
      { total: number; completedToday: number }
    > = {};

    for (const habit of habits) {
      const todayLog = habit.logs.find((l) => l.date === today);
      const isCompletedToday = todayLog?.completed ?? false;

      if (isCompletedToday) {
        completedTodayCount++;
      }

      const { currentStreak } = calculateStreaks(habit.logs);
      if (currentStreak > bestCurrentStreak) {
        bestCurrentStreak = currentStreak;
      }

      if (!categoryStats[habit.category]) {
        categoryStats[habit.category] = { total: 0, completedToday: 0 };
      }
      const cat = categoryStats[habit.category];
      if (cat) {
        cat.total++;
        if (isCompletedToday) {
          cat.completedToday++;
        }
      }
    }

    // Weekly completion rate trend
    const weeklyTrend = past7Days.map((dateStr) => {
      let completedOnDate = 0;
      for (const habit of habits) {
        const log = habit.logs.find((l) => l.date === dateStr);
        if (log?.completed) {
          completedOnDate++;
        }
      }
      const rate =
        totalHabits > 0 ? Math.round((completedOnDate / totalHabits) * 100) : 0;
      return {
        date: dateStr,
        totalHabits,
        completedCount: completedOnDate,
        completionRate: rate,
      };
    });

    const todayRate =
      totalHabits > 0
        ? Math.round((completedTodayCount / totalHabits) * 100)
        : 0;

    res.json({
      today,
      totalHabits,
      completedTodayCount,
      todayCompletionRate: todayRate,
      bestCurrentStreak,
      categoryStats,
      weeklyTrend,
    });
  } catch (error) {
    console.error("Failed to calculate stats:", error);
    res.status(500).json({ error: "Failed to calculate stats" });
  }
});

// POST /api/habits - Create a new habit
habitRouter.post("/", async (req: Request, res: Response) => {
  try {
    const parseResult = createHabitSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: parseResult.error.flatten(),
      });
    }

    const { name, category, targetValue, unit, userId } = parseResult.data;

    const newHabit = await prisma.habit.create({
      data: {
        name,
        category,
        targetValue,
        unit,
        userId: userId || USER_ID,
      },
    });

    res.status(201).json(newHabit);
  } catch (error) {
    console.error("Failed to create habit:", error);
    res.status(500).json({ error: "Failed to create habit" });
  }
});

// GET /api/habits/:id - Fetch single habit with history
habitRouter.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = getParamId(req);
    if (!id) {
      return res.status(400).json({ error: "Habit ID is required" });
    }

    const habit = await prisma.habit.findUnique({
      where: { id },
      include: {
        logs: {
          orderBy: { date: "desc" },
        },
      },
    });

    if (!habit) {
      return res.status(404).json({ error: "Habit not found" });
    }

    const streaks = calculateStreaks(habit.logs);

    res.json({
      ...habit,
      ...streaks,
    });
  } catch (error) {
    console.error("Failed to fetch habit details:", error);
    res.status(500).json({ error: "Failed to fetch habit details" });
  }
});

// PUT /api/habits/:id - Update habit details
habitRouter.put("/:id", async (req: Request, res: Response) => {
  try {
    const id = getParamId(req);
    if (!id) {
      return res.status(400).json({ error: "Habit ID is required" });
    }

    const parseResult = updateHabitSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: parseResult.error.flatten(),
      });
    }

    const updateData: {
      name?: string;
      category?: string;
      targetValue?: number;
      unit?: string;
    } = {};

    if (parseResult.data.name !== undefined) {
      updateData.name = parseResult.data.name;
    }
    if (parseResult.data.category !== undefined) {
      updateData.category = parseResult.data.category;
    }
    if (parseResult.data.targetValue !== undefined) {
      updateData.targetValue = parseResult.data.targetValue;
    }
    if (parseResult.data.unit !== undefined) {
      updateData.unit = parseResult.data.unit;
    }

    const updatedHabit = await prisma.habit.update({
      where: { id },
      data: updateData,
    });

    res.json(updatedHabit);
  } catch (error) {
    console.error("Failed to update habit:", error);
    res.status(500).json({ error: "Failed to update habit" });
  }
});

// DELETE /api/habits/:id - Delete habit
habitRouter.delete("/:id", async (req: Request, res: Response) => {
  try {
    const id = getParamId(req);
    if (!id) {
      return res.status(400).json({ error: "Habit ID is required" });
    }

    await prisma.habit.delete({
      where: { id },
    });

    res.json({ message: "Habit deleted successfully", id });
  } catch (error) {
    console.error("Failed to delete habit:", error);
    res.status(500).json({ error: "Failed to delete habit" });
  }
});

// POST /api/habits/:id/toggle - Toggle completion for a specific date
habitRouter.post("/:id/toggle", async (req: Request, res: Response) => {
  try {
    const id = getParamId(req);
    if (!id) {
      return res.status(400).json({ error: "Habit ID is required" });
    }

    const parseResult = toggleHabitSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: parseResult.error.flatten(),
      });
    }

    const { date, completed } = parseResult.data;

    const habit = await prisma.habit.findUnique({
      where: { id },
    });

    if (!habit) {
      return res.status(404).json({ error: "Habit not found" });
    }

    const existingLog = await prisma.habitLog.findUnique({
      where: {
        habitId_date: {
          habitId: id,
          date,
        },
      },
    });

    const newCompleted =
      completed !== undefined ? completed : !(existingLog?.completed ?? false);

    const log = await prisma.habitLog.upsert({
      where: {
        habitId_date: {
          habitId: id,
          date,
        },
      },
      update: {
        completed: newCompleted,
        value: newCompleted ? habit.targetValue : 0,
      },
      create: {
        habitId: id,
        date,
        completed: newCompleted,
        value: newCompleted ? habit.targetValue : 0,
      },
    });

    res.json({
      habitId: id,
      date,
      completed: log.completed,
      value: log.value,
    });
  } catch (error) {
    console.error("Failed to toggle habit:", error);
    res.status(500).json({ error: "Failed to toggle habit" });
  }
});

// POST /api/habits/:id/log - Set progress value for a specific date
habitRouter.post("/:id/log", async (req: Request, res: Response) => {
  try {
    const id = getParamId(req);
    if (!id) {
      return res.status(400).json({ error: "Habit ID is required" });
    }

    const parseResult = logHabitSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: parseResult.error.flatten(),
      });
    }

    const { date, value, completed } = parseResult.data;

    const habit = await prisma.habit.findUnique({
      where: { id },
    });

    if (!habit) {
      return res.status(404).json({ error: "Habit not found" });
    }

    const isCompleted =
      completed !== undefined ? completed : value >= habit.targetValue;

    const log = await prisma.habitLog.upsert({
      where: {
        habitId_date: {
          habitId: id,
          date,
        },
      },
      update: {
        value,
        completed: isCompleted,
      },
      create: {
        habitId: id,
        date,
        value,
        completed: isCompleted,
      },
    });

    res.json({
      habitId: id,
      date,
      value: log.value,
      completed: log.completed,
    });
  } catch (error) {
    console.error("Failed to log habit progress:", error);
    res.status(500).json({ error: "Failed to log habit progress" });
  }
});

// POST /api/habits/seed - Populate starter sample habits if empty
habitRouter.post("/seed", async (_req: Request, res: Response) => {
  try {
    const existingCount = await prisma.habit.count({
      where: { userId: USER_ID },
    });

    if (existingCount > 0) {
      return res.json({ message: "Habits already exist, skipping seed" });
    }

    const today = getTodayDateString();
    const pastDates = getPastDates(7, today);

    const starterHabits = [
      {
        name: "Drink 2.5L Water",
        category: "water",
        targetValue: 2500,
        unit: "ml",
      },
      {
        name: "Morning 30-Min Workout",
        category: "exercise",
        targetValue: 30,
        unit: "mins",
      },
      {
        name: "8 Hours Sleep",
        category: "sleep",
        targetValue: 8,
        unit: "hours",
      },
      {
        name: "10-Min Mindfulness Meditation",
        category: "mindfulness",
        targetValue: 10,
        unit: "mins",
      },
      {
        name: "Hit 10,000 Daily Steps",
        category: "exercise",
        targetValue: 10000,
        unit: "steps",
      },
    ];

    for (const item of starterHabits) {
      const habit = await prisma.habit.create({
        data: {
          ...item,
          userId: USER_ID,
        },
      });

      // Add sample history
      for (let i = 0; i < pastDates.length - 1; i++) {
        const date = pastDates[i];
        if (date && (i % 2 === 0 || i === pastDates.length - 2)) {
          await prisma.habitLog.create({
            data: {
              habitId: habit.id,
              date,
              value: habit.targetValue,
              completed: true,
            },
          });
        }
      }
    }

    res.status(201).json({ message: "Successfully seeded starter habits" });
  } catch (error) {
    console.error("Failed to seed habits:", error);
    res.status(500).json({ error: "Failed to seed habits" });
  }
});
