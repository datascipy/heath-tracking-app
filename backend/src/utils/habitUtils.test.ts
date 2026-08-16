import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateStreaks,
  getPastDates,
  getTodayDateString,
} from "./habitUtils.js";

describe("habitUtils - Streak & Date Calculations", () => {
  it("should return 0 streak for empty logs", () => {
    const result = calculateStreaks([]);
    assert.deepEqual(result, { currentStreak: 0, longestStreak: 0 });
  });

  it("should correctly calculate active streak including today", () => {
    const today = getTodayDateString();
    const d1 = new Date();
    d1.setDate(d1.getDate() - 1);
    const yesterday = `${d1.getFullYear()}-${String(d1.getMonth() + 1).padStart(2, "0")}-${String(d1.getDate()).padStart(2, "0")}`;

    const logs = [
      { date: today, completed: true },
      { date: yesterday, completed: true },
    ];

    const { currentStreak, longestStreak } = calculateStreaks(logs);
    assert.equal(currentStreak, 2);
    assert.equal(longestStreak, 2);
  });

  it("should calculate active streak starting from yesterday if today is not logged yet", () => {
    const d1 = new Date();
    d1.setDate(d1.getDate() - 1);
    const yesterday = `${d1.getFullYear()}-${String(d1.getMonth() + 1).padStart(2, "0")}-${String(d1.getDate()).padStart(2, "0")}`;

    const d2 = new Date();
    d2.setDate(d2.getDate() - 2);
    const dayBefore = `${d2.getFullYear()}-${String(d2.getMonth() + 1).padStart(2, "0")}-${String(d2.getDate()).padStart(2, "0")}`;

    const logs = [
      { date: yesterday, completed: true },
      { date: dayBefore, completed: true },
    ];

    const { currentStreak, longestStreak } = calculateStreaks(logs);
    assert.equal(currentStreak, 2);
    assert.equal(longestStreak, 2);
  });

  it("should accurately track longest historical streak when current streak breaks", () => {
    const today = getTodayDateString();

    const logs = [
      // Current streak: 1 (today)
      { date: today, completed: true },
      // Break: yesterday missing
      // Historical 3-day streak:
      { date: "2026-01-01", completed: true },
      { date: "2026-01-02", completed: true },
      { date: "2026-01-03", completed: true },
    ];

    const { currentStreak, longestStreak } = calculateStreaks(logs);
    assert.equal(currentStreak, 1);
    assert.equal(longestStreak, 3);
  });

  it("should generate exact N past dates list in YYYY-MM-DD", () => {
    const dates = getPastDates(7, "2026-08-15");
    assert.equal(dates.length, 7);
    assert.equal(dates[dates.length - 1], "2026-08-15");
    assert.equal(dates[0], "2026-08-09");
  });
});
