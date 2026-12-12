export type Category =
  | "Tasks"
  | "Habits"
  | "Gym"
  | "Food"
  | "Steps"
  | "Water"
  | "Supplements";
export const categories: Category[] = [
  "Tasks",
  "Habits",
  "Gym",
  "Food",
  "Steps",
  "Water",
  "Supplements",
];
export type Schedule = {
  kind: "once" | "daily" | "weekdays" | "weekly" | "interval";
  days: number[];
  target: number;
};
export type Task = {
  id: string;
  name: string;
  date: string;
  notes: string;
  priority: string;
  category: string;
  time: string;
  schedule: Schedule;
  subtasks: string[];
  created: string;
};
export type Completion = {
  id: string;
  occurrence: string;
  date: string;
  at: string;
};
export type Habit = {
  id: string;
  name: string;
  notes: string;
  start: string;
  changes: { from: string; schedule: Schedule }[];
  pauses: { from: string; until: string | null }[];
  archived: string | null;
};
export type SetEntry = {
  reps: string;
  weight: string;
  minutes: string;
  kind: string;
};
export type Exercise = {
  name: string;
  type: string;
  notes: string;
  sets: SetEntry[];
};
export type Workout = {
  id: string;
  name: string;
  date: string;
  status: "planned" | "draft" | "complete";
  unit: string;
  notes: string;
  exercises: Exercise[];
  task: string;
  habit: string;
  start: string;
  end: string;
};
export type Walk = {
  id: string;
  date: string;
  count: number;
  source: "manual" | "phone";
};
export type Food = {
  basis?: "100g";
  name: string;
  quantity: string;
  unit: string;
  kcal: string;
  protein: string;
  carbs: string;
  fat: string;
  source: string;
};
export type Meal = {
  id: string;
  date: string;
  time: string;
  type: string;
  notes: string;
  foods: Food[];
};
export type WaterEntry = { id: string; date: string; ml: number; time: string };
export type Supplement = {
  id: string;
  name: string;
  start: string;
  retired: string | null;
  taken: string[];
};
export type MoodEntry = {
 id: string;
 date: string;
 mood: "Happy" | "Good" | "Neutral" | "Sad" | "Stressed";
};
export const waterTotal = (j: Journal, day: string) =>
  (j.water ?? []).reduce(
    (sum, entry) => (entry.date === day ? sum + entry.ml : sum),
    0,
  );
export const supplementOn = (item: Supplement, day: string) =>
  item.taken.includes(day) ||
  (item.start <= day && (!item.retired || day < item.retired));

export type Journal = {
  water?: WaterEntry[];
  moods?: MoodEntry[];
  supplements?: Supplement[];
  walks?: Walk[];
  tasks: Task[];
  checks: Completion[];
  steps: string[];
  habits: Habit[];
  ticks: Completion[];
  workouts: Workout[];
  routines: Workout[];
  meals: Meal[];
  savedMeals: Meal[];
  prefs: {
    unit: string;
    largeText?: boolean;
    calories: boolean;
    categories: Category[];
  };
};
export const blank = (): Journal => ({
  water: [],
  moods: [],
  supplements: [],
  tasks: [],
  checks: [],
  steps: [],
  habits: [],
  ticks: [],
  workouts: [],
  routines: [],
  meals: [],
  savedMeals: [],
  prefs: { unit: "kg", calories: true, categories: [...categories] },
});
export const id = () => crypto.randomUUID();
export const schedule = (kind: Schedule["kind"] = "once"): Schedule => ({
  kind,
  days: [1, 3, 5],
  target: 3,
});
export function dateKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function asDate(s: string) {
  return new Date(s + "T12:00:00");
}
export function shift(s: string, days: number) {
  let d = asDate(s);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}
