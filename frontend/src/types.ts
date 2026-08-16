export type HabitCategory =
  | "water"
  | "sleep"
  | "exercise"
  | "nutrition"
  | "mindfulness"
  | "productivity"
  | "general";

export interface HabitHistoryDay {
  date: string;
  completed: boolean;
  value: number;
}

export interface Habit {
  id: string;
  name: string;
  category: HabitCategory;
  targetValue: number;
  unit: string;
  createdAt: string;
  currentStreak: number;
  longestStreak: number;
  isCompleted: boolean;
  currentValue: number;
  recentHistory: HabitHistoryDay[];
}

export interface WeeklyTrendDay {
  date: string;
  totalHabits: number;
  completedCount: number;
  completionRate: number;
}

export interface DashboardStats {
  today: string;
  totalHabits: number;
  completedTodayCount: number;
  todayCompletionRate: number;
  bestCurrentStreak: number;
  categoryStats: Record<string, { total: number; completedToday: number }>;
  weeklyTrend: WeeklyTrendDay[];
}
