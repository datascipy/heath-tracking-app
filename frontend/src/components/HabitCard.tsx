import React, { useState } from "react";
import {
  Check,
  Flame,
  Droplets,
  Moon,
  Zap,
  Apple,
  Sparkles,
  Target,
  Star,
  Trash2,
  Edit2,
  Plus,
  Minus,
} from "lucide-react";
import type { Habit, HabitCategory } from "../types";

interface HabitCardProps {
  habit: Habit;
  selectedDate: string;
  onToggle: (id: string, date: string, currentStatus: boolean) => void;
  onLogProgress: (id: string, date: string, newValue: number) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (id: string) => void;
}

export const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  selectedDate,
  onToggle,
  onLogProgress,
  onEdit,
  onDelete,
}) => {
  const [isAdjusting, setIsAdjusting] = useState(false);

  const getCategoryIcon = (category: HabitCategory) => {
    switch (category) {
      case "water":
        return <Droplets className="w-5 h-5 text-blue-400" />;
      case "sleep":
        return <Moon className="w-5 h-5 text-purple-400" />;
      case "exercise":
        return <Zap className="w-5 h-5 text-amber-400" />;
      case "nutrition":
        return <Apple className="w-5 h-5 text-emerald-400" />;
      case "mindfulness":
        return <Sparkles className="w-5 h-5 text-teal-400" />;
      case "productivity":
        return <Target className="w-5 h-5 text-rose-400" />;
      default:
        return <Star className="w-5 h-5 text-indigo-400" />;
    }
  };

  const getCategoryBadgeClass = (category: HabitCategory) => {
    switch (category) {
      case "water":
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
      case "sleep":
        return "bg-purple-500/10 text-purple-400 border-purple-500/20";
      case "exercise":
        return "bg-amber-500/10 text-amber-400 border-amber-500/20";
      case "nutrition":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
      case "mindfulness":
        return "bg-teal-500/10 text-teal-400 border-teal-500/20";
      case "productivity":
        return "bg-rose-500/10 text-rose-400 border-rose-500/20";
      default:
        return "bg-indigo-500/10 text-indigo-400 border-indigo-500/20";
    }
  };

  const handleStepValue = (delta: number) => {
    const step = habit.targetValue >= 1000 ? 250 : habit.targetValue >= 100 ? 10 : 1;
    const nextVal = Math.max(0, habit.currentValue + delta * step);
    onLogProgress(habit.id, selectedDate, nextVal);
  };

  const isQuantitative = habit.targetValue > 1;
  const progressPercent = Math.min(
    100,
    isQuantitative
      ? Math.round((habit.currentValue / habit.targetValue) * 100)
      : habit.isCompleted
      ? 100
      : 0
  );

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border transition-all duration-300 ${
        habit.isCompleted
          ? "bg-slate-900/90 border-emerald-500/40 shadow-lg shadow-emerald-500/5"
          : "bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900/80 shadow-md"
      }`}
    >
      {/* Top accent glow when completed */}
      {habit.isCompleted && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
      )}

      <div className="p-5">
        {/* Header: Icon, Name, Category, Streak & Actions */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 flex-1 min-w-0">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center border shadow-inner shrink-0 ${getCategoryBadgeClass(
                habit.category
              )}`}
            >
              {getCategoryIcon(habit.category)}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h4
                  className={`font-semibold text-base truncate ${
                    habit.isCompleted ? "text-white line-through decoration-emerald-500/50" : "text-slate-100"
                  }`}
                >
                  {habit.name}
                </h4>
                <span
                  className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md border ${getCategoryBadgeClass(
                    habit.category
                  )}`}
                >
                  {habit.category}
                </span>
              </div>

              <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                <span>
                  Goal: <strong className="text-slate-200">{habit.targetValue} {habit.unit}</strong>
                </span>
                {habit.currentStreak > 0 && (
                  <span className="flex items-center gap-1 text-amber-400 font-medium">
                    <Flame className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {habit.currentStreak}d streak
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Check/Toggle Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onToggle(habit.id, selectedDate, habit.isCompleted)}
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-300 shadow-md ${
                habit.isCompleted
                  ? "bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 shadow-emerald-500/25 ring-2 ring-emerald-400/40 scale-105"
                  : "bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 border border-slate-700 hover:border-emerald-500/40"
              }`}
              title={habit.isCompleted ? "Mark as incomplete" : "Mark as complete"}
            >
              <Check className={`w-5 h-5 stroke-[2.5] ${habit.isCompleted ? "animate-bounce-short" : ""}`} />
            </button>
          </div>
        </div>

        {/* Quantitative Counter / Incremental Slider */}
        {isQuantitative && (
          <div className="mt-4 pt-3 border-t border-slate-800/80">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400">Progress</span>
              <span className="font-mono font-medium text-slate-200">
                {habit.currentValue} / {habit.targetValue} {habit.unit} ({progressPercent}%)
              </span>
            </div>

            {/* Visual Progress Bar */}
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mb-3">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Quick Adjust Buttons */}
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => setIsAdjusting(!isAdjusting)}
                className="text-[11px] text-slate-400 hover:text-emerald-400 transition"
              >
                {isAdjusting ? "Hide fine-tune" : "Adjust log value"}
              </button>

              {isAdjusting && (
                <div className="flex items-center gap-1.5 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
                  <button
                    onClick={() => handleStepValue(-1)}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
                    title="Subtract progress"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-mono font-bold text-white px-2">
                    {habit.currentValue}
                  </span>
                  <button
                    onClick={() => handleStepValue(1)}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
                    title="Add progress"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer: 7-Day Mini Heatmap Dots & Card Actions */}
        <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between">
          {/* Mini 7-day indicators */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-slate-500 font-medium mr-1 hidden sm:inline">Last 7d:</span>
            {habit.recentHistory.map((day) => (
              <div
                key={day.date}
                title={`${day.date}: ${day.completed ? "Completed" : "Not completed"}`}
                className={`w-3 h-3 rounded-full transition-colors ${
                  day.completed
                    ? "bg-emerald-400 shadow-sm shadow-emerald-500/50"
                    : "bg-slate-800"
                }`}
              />
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
            <button
              onClick={() => onEdit(habit)}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
              title="Edit Habit"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDelete(habit.id)}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
              title="Delete Habit"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
