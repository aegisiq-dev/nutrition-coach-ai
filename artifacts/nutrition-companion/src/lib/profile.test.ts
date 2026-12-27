import { describe, expect, test } from "bun:test";

import {
  EMPTY_ACCOUNT_FIELDS,
  accountToForm,
  ageFromDateOfBirth,
  estimateDailyCalories,
  formToChanges,
  parseList,
  passwordProblem,
  toDateOfBirth,
  validateSections,
} from "./profile";

const now = new Date(2026, 11, 27);
const filled = {
  ...accountToForm(EMPTY_ACCOUNT_FIELDS),
  name: "Test Person",
  birthDay: "5",
  birthMonth: "3",
  birthYear: "1996",
  gender: "female" as const,
  country: "Pakistan",
  city: "Lahore",
  weight: "70",
  height: "165",
  targetWeight: "64",
};

describe("profile rules", () => {
  test("age counts completed years only", () => {
    expect(ageFromDateOfBirth("1996-12-27", now)).toBe(30);
    expect(ageFromDateOfBirth("1996-12-28", now)).toBe(29);
  });

  test("impossible dates are rejected", () => {
    expect(toDateOfBirth("31", "2", "1990")).toBeNull();
    expect(toDateOfBirth("5", "3", "1996")).toBe("1996-03-05");
  });

  test("required personal fields are reported", () => {
    const errors = validateSections(accountToForm(EMPTY_ACCOUNT_FIELDS), ["personal"], "kg", now);
    expect(Object.keys(errors).sort()).toEqual(["city", "country", "dateOfBirth", "gender", "name"]);
    expect(validateSections(filled, ["personal", "body"], "kg", now)).toEqual({});
  });

  test("under-13s cannot register a profile", () => {
    const errors = validateSections({ ...filled, birthYear: "2015" }, ["personal"], "kg", now);
    expect(errors.dateOfBirth).toContain("at least 13");
  });

  test("measurements must be in range", () => {
    const errors = validateSections({ ...filled, weight: "10", height: "", targetWeight: "400" }, ["body"]);
    expect(Object.keys(errors).sort()).toEqual(["height", "targetWeight", "weight"]);
  });

  test("meal times are optional but must be valid 24-hour times", () => {
    const base = { ...filled, activityLevel: "light" as const, routine: "desk" as const };
    expect(validateSections(base, ["lifestyle"])).toEqual({});
    expect(validateSections({ ...base, breakfastTime: "8:30", dinnerTime: "25:00" }, ["lifestyle"])).toEqual({
      dinnerTime: "Use 24-hour time, like 08:30",
    });
    expect(formToChanges({ ...base, breakfastTime: "8:30" }, ["lifestyle"]).mealTimes).toEqual({ breakfast: "08:30" });
  });

  test("health conditions are never saved without consent", () => {
    const form = { ...filled, healthConsent: false, healthConsiderations: ["Diabetes"] };
    expect(validateSections(form, ["health"]).healthConsent).toBeDefined();
    expect(formToChanges(form, ["health"]).healthConsiderations).toEqual([]);
    expect(formToChanges({ ...form, healthConsent: true }, ["health"]).healthConsiderations).toEqual(["Diabetes"]);
  });

  test("lists are trimmed and de-duplicated", () => {
    expect(parseList(" Okra, karela ,, okra\nLiver")).toEqual(["Okra", "karela", "Liver"]);
  });

  test("calorie estimate follows Mifflin-St Jeor with activity and goal", () => {
    const base = { weightKg: 70, heightCm: 165, age: 30, gender: "female", activityLevel: "light" } as const;
    // resting 1420.25 kcal x 1.375 = 1952.8
    expect(estimateDailyCalories({ ...base, goal: "maintain" })).toBe(1950);
    expect(estimateDailyCalories({ ...base, goal: "lose" })).toBe(1450);
    expect(estimateDailyCalories({ ...base, weightKg: 40, heightCm: 150, activityLevel: "sedentary", goal: "lose" })).toBe(1200);
  });

  test("passwords need at least 8 characters", () => {
    expect(passwordProblem("short")).toBeDefined();
    expect(passwordProblem("longenough")).toBeUndefined();
  });
});
