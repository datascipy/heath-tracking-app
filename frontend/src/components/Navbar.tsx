import React from "react";
import { Activity, Plus, Sparkles, ChevronLeft, ChevronRight, Calendar } from "lucide-react";

interface NavbarProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  onOpenAddModal: () => void;
  onSeedData: () => void;
  isSeeding: boolean;
  habitsCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  selectedDate,
  onDateChange,
  onOpenAddModal,
  onSeedData,
  isSeeding,
  habitsCount,
}) => {
  const getTodayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  };

  const todayStr = getTodayStr();
  const isToday = selectedDate === todayStr;

  const handleShiftDay = (offset: number) => {
    const d = new Date(`${selectedDate}T00:00:00`);
    d.setDate(d.getDate() + offset);
    const nextStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    onDateChange(nextStr);
  };

  const formatDisplayDate = (dateStr: string) => {
    const d = new Date(`${dateStr}T00:00:00`);
    if (dateStr === todayStr) return "Today";
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(yesterday.getDate()).padStart(2, "0")}`;
    if (dateStr === yesterdayStr) return "Yesterday";

    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <header className="sticky top-0 z-30 backdrop-blur-xl bg-slate-950/80 border-b border-slate-800/80 px-4 sm:px-8 py-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 ring-1 ring-emerald-400/30">
              <Activity className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                PulseTrack <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Live</span>
              </h1>
              <p className="text-xs text-slate-400">Daily Health & Habit Tracker</p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              onClick={onOpenAddModal}
              className="p-2 rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition shadow-md font-medium text-sm flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Date Selector Navigation */}
        <div className="flex items-center bg-slate-900/90 border border-slate-800 rounded-2xl p-1 shadow-inner">
          <button
            onClick={() => handleShiftDay(-1)}
            aria-label="Previous day"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="px-4 py-1 flex items-center gap-2 text-sm font-medium">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span className="text-white min-w-[90px] text-center font-semibold">
              {formatDisplayDate(selectedDate)}
            </span>
            <span className="text-xs text-slate-500 hidden sm:inline">
              ({selectedDate})
            </span>
          </div>

          <button
            onClick={() => handleShiftDay(1)}
            aria-label="Next day"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {!isToday && (
            <button
              onClick={() => onDateChange(todayStr)}
              className="ml-2 text-xs bg-slate-800 hover:bg-slate-700 text-emerald-400 px-2.5 py-1.5 rounded-lg transition font-medium border border-slate-700"
            >
              Go to Today
            </button>
          )}
        </div>

        {/* Action Buttons */}
        <div className="hidden md:flex items-center gap-3">
          {habitsCount === 0 && (
            <button
              onClick={onSeedData}
              disabled={isSeeding}
              className="px-3.5 py-2 rounded-xl bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700/80 transition text-sm font-medium flex items-center gap-2 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              {isSeeding ? "Seeding..." : "Load Demo Habits"}
            </button>
          )}

          <button
            onClick={onOpenAddModal}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-semibold hover:from-emerald-400 hover:to-teal-300 transition shadow-lg shadow-emerald-500/20 text-sm flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            New Habit
          </button>
        </div>
      </div>
    </header>
  );
};
