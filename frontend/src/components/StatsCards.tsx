import React from "react";
import { CheckCircle2, Flame, TrendingUp, Award } from "lucide-react";
import type { DashboardStats } from "../types";

interface StatsCardsProps {
  stats: DashboardStats | null;
}

export const StatsCards: React.FC<StatsCardsProps> = ({ stats }) => {
  const completionRate = stats?.todayCompletionRate ?? 0;
  const completed = stats?.completedTodayCount ?? 0;
  const total = stats?.totalHabits ?? 0;
  const bestStreak = stats?.bestCurrentStreak ?? 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Today Completion Card */}
      <div className="relative overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-lg group hover:border-emerald-500/40 transition">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Today's Progress
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-white">{completionRate}%</span>
          <span className="text-xs text-slate-400">completed</span>
        </div>
        {/* Progress bar */}
        <div className="w-full h-2 bg-slate-800 rounded-full mt-3 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500 ease-out rounded-full"
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </div>

      {/* Habits Count Card */}
      <div className="relative overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-lg group hover:border-teal-500/40 transition">
        <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Habits Done
          </span>
          <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-white">
            {completed} <span className="text-slate-500 text-xl font-normal">/ {total}</span>
          </span>
        </div>
        <p className="text-xs text-slate-400 mt-2">
          {total === 0
            ? "No habits created yet"
            : completed === total
            ? "🎉 All daily goals achieved!"
            : `${total - completed} remaining today`}
        </p>
      </div>

      {/* Best Streak Card */}
      <div className="relative overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-lg group hover:border-amber-500/40 transition">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Best Active Streak
          </span>
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Flame className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-amber-400">{bestStreak}</span>
          <span className="text-sm text-slate-300 font-medium">Days</span>
        </div>
        <p className="text-xs text-slate-400 mt-2">
          {bestStreak > 0
            ? "Consistency creates momentum!"
            : "Complete daily habits to start a streak"}
        </p>
      </div>

      {/* Consistency Level */}
      <div className="relative overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-lg group hover:border-indigo-500/40 transition">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Health Pulse Score
          </span>
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Award className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-indigo-300">
            {completionRate >= 80 ? "Superb" : completionRate >= 50 ? "Solid" : total === 0 ? "--" : "Building"}
          </span>
        </div>
        <p className="text-xs text-slate-400 mt-2">
          Based on today's active execution
        </p>
      </div>
    </div>
  );
};
