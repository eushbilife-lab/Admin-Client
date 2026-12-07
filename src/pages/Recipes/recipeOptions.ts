export const TIME_UNITS = [
  { id: "min", label: "Minutes" },
  { id: "hr", label: "Hours" },
];

export const CALORIE_UNITS = [
  { id: "kcal", label: "kcal" },
  { id: "cal", label: "cal" },
  { id: "kJ", label: "kJ" },
];

export const DIFFICULTIES = [
  { id: "easy", label: "Easy" },
  { id: "normal", label: "Normal" },
  { id: "advanced", label: "Advanced" },
];

export const COOK_TIMES = [
  { id: "under-15", label: "Under 15 min" },
  { id: "15-30", label: "15–30 min" },
  { id: "30-60", label: "30–60 min" },
  { id: "60-plus", label: "60+ min" },
];

export const COOKING_METHODS = [
  { id: "slow-cooker", label: "Slow cooker" },
  { id: "no-cook", label: "No cook" },
  { id: "pressure-cooker", label: "Pressure cooker" },
  { id: "oven-baked", label: "Oven baked" },
  { id: "one-pot", label: "One pot" },
  { id: "microwave", label: "Microwave" },
  { id: "instant-pot", label: "Instant Pot" },
  { id: "crock-pot", label: "Crock pot" },
  { id: "bbq", label: "BBQ" },
  { id: "air-fryer", label: "Air fryer" },
];

export function methodLabel(id: string) {
  return COOKING_METHODS.find((row) => row.id === id)?.label || id;
}

export function cookTimeLabel(id: string) {
  return COOK_TIMES.find((row) => row.id === id)?.label || id;
}

export function difficultyLabel(id?: string) {
  if (id === "medium") return "Normal";
  if (id === "hard") return "Advanced";
  return DIFFICULTIES.find((row) => row.id === id)?.label || "Easy";
}

export function displayCookTime(recipe: { cookTime?: string; cookMinutes?: number }) {
  if (COOK_TIMES.some((row) => row.id === recipe.cookTime)) {
    return cookTimeLabel(String(recipe.cookTime));
  }
  return cookTimeLabel(cookTimeFromMinutes(Number(recipe.cookMinutes) || 0));
}

export function cookMinutesOf(id: string) {
  if (id === "under-15") return 14;
  if (id === "15-30") return 30;
  if (id === "30-60") return 60;
  return 61;
}

export function cookTimeFromMinutes(minutes: number) {
  if (minutes < 15) return "under-15";
  if (minutes <= 30) return "15-30";
  if (minutes <= 60) return "30-60";
  return "60-plus";
}

export function asMinutes(amount: number, unit: string) {
  const n = Math.max(0, Number(amount) || 0);
  return unit === "hr" ? Math.round(n * 60) : Math.round(n);
}
