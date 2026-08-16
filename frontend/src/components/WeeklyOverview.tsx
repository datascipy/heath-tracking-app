import React from "react";
import { BarChart3, PieChart } from "lucide-react";
import type { DashboardStats } from "../types";

interface WeeklyOverviewProps {
  stats: DashboardStats | null;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export const WeeklyOverview: React.FC<WeeklyOverviewProps> = ({
  stats,
  selectedDate,
  onSelectDate,
}) => {
  const weekly = stats?.weeklyTrend ?? [];
  const categoryStats = stats?.categoryStats ?? {};

  const formatDayOfWeek = (dateStr: string) => {
    const d = new Date(`${dateStr}T00:00:00`);
    return d.toLocaleDateString("en-US", { weekday: "short" });
  };

  const formatShortDate = (dateStr: string) => {
    const d = new Date(`${dateStr}T00:00:00`);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case "water":
        return "bg-blue-500/20 text-blue-400 border-blue-500/30";
      case "exercise":
        return "bg-amber-500/20 text-amber-400 border-amber-500/30";
      case "sleep":
        return "bg-purple-500/20 text-purple-400 border-purple-500/30";
      case "nutrition":
        return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
      case "mindfulness":
        return "bg-teal-500/20 text-teal-400 border-teal-500/30";
      case "productivity":
        return "bg-rose-500/20 text-rose-400 border-rose-500/30";
      default:
        return "bg-slate-500/20 text-slate-400 border-slate-500/30";
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* 7-Day Completion Bar Chart */}
      <div className="lg:col-span-2 bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">7-Day Completion Trend</h3>
          </div>
          <span className="text-xs text-slate-400">Click a bar to view that day</span>
        </div>

        {weekly.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            No history recorded yet
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end pt-4 pb-2">
            {weekly.map((day) => {
              const isSelected = day.date === selectedDate;
              const rate = day.completionRate;
              const barHeight = Math.max(12, rate);

              return (
                <button
                  key={day.date}
                  onClick={() => onSelectDate(day.date)}
                  className={`group flex flex-col items-center gap-2 transition rounded-xl p-2 focus:outline-none ${
                    isSelected
                      ? "bg-slate-800/90 ring-1 ring-emerald-500/50"
                      : "hover:bg-slate-800/40"
                  }`}
                >
                  <span className="text-[11px] font-semibold text-slate-400 group-hover:text-white transition">
                    {rate}%
                  </span>

                  {/* Bar */}
                  <div className="w-full max-w-[32px] h-28 bg-slate-800/80 rounded-xl flex items-end p-1 overflow-hidden">
                    <div
                      className={`w-full rounded-lg transition-all duration-500 ease-out ${
                        rate === 100
                          ? "bg-gradient-to-t from-emerald-500 to-teal-400 shadow-md shadow-emerald-500/20"
                          : rate > 0
                          ? "bg-gradient-to-t from-emerald-600 to-emerald-400"
                          : "bg-slate-700/50"
                      }`}
                      style={{ height: `${barHeight}%` }}
                    />
                  </div>

                  <div className="text-center">
                    <p className={`text-xs font-semibold ${isSelected ? "text-emerald-400" : "text-slate-300"}`}>
                      {formatDayOfWeek(day.date)}
                    </p>
                    <p className="text-[10px] text-slate-500">{formatShortDate(day.date)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Category Breakdown */}
      <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <PieChart className="w-4 h-4 text-teal-400" />
            <h3 className="text-sm font-semibold text-white">Categories Overview</h3>
          </div>

          {Object.keys(categoryStats).length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">
              No categories active yet
            </p>
          ) : (
            <div className="space-y-2.5">
              {Object.entries(categoryStats).map(([cat, item]) => {
                const percent =
                  item.total > 0 ? Math.round((item.completedToday / item.total) * 100) : 0;
                return (
                  <div
                    key={cat}
                    className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-lg font-medium capitalize border ${getCategoryColor(
                          cat
                        )}`}
                      >
                        {cat}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-400 font-mono">
                        {item.completedToday}/{item.total} done
                      </span>
                      <span className="text-xs font-bold text-white min-w-[32px] text-right">
                        {percent}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <p className="text-[11px] text-slate-500 mt-4 text-center">
          Track balanced habits across body, mind & sleep
        </p>
      </div>
    </div>
  );
};
