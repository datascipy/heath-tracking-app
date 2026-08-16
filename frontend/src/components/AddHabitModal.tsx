import React, { useState, useEffect } from "react";
import { X, Droplets, Moon, Zap, Apple, Sparkles, Target, Star } from "lucide-react";
import type { Habit, HabitCategory } from "../types";

interface AddHabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    category: HabitCategory;
    targetValue: number;
    unit: string;
  }) => Promise<void>;
  initialData?: Habit | null;
}

const CATEGORIES: { id: HabitCategory; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "water", label: "Hydration", icon: Droplets },
  { id: "exercise", label: "Exercise", icon: Zap },
  { id: "sleep", label: "Sleep", icon: Moon },
  { id: "nutrition", label: "Nutrition", icon: Apple },
  { id: "mindfulness", label: "Mindfulness", icon: Sparkles },
  { id: "productivity", label: "Focus", icon: Target },
  { id: "general", label: "General", icon: Star },
];

const UNIT_PRESETS = ["times", "mins", "hours", "ml", "steps", "glasses", "pages", "km"];

export const AddHabitModal: React.FC<AddHabitModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}) => {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<HabitCategory>("general");
  const [targetValue, setTargetValue] = useState(1);
  const [unit, setUnit] = useState("times");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setCategory(initialData.category);
      setTargetValue(initialData.targetValue);
      setUnit(initialData.unit);
    } else {
      setName("");
      setCategory("general");
      setTargetValue(1);
      setUnit("times");
    }
    setError(null);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter a habit name");
      return;
    }
    if (targetValue <= 0) {
      setError("Target value must be at least 1");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onSubmit({
        name: name.trim(),
        category,
        targetValue,
        unit: unit.trim() || "times",
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save habit");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden">
        {/* Top glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-bold text-white">
              {initialData ? "Edit Habit" : "Create New Habit"}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Set clear goals to build lasting healthy routines
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Habit Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Habit Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. 2.5L Water, Morning Run, Read 10 Pages..."
              className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/50 text-sm transition"
              autoFocus
            />
          </div>

          {/* Category Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs font-medium transition ${
                      isSelected
                        ? "bg-emerald-500/15 border-emerald-500 text-emerald-300 shadow-sm"
                        : "bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily Goal Target & Unit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Target Value
              </label>
              <input
                type="number"
                min="1"
                value={targetValue}
                onChange={(e) => setTargetValue(parseInt(e.target.value) || 1)}
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-white focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/50 text-sm transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Unit
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="times, mins, ml..."
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-white focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/50 text-sm transition"
              />
            </div>
          </div>

          {/* Unit Presets */}
          <div>
            <span className="text-[11px] text-slate-400 block mb-1.5">Quick unit presets:</span>
            <div className="flex flex-wrap gap-1.5">
              {UNIT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setUnit(preset)}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition ${
                    unit === preset
                      ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-medium"
                      : "bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-bold hover:from-emerald-400 hover:to-teal-300 transition shadow-lg shadow-emerald-500/20 text-sm disabled:opacity-50"
            >
              {isSubmitting
                ? "Saving..."
                : initialData
                ? "Update Habit"
                : "Create Habit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
