import type { DashboardStats, Habit, HabitCategory } from "../types";

const API_BASE = "/api";

export async function fetchHabits(date?: string): Promise<{ date: string; habits: Habit[] }> {
  const url = date ? `${API_BASE}/habits?date=${date}` : `${API_BASE}/habits`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch habits: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchStats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/habits/stats/summary`);
  if (!res.ok) {
    throw new Error(`Failed to fetch stats: ${res.statusText}`);
  }
  return res.json();
}

export async function createHabit(data: {
  name: string;
  category: HabitCategory;
  targetValue: number;
  unit: string;
}): Promise<Habit> {
  const res = await fetch(`${API_BASE}/habits`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to create habit");
  }
  return res.json();
}

export async function updateHabit(
  id: string,
  data: Partial<{
    name: string;
    category: HabitCategory;
    targetValue: number;
    unit: string;
  }>
): Promise<Habit> {
  const res = await fetch(`${API_BASE}/habits/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error("Failed to update habit");
  }
  return res.json();
}

export async function deleteHabit(id: string): Promise<{ message: string; id: string }> {
  const res = await fetch(`${API_BASE}/habits/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error("Failed to delete habit");
  }
  return res.json();
}

export async function toggleHabit(
  id: string,
  date: string,
  completed?: boolean
): Promise<{ habitId: string; date: string; completed: boolean; value: number }> {
  const res = await fetch(`${API_BASE}/habits/${id}/toggle`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date, completed }),
  });
  if (!res.ok) {
    throw new Error("Failed to toggle habit");
  }
  return res.json();
}

export async function logHabit(
  id: string,
  date: string,
  value: number,
  completed?: boolean
): Promise<{ habitId: string; date: string; value: number; completed: boolean }> {
  const res = await fetch(`${API_BASE}/habits/${id}/log`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date, value, completed }),
  });
  if (!res.ok) {
    throw new Error("Failed to log habit");
  }
  return res.json();
}

export async function seedHabits(): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE}/habits/seed`, {
    method: "POST",
  });
  if (!res.ok) {
    throw new Error("Failed to seed habits");
  }
  return res.json();
}
