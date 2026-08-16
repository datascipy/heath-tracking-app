export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getPastDates(days: number, fromDateStr?: string): string[] {
  const dates: string[] = [];
  const base = fromDateStr ? new Date(`${fromDateStr}T00:00:00`) : new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    dates.push(`${year}-${month}-${day}`);
  }

  return dates;
}

export function calculateStreaks(logs: { date: string; completed: boolean }[]): {
  currentStreak: number;
  longestStreak: number;
} {
  if (!logs || logs.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Filter completed logs and sort descending by date (newest first)
  const completedDates = new Set(
    logs.filter((l) => l.completed).map((l) => l.date)
  );

  const todayStr = getTodayDateString();
  const today = new Date(`${todayStr}T00:00:00`);
  
  let currentStreak = 0;
  let checkDate = new Date(today);

  // Check if today is completed; if not, streak could start from yesterday
  const todayFormatted = todayStr;
  const isTodayCompleted = completedDates.has(todayFormatted);

  if (!isTodayCompleted) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  while (true) {
    const y = checkDate.getFullYear();
    const m = String(checkDate.getMonth() + 1).padStart(2, "0");
    const d = String(checkDate.getDate()).padStart(2, "0");
    const dateStr = `${y}-${m}-${d}`;

    if (completedDates.has(dateStr)) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  // Calculate longest streak across all recorded history
  const sortedDates = Array.from(completedDates).sort();
  let longestStreak = 0;
  let runningStreak = 0;
  let prevDate: Date | null = null;

  for (const dateStr of sortedDates) {
    const curr = new Date(`${dateStr}T00:00:00`);
    if (prevDate) {
      const diffDays = Math.round(
        (curr.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDays === 1) {
        runningStreak++;
      } else if (diffDays > 1) {
        runningStreak = 1;
      }
    } else {
      runningStreak = 1;
    }
    if (runningStreak > longestStreak) {
      longestStreak = runningStreak;
    }
    prevDate = curr;
  }

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
  };
}
