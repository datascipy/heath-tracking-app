import { useState, useEffect, useCallback } from "react";
import { Navbar } from "./components/Navbar";
import { StatsCards } from "./components/StatsCards";
import { WeeklyOverview } from "./components/WeeklyOverview";
import { HabitCard } from "./components/HabitCard";
import { AddHabitModal } from "./components/AddHabitModal";
import {
  fetchHabits,
  fetchStats,
  createHabit,
  updateHabit,
  deleteHabit,
  toggleHabit,
  logHabit,
  seedHabits,
} from "./services/api";
import type { Habit, HabitCategory, DashboardStats } from "./types";
import { Sparkles, Plus, CheckCircle2, AlertCircle } from "lucide-react";

export function App() {
  const getTodayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  };

  const [selectedDate, setSelectedDate] = useState<string>(getTodayStr());
  const [habits, setHabits] = useState<Habit[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<HabitCategory | "all">("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [isSeeding, setIsSeeding] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = useCallback(async (date: string) => {
    try {
      setLoading(true);
      setError(null);
      const [habitsRes, statsRes] = await Promise.all([
        fetchHabits(date),
        fetchStats(),
      ]);
      setHabits(habitsRes.habits);
      setStats(statsRes);
    } catch (err: unknown) {
      console.error(err);
      setError("Unable to connect to backend server. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(selectedDate);
  }, [selectedDate, loadData]);

  // Toggle habit completion
  const handleToggleHabit = async (id: string, date: string, currentStatus: boolean) => {
    try {
      // Optimistic update
      setHabits((prev) =>
        prev.map((h) =>
          h.id === id
            ? {
                ...h,
                isCompleted: !currentStatus,
                currentValue: !currentStatus ? h.targetValue : 0,
                currentStreak: !currentStatus ? h.currentStreak + 1 : Math.max(0, h.currentStreak - 1),
              }
            : h
        )
      );

      await toggleHabit(id, date);
      if (!currentStatus) {
        showToast("🌟 Great job! Habit completed for the day.");
      }
      // Refresh stats
      const statsRes = await fetchStats();
      setStats(statsRes);
    } catch (err: unknown) {
      console.error("Toggle failed:", err);
      loadData(selectedDate);
    }
  };

  // Adjust numeric progress value
  const handleLogProgress = async (id: string, date: string, newValue: number) => {
    try {
      const habit = habits.find((h) => h.id === id);
      const isCompleted = habit ? newValue >= habit.targetValue : false;

      // Optimistic update
      setHabits((prev) =>
        prev.map((h) =>
          h.id === id
            ? {
                ...h,
                currentValue: newValue,
                isCompleted,
              }
            : h
        )
      );

      await logHabit(id, date, newValue);
      const statsRes = await fetchStats();
      setStats(statsRes);
    } catch (err: unknown) {
      console.error("Progress log failed:", err);
      loadData(selectedDate);
    }
  };

  // Create / Update habit
  const handleSaveHabit = async (data: {
    name: string;
    category: HabitCategory;
    targetValue: number;
    unit: string;
  }) => {
    if (editingHabit) {
      await updateHabit(editingHabit.id, data);
      showToast("Habit updated successfully");
    } else {
      await createHabit(data);
      showToast("New habit created!");
    }
    await loadData(selectedDate);
    setEditingHabit(null);
  };

  // Delete habit
  const handleDeleteHabit = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this habit and all its logged history?")) {
      return;
    }
    try {
      await deleteHabit(id);
      showToast("Habit deleted");
      await loadData(selectedDate);
    } catch (err: unknown) {
      console.error("Delete failed:", err);
    }
  };

  // Seed sample starter data
  const handleSeedData = async () => {
    try {
      setIsSeeding(true);
      await seedHabits();
      showToast("Sample health habits loaded!");
      await loadData(selectedDate);
    } catch (err: unknown) {
      console.error("Seeding failed:", err);
    } finally {
      setIsSeeding(false);
    }
  };

  const filteredHabits = habits.filter((h) => {
    if (categoryFilter === "all") return true;
    return h.category === categoryFilter;
  });

  const categories: { id: HabitCategory | "all"; label: string }[] = [
    { id: "all", label: "All Habits" },
    { id: "water", label: "Hydration" },
    { id: "exercise", label: "Exercise" },
    { id: "sleep", label: "Sleep" },
    { id: "nutrition", label: "Nutrition" },
    { id: "mindfulness", label: "Mindfulness" },
    { id: "productivity", label: "Focus" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-500 text-slate-950 font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 animate-bounce-short border border-emerald-400">
          <CheckCircle2 className="w-5 h-5" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Navigation Bar */}
      <Navbar
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        onOpenAddModal={() => {
          setEditingHabit(null);
          setIsAddModalOpen(true);
        }}
        onSeedData={handleSeedData}
        isSeeding={isSeeding}
        habitsCount={habits.length}
      />

      {/* Main Content Dashboard */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => loadData(selectedDate)}
              className="text-xs bg-rose-500/20 hover:bg-rose-500/30 px-3 py-1.5 rounded-xl text-rose-200 transition font-medium"
            >
              Retry
            </button>
          </div>
        )}

        {/* Stats Summary Cards */}
        <StatsCards stats={stats} />

        {/* Weekly Trend Overview */}
        <WeeklyOverview
          stats={stats}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />

        {/* Habits Section */}
        <div className="space-y-4">
          {/* Section Header & Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Daily Habits
                <span className="text-xs font-normal text-slate-400 font-mono">
                  ({filteredHabits.length} {filteredHabits.length === 1 ? "habit" : "habits"})
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Check off your habits for {selectedDate}
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`text-xs px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition ${
                    categoryFilter === cat.id
                      ? "bg-emerald-500 text-slate-950 shadow-md font-semibold"
                      : "bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Habits Grid */}
          {loading && habits.length === 0 ? (
            <div className="py-16 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm">Loading your habits...</p>
            </div>
          ) : filteredHabits.length === 0 ? (
            <div className="py-16 px-4 text-center rounded-3xl bg-slate-900/40 border border-dashed border-slate-800 flex flex-col items-center justify-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-800/80 flex items-center justify-center text-slate-400">
                <Sparkles className="w-6 h-6 text-emerald-400" />
              </div>
              <div className="max-w-md">
                <h3 className="text-base font-bold text-white">No habits found</h3>
                <p className="text-xs text-slate-400 mt-1">
                  {habits.length === 0
                    ? "Start tracking your healthy lifestyle by creating your first daily habit or loading the demo set."
                    : "No habits match this category filter."}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {habits.length === 0 && (
                  <button
                    onClick={handleSeedData}
                    disabled={isSeeding}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition border border-slate-700 flex items-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    {isSeeding ? "Loading..." : "Load Demo Habits"}
                  </button>
                )}
                <button
                  onClick={() => {
                    setEditingHabit(null);
                    setIsAddModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition flex items-center gap-1.5 shadow-lg shadow-emerald-500/20"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  Create Habit
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredHabits.map((habit) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  selectedDate={selectedDate}
                  onToggle={handleToggleHabit}
                  onLogProgress={handleLogProgress}
                  onEdit={(h) => {
                    setEditingHabit(h);
                    setIsAddModalOpen(true);
                  }}
                  onDelete={handleDeleteHabit}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Add / Edit Habit Modal */}
      <AddHabitModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingHabit(null);
        }}
        onSubmit={handleSaveHabit}
        initialData={editingHabit}
      />
    </div>
  );
}

export default App;