export function monday(s: string) {
  return shift(s, -((asDate(s).getDay() + 6) % 7));
}
export function label(s: string, full = false) {
  return asDate(s).toLocaleDateString(
    undefined,
    full
      ? { weekday: "long", day: "numeric", month: "long", year: "numeric" }
      : { day: "numeric", month: "short", year: "numeric" },
  );
}
export function dates(start: string, end: string) {
  let out: string[] = [];
  for (let d = start; d <= end; d = shift(d, 1)) out.push(d);
  return out;
}
export function scheduled(s: Schedule, start: string, day: string) {
  if (day < start) return false;
  switch (s.kind) {
    case "once":
      return day === start;
    case "weekdays":
      return s.days.includes(asDate(day).getDay());
    case "interval":
      return (
        Math.round(
          (asDate(day).getTime() - asDate(start).getTime()) / 86400000,
        ) %
          s.target ===
        0
      );
    default:
      return true;
  }
}
export function habitSchedule(h: Habit, d: string) {
  return (
    h.changes.filter((x) => x.from <= d).at(-1)?.schedule ??
    h.changes[0].schedule
  );
}
export function available(h: Habit, d: string) {
  return (
    d >= h.start &&
    (!h.archived || h.archived > d) &&
    !h.pauses.some((p) => p.from <= d && (!p.until || d < p.until))
  );
}
export function habitDue(h: Habit, d: string) {
  return available(h, d) && scheduled(habitSchedule(h, d), h.start, d);
}
export function completions(j: Journal, kind: "tasks" | "habits") {
  const events = new Map<string, Completion>();
  const list = kind === "tasks" ? j.checks : j.ticks;
  for (const e of list) events.set(e.id + "/" + e.occurrence, e);
  for (const w of j.workouts) {
    const link = kind === "tasks" ? w.task : w.habit;
    if (w.status === "complete" && link && !events.has(link + "/" + w.date))
      events.set(link + "/" + w.date, {
        id: link,
        date: w.date,
        at: w.date,
        occurrence: w.date,
      });
  }
  return [...events.values()];
}
export function activity(j: Journal) {
  const map = new Map<
    string,
    Record<Category, { id: string; name: string }[]>
  >();
  function add(d: string, c: Category, key: string, name: string) {
    const day = map.get(d) ?? {
      Tasks: [],
      Habits: [],
      Gym: [],
      Food: [],
      Steps: [],
      Water: [],
      Supplements: [],
    };
    day[c].push({ id: key, name });
    map.set(d, day);
  }
  for (const [kind, cat] of [
    ["tasks", "Tasks"],
    ["habits", "Habits"],
  ] as const) {
    const names = new Map(j[kind].map((x) => [x.id, x.name]));
    for (const e of completions(j, kind)) {
      const name = names.get(e.id);
      if (name) add(e.date, cat, e.id, name);
    }
  }
  j.workouts
    .filter((w) => w.status === "complete")
    .forEach((w) => add(w.date, "Gym", w.id, w.name));
  j.meals.forEach((m) =>
    add(
      m.date,
      "Food",
      m.id,
      m.type + " · " + m.foods.map((f) => f.name).join(", "),
    ),
  );
  for (const walk of j.walks ?? [])
    add(
      walk.date,
      "Steps",
      walk.id,
      walk.count.toLocaleString() +
        " steps · " +
        (walk.source === "phone" ? "Phone estimate" : "Manual entry"),
    );
  for (const entry of j.water ?? [])
    add(
      entry.date,
      "Water",
      entry.id,
      entry.ml.toLocaleString() + " mL of water",
    );
  for (const item of j.supplements ?? []) {
    for (const date of item.taken) add(date, "Supplements", item.id, item.name);
  }
  return map;
}
export function streak(h: Habit, done: Set<string>, today = dateKey()) {
  let current = 0,
    longest = 0,
    period = "",
    hits = 0,
    eligible = 0,
    target = 0;
  function closeWeek(open = false) {
    if (eligible && target) {
      if (hits >= target) current++;
      else if (!open) current = 0;
      longest = Math.max(longest, current);
    }
    hits = 0;
    eligible = 0;
    target = 0;
  }
  for (const d of dates(h.start, today)) {
    const wk = monday(d);
    if (period && wk !== period) closeWeek();
    period = wk;
    if (!habitDue(h, d)) continue;
    const s = habitSchedule(h, d);
    if (s.kind === "weekly") {
      eligible++;
      hits += Number(done.has(d));
      target = s.target;
      continue;
    }
    if (done.has(d)) current++;
    else if (d < today) current = 0;
    longest = Math.max(current, longest);
  }
  if (target) {
    if (hits >= target) {
      current++;
      longest = Math.max(longest, current);
    }
  }
  return { current, longest };
}
export function nutrients(
  foods: Food[],
  key: "kcal" | "protein" | "carbs" | "fat",
) {
  let known = foods.filter(
    (f) => f[key] !== "" && Number.isFinite(Number(f[key])),
  );
  return {
    value: known.reduce((n, f) => n + Number(f.quantity) * Number(f[key]), 0),
    partial: known.length < foods.length,
    has: known.length > 0,
  };
}
export const newSet = (): SetEntry => ({
  reps: "",
  weight: "",
  minutes: "",
  kind: "Working",
});
export const newExercise = (): Exercise => ({
  name: "",
  type: "Weighted",
  notes: "",
  sets: [newSet()],
});
export const newFood = (): Food => ({
  name: "",
  quantity: "1",
  unit: "serving",
  kcal: "",
  protein: "",
  carbs: "",
  fat: "",
  source: "",
});
export function replace<T extends { id: string }>(items: T[], item: T) {
  return items.some((x) => x.id === item.id)
    ? items.map((x) => (x.id === item.id ? item : x))
    : [...items, item];
}

export function scopeCategory(j: Journal, scope: string): Category {
  if (scope.startsWith("supplement:")) return "Supplements";
  if (scope.startsWith("task:")) return "Tasks";
  if (scope.startsWith("exercise:")) return "Gym";
  if (scope.startsWith("food:")) return "Food";
  return categories.includes(scope as Category)
    ? (scope as Category)
    : "Habits";
}
export function scopeName(j: Journal, scope: string) {
  if (scope.startsWith("supplement:"))
    return (
      j.supplements?.find((s) => s.id === scope.slice(11))?.name ?? "Supplement"
    );
  if (scope.startsWith("task:"))
    return j.tasks.find((t) => t.id === scope.slice(5))?.name ?? "Task";
  if (scope.startsWith("exercise:") || scope.startsWith("food:"))
    return scope.slice(scope.indexOf(":") + 1);
  return j.habits.find((h) => h.id === scope)?.name ?? scope;
}
export function scopeMatch(j: Journal, scope: string, key: string) {
  if (scope === "Master" || categories.includes(scope as Category)) return true;
  if (scope.startsWith("supplement:")) return key === scope.slice(11);
  if (scope.startsWith("task:")) return key === scope.slice(5);
  if (scope.startsWith("exercise:"))
    return !!j.workouts
      .find((w) => w.id === key)
      ?.exercises.some((e) => e.name === scope.slice(9));
  if (scope.startsWith("food:"))
    return !!j.meals
      .find((m) => m.id === key)
      ?.foods.some((f) => f.name === scope.slice(5));
  return scope === key;
}
