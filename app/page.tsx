"use client";
import { useState, useEffect, useMemo, useRef, type ReactNode } from "react";
import { getWellnessScore } from "@/lib/wellness";
import WaterGarden
from "@/components/water-garden";
import Achievements
from "@/components/achievements";
import MoodTracker from "@/components/mood-tracker";
import MoodHistory
from "@/components/mood-history";
import WellnessAnalysis
from "@/components/wellness-analysis";
import {
  Droplets,
  Bell,
  Plus,
  CalendarDays,
  Camera,
  ChevronRight,
  Cloud,
  HardDrive,
  X,
} from "lucide-react";
import {
  type Journal,
  waterTotal,
  type Task,
  type Habit,
  type Workout,
  type Meal,
  type Category,
  blank,
  categories,
  id,
  newFood,
  dateKey,
  shift,
  label,
  monday,
  asDate,
  dates,
  scheduled,
  habitSchedule,
  habitDue,
  available,
  streak,
  completions,
  activity,
  replace,
  nutrients,
  scopeCategory,
  scopeMatch,
  scopeName,
} from "@/lib/journal";
import { Modal, PlannerForm, Field } from "@/components/journal-fields";
import { WorkoutEditor, workoutBlank } from "@/components/workout-editor";
import { MealEditor } from "@/components/meal-editor";
import { Heatmap } from "@/components/activity-map";
import { Wordmark, ThemeSwitch } from "@/components/identity";
import { AccountLink } from "@/components/account-link";
import { Welcome } from "@/components/welcome";
import { Trends } from "@/components/trends";
import WellnessTree from "@/components/wellness-tree";
import { useWalking, Walking } from "@/components/walking";
import { useJournal } from "@/components/use-journal";
import { WaterLog, SupplementList } from "@/components/daily-care";
import {
  useWaterReminder,
  ReminderSettings,
} from "@/components/water-reminder";
import { JournalLoading } from "@/components/journal-loading";
import { VaultGate } from "@/components/vault-gate";
const pages = [
  "Today",
  "Checklist",
  "Habits",
  "Gym",
  "Food",
  "Progress",
  "Steps",
  "Water",
  "Settings",
] as const;
type Page = (typeof pages)[number];
const pageNames: Record<Page, string> = {
  Today: "Today",
  Checklist: "Tasks",
  Habits: "Habits",
  Gym: "Workouts",
  Food: "Meals",
  Progress: "Progress",
  Steps: "Steps",
  Water: "Water",
  Settings: "Settings",
};
const phonePages: Page[] = ["Today", "Gym", "Food", "Progress"];
type Dialog =
  | { type: "task"; item?: Task }
  | { type: "habit"; item?: Habit }
  | { type: "workout"; item: Workout }
  | { type: "meal"; item: Meal; photo?: boolean }
  | { type: "day"; date: string; scope: string }
  | { type: "quick" }
  | null;
function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      <div className="sectionHead">
        <div className="inlineTitle">
          <h2>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
function Quick({
  children,
  onClick,
  primary = false,
}: {
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button className={primary ? "primary" : "action"} onClick={onClick}>
      {children}
    </button>
  );
}
function Tick() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 8.6l3.6 3.4 7.4-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export default function App() {
  const {
    j,
    mode,
    email,
    busy,
    error,
    commit,
    load,
    vaultState,
    recoveryKey,
    vaultError,
    hasLegacy,
    setup,
    finishSetup,
    unlock,
    recover,
  } = useJournal();
  const [page, setPage] = useState<Page>("Today"),
    [day, setDay] = useState(""),
    [dialog, setDialog] = useState<Dialog>(null),
    [menu, setMenu] = useState(false),
    [filter, setFilter] = useState("Selected day"),
    [q, setQ] = useState(""),
    [map, setMap] = useState("Master"),
    [summary, setSummary] = useState("Week"),
    [msg, setMsg] = useState("");
  const menuPanel = useRef<HTMLElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const tracker = useWalking();
  const [welcome, setWelcome] = useState<boolean | null>(false);
  const reminder = useWaterReminder(
    welcome === false &&
      vaultState === "open" &&
      (mode === "local" || mode === "account"),
  );
  const [gymSupplements, setGymSupplements] = useState(false);
  const today = dateKey();
  const todayMood =
  (j.moods ?? [])
    .find(m => m.date === day)
    ?.mood ?? "Neutral";
  const wellnessScore = getWellnessScore(j, day);
  const todaySteps =
  (j.walks ?? [])
    .filter(w => w.date === day)
    .reduce((n,w)=>n+w.count,0);

const todayWorkouts =
  j.workouts.filter(
    w =>
      w.date === day &&
      w.status === "complete"
  ).length;

const todayHabits =
  j.ticks.filter(
    t => t.date === day
  ).length;
  useEffect(() => {
    setDay(dateKey());
    function location() {
      const n = decodeURIComponent(window.location.hash.slice(1));
      setWelcome(!n || n === "Welcome");
      setGymSupplements(n === "Gym/Supplements");
      window.scrollTo(0, 0);
      setDialog(null);
      setPage(
        n === "Gym/Supplements"
          ? "Gym"
          : pages.includes(n as Page)
            ? (n as Page)
            : "Today",
      );
      setQ("");
      setMenu(false);
    }
    location();
    window.addEventListener("hashchange", location);
    return () => window.removeEventListener("hashchange", location);
  }, []);
  useEffect(() => {
    if (msg) {
      const t = setTimeout(() => setMsg(""), 2600);
      return () => clearTimeout(t);
    }
  }, [msg]);
  function openSupplements() {
    window.location.hash = "Gym/Supplements";
    setGymSupplements(true);
    setPage("Gym");
    setDialog(null);
    setMenu(false);
  }
  function nav(p: Page) {
    setWelcome(false);
    window.location.hash = p;
    setPage(p);
    setMenu(false);
    setQ("");
    setDialog(null);
    window.scrollTo(0, 0);
  }
  const events = useMemo(() => activity(j), [j]),
    checks = useMemo(() => completions(j, "tasks"), [j]),
    ticks = useMemo(() => completions(j, "habits"), [j]);
  useEffect(() => {
    document.documentElement.classList.toggle("largeText", !!j.prefs.largeText);
  }, [j.prefs.largeText]);
  useEffect(() => {
    if (!menu) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const mobile = window.matchMedia("(max-width:760px)");
    const closeOnDesktop = () => {
      if (!mobile.matches) setMenu(false);
    };
    menuPanel.current
      ?.querySelector<HTMLButtonElement>(".drawerClose")
      ?.focus();
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenu(false);
        return;
      }
      if (e.key !== "Tab") return;
      const controls = menuPanel.current?.querySelectorAll<HTMLElement>(
        "a[href],button:not([disabled])",
      );
      if (!controls?.length) return;
      const first = controls[0],
        last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    mobile.addEventListener("change", closeOnDesktop);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      mobile.removeEventListener("change", closeOnDesktop);
      document.body.style.overflow = previousOverflow;
      menuTrigger.current?.focus({ preventScroll: true });
    };
  }, [menu]);
  if (welcome === null) return <JournalLoading />;
  if (welcome)
    return (
      <Welcome
        mode={mode}
        email={email}
        day={day ? today : ""}
        onOpenToday={() => setDay(dateKey())}
      />
    );
  if (!day) return <JournalLoading />;
  if (
    (mode === "local" || mode === "account") &&
    (vaultState === "setup" || vaultState === "locked")
  )
    return (
      <VaultGate
        state={vaultState}
        recoveryKey={recoveryKey}
        error={vaultError}
        hasLegacy={hasLegacy}
        onSetup={setup}
        onFinish={finishSetup}
        onUnlock={unlock}
        onRecover={recover}
      />
    );
  const dayEvents = events.get(day),
    tasks = j.tasks.filter((t) => scheduled(t.schedule, t.date, day)),
    habits = j.habits.filter((h) => habitDue(h, day)),
    sessions = [...j.workouts].sort((a, b) => b.date.localeCompare(a.date)),
    work = sessions.filter((w) => w.date === day),
    meals = j.meals.filter((m) => m.date === day);
  const doneTask = (key: string, d: string) =>
      checks.some((c) => c.id === key && c.occurrence === d),
    doneHabit = (key: string, d: string) =>
      ticks.some((c) => c.id === key && c.date === d);
  const finished =
    tasks.filter((t) => doneTask(t.id, day)).length +
    habits.filter((h) => doneHabit(h.id, day)).length;
  async function save(next: Journal, message: string, close = true) {
    if (await commit(next)) {
      if (close) setDialog(null);
      setMsg(message);
    }
  }
  function saveMood(mood: string) {
  const moods = j.moods ?? [];
  void save(
    {
      ...j,
      moods: [
        ...moods.filter(
          m => m.date !== day
        ),
        {
          id: id(),
          date: day,
          mood,
        },
      ],
    },
    "Mood saved",
    false
  );
}
  async function logGlass(date: string) {
    if (date > dateKey()) return false;
    const now = new Date();
    const ok = await commit({
      ...j,
      water: [
        ...(j.water ?? []),
        { id: id(), date, ml: 250, time: now.toTimeString().slice(0, 5) },
      ],
    });
    if (ok) {
      setMsg("250 mL of water logged");
      if (date === dateKey() && reminder.alarm.due) reminder.dismiss();
    }
    return ok;
  }
  function toggle(kind: "tasks" | "habits", key: string, d: string) {
    if (d > today) return;
    const linked = j.workouts.find(
      (w) =>
        w.status === "complete" &&
        w.date === d &&
        (kind === "tasks" ? w.task : w.habit) === key,
    );
    if (linked) {
      setDialog({ type: "workout", item: linked });
      setMsg("Edit the linked session to change its completion.");
      return;
    }
    const bucket = kind === "tasks" ? "checks" : "ticks",
      exists = j[bucket].some((c) => c.id === key && c.occurrence === d);
    const list = exists
      ? j[bucket].filter((c) => c.id !== key || c.occurrence !== d)
      : [
          ...j[bucket],
          {
            id: key,
            occurrence: d,
            date:
              kind === "tasks" && filter === "Overdue" && page === "Checklist"
                ? today
                : d,
            at: new Date().toISOString(),
          },
        ];
    void save(
      { ...j, [bucket]: list },
      exists ? "Completion undone" : "Marked complete",
      false,
    );
  }
  function startWorkout() {
    setDialog({ type: "workout", item: workoutBlank(day, j.prefs.unit) });
  }
  function addMeal(photo = false) {
    setDialog({
      type: "meal",
      photo,
      item: {
        id: id(),
        date: day > today ? today : day,
        time: "",
        type: "Breakfast",
        notes: "",
        foods: [newFood()],
      },
    });
  }
  function openDay(date: string, scope: string) {
    setDialog({ type: "day", date, scope });
  }
  function editEvent(c: Category, key: string, date: string) {
    if (c === "Water" || c === "Supplements") {
      setDay(date);
      if (c === "Water") nav("Water");
      else openSupplements();
      return;
    }
    if (c === "Steps") {
      const w = j.walks?.find((w) => w.id === key);
      if (w) setDay(w.date);
      nav("Steps");
      return;
    }
    if (c === "Gym") {
      const w = j.workouts.find((x) => x.id === key);
      if (w) setDialog({ type: "workout", item: w });
    } else if (c === "Food") {
      const m = j.meals.find((x) => x.id === key);
      if (m) setDialog({ type: "meal", item: m });
    } else if (c === "Tasks")
      setDialog({ type: "task", item: j.tasks.find((x) => x.id === key) });
    else setDialog({ type: "habit", item: j.habits.find((x) => x.id === key) });
  }
  function taskRow(t: Task, d: string) {
    const done = doneTask(t.id, d);
    return (
      <div className="listItem" key={t.id + d}>
        <label className="taskTick">
          <input
            type="checkbox"
            aria-label={"Complete " + t.name}
            disabled={d > today || busy}
            checked={done}
            onChange={() => toggle("tasks", t.id, d)}
          />
        </label>
        <div className="grow">
          <button
            className={"entryName " + (done ? "done" : "")}
            onClick={() => setDialog({ type: "task", item: t })}
          >
            {t.name}
          </button>
          <small>
            {[
              t.category,
              t.priority !== "Normal" ? t.priority + " priority" : "",
              d !== day ? label(d) : "",
              t.time,
              done
                ? "Completed " +
                  label(
                    checks.find((c) => c.id === t.id && c.occurrence === d)!
                      .date,
                  )
                : "",
            ]
              .filter(Boolean)
              .join(", ")}
          </small>
          {t.subtasks.map((s, i) => {
            const key = [t.id, d, i, s].join("/");
            return (
              <label className="subtask" key={key}>
                <input
                  type="checkbox"
                  disabled={d > today}
                  checked={j.steps.includes(key)}
                  onChange={() =>
                    save(
                      {
                        ...j,
                        steps: j.steps.includes(key)
                          ? j.steps.filter((x) => x !== key)
                          : [...j.steps, key],
                      },
                      "Subtask updated",
                      false,
                    )
                  }
                />
                {s}
              </label>
            );
          })}
        </div>
      </div>
    );
  }
  function habitRow(h: Habit, d: string) {
    const done = doneHabit(h.id, d);
    return (
      <div className="listItem" key={h.id}>
        <label className="taskTick">
          <input
            aria-label={"Complete " + h.name}
            type="checkbox"
            checked={done}
            disabled={d > today}
            onChange={() => toggle("habits", h.id, d)}
          />
        </label>
        <button
          className={"entryName " + (done ? "done" : "")}
          onClick={() => setDialog({ type: "habit", item: h })}
        >
          {h.name}
        </button>
        <small className="end">Habit</small>
      </div>
    );
  }
  function foodTotal(
    list: Meal[],
    key: "kcal" | "protein" | "carbs" | "fat" = "kcal",
  ) {
    const n = nutrients(
      list.flatMap((x) => x.foods),
      key,
    );
    return n.has
      ? "≈ " +
          Math.round(n.value * 10) / 10 +
          (key === "kcal" ? " kcal" : " g") +
          (n.partial ? " (partial)" : "")
      : "Unknown";
  }
  function mealRow(m: Meal) {
    return (
      <button
        className="record"
        key={m.id}
        onClick={() => setDialog({ type: "meal", item: m })}
      >
        <div>
          <strong>{m.type}</strong>
          <small>{m.foods.map((f) => f.name).join(", ")}</small>
        </div>
        <span>
          {j.prefs.calories ? foodTotal([m]) : m.time}
          <ChevronRight size={15} />
        </span>
      </button>
    );
  }
  function sessionRow(w: Workout) {
    const setCount = w.exercises.reduce(
      (count, exercise) => count + exercise.sets.length,
      0,
    );
    return (
      <div className="session" key={w.id}>
        <button
          className="record workoutRecord"
          onClick={() => setDialog({ type: "workout", item: w })}
        >
          <span className="workoutName">
            <strong>{w.name}</strong>
            <small>
              <time dateTime={w.date}>{label(w.date)}</time> ·{" "}
              {w.status === "complete"
                ? "Finished"
                : w.status === "planned"
                  ? "Planned"
                  : "Draft"}
            </small>
          </span>
          <span className="editRecord">Edit</span>
        </button>
        {page === "Gym" && w.exercises.length > 0 && (
          <details className="recordSets">
            <summary>
              {w.exercises.length}{" "}
              {w.exercises.length === 1 ? "exercise" : "exercises"}, {setCount}{" "}
              {setCount === 1 ? "set" : "sets"}
            </summary>
            {w.exercises.map((exercise, i) => (
              <table key={i}>
                <caption>{exercise.name || "Unnamed exercise"}</caption>
                <thead>
                  <tr>
                    <th scope="col">Set</th>
                    {exercise.type === "Weighted" && (
                      <th scope="col">Weight</th>
                    )}
                    <th scope="col">
                      {exercise.type === "Timed" ? "Minutes" : "Reps"}
                    </th>
                    <th scope="col">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {exercise.sets.map((set, index) => (
                    <tr key={index}>
                      <th scope="row">{index + 1}</th>
                      {exercise.type === "Weighted" && (
                        <td>
                          {set.weight === "" ? "—" : set.weight + " " + w.unit}
                        </td>
                      )}
                      <td>
                        {(exercise.type === "Timed" ? set.minutes : set.reps) ||
                          "—"}
                      </td>
                      <td>{set.kind}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
          </details>
        )}
        {page === "Gym" && (
          <button
            className="textBtn"
            onClick={() =>
              setDialog({
                type: "workout",
                item: {
                  ...structuredClone(w),
                  id: id(),
                  date: day,
                  status: "draft",
                  task: "",
                  habit: "",
                },
              })
            }
          >
            Repeat workout
          </button>
        )}
      </div>
    );
  }
  const dateInput = (
    <label className="dateInput">
      <CalendarDays size={15} />
      <input
        aria-label="Selected date"
        type="date"
        value={day}
        onChange={(e) => {
          if (e.target.value) setDay(e.target.value);
        }}
      />
    </label>
  );
  const matches = (s: string) => s.toLowerCase().includes(q.toLowerCase());
  const search = (title: string) => (
    <input
      className="search"
      aria-label={title}
      type="search"
      placeholder={title}
      value={q}
      onChange={(e) => setQ(e.target.value)}
    />
  );
  function navItem(p: Page) {
    return (
      <a
        key={p}
        href={"#" + p}
        className={"navItem " + (p === page ? "active" : "")}
        aria-current={p === page ? "page" : undefined}
        onClick={() => setMenu(false)}
      >
        {pageNames[p]}
      </a>
    );
  }
  const taskList = () => {
    const rows: { t: Task; d: string }[] = [];
    for (const t of j.tasks.filter((t) => matches(t.name))) {
      let ds: string[];
      if (filter === "Completed")
        ds = checks.filter((c) => c.id === t.id).map((c) => c.occurrence);
      else if (filter === "Upcoming") {
        const from = shift(today, 1);
        ds =
          t.schedule.kind === "once"
            ? t.date >= from
              ? [t.date]
              : []
            : dates(
                t.date > from ? t.date : from,
                shift(
                  t.date > from ? t.date : from,
                  Math.max(31, t.schedule.target),
                ),
              )
                .filter((d) => scheduled(t.schedule, t.date, d))
                .slice(0, 1);
      } else if (filter === "Overdue")
        ds = dates(t.date, shift(today, -1)).filter(
          (d) => scheduled(t.schedule, t.date, d) && !doneTask(t.id, d),
        );
      else ds = scheduled(t.schedule, t.date, day) ? [day] : [];
      ds.forEach((d) => rows.push({ t, d }));
    }
    return rows
      .sort((a, b) =>
        filter === "Completed"
          ? b.d.localeCompare(a.d)
          : a.d.localeCompare(b.d),
      )
      .map((r) => taskRow(r.t, r.d));
  };
  const checklist = (full: boolean) => {
    const list = full ? taskList() : tasks.map((t) => taskRow(t, day)),
      hs =
        !full || filter === "Selected day"
          ? habits.filter((h) => matches(h.name)).map((h) => habitRow(h, day))
          : [];
    return (
      <Panel
        title={full ? "Checklist items" : "Daily checklist"}
        action={
          <button
            className="textBtn"
            onClick={() => setDialog({ type: "task" })}
          >
            <Plus size={15} />
            Add task
          </button>
        }
      >
        {list.length + hs.length ? (
          <div>
            {list}
            {hs}
          </div>
        ) : (
          <p className="emptyLine">
            {full
              ? "No tasks match this view."
              : "Nothing on your list for this day."}
          </p>
        )}
        {!full && (
          <div className="panelFooter">
            <span>
              {tasks.length + habits.length > 0 && (
                <progress
                  aria-label="Checklist completion"
                  max={tasks.length + habits.length}
                  value={finished}
                />
              )}
              {tasks.length + habits.length
                ? finished +
                  " of " +
                  (tasks.length + habits.length) +
                  " complete"
                : ""}
            </span>
            <button className="textBtn" onClick={() => nav("Checklist")}>
              All tasks
            </button>
          </div>
        )}
      </Panel>
    );
  };
  const dateBand = (
    <div className="weekBand">
      {dates(monday(day), shift(monday(day), 6)).map((d) => (
        <button
          key={d}
          aria-pressed={day === d}
          className={day === d ? "selected" : ""}
          onClick={() => setDay(d)}
        >
          <span>
            {asDate(d).toLocaleDateString(undefined, { weekday: "short" })}
          </span>
          <b>{asDate(d).getDate()}</b>
          {d === today && <i aria-label="Today" />}
        </button>
      ))}
    </div>
  );
  return (
    <div className="shell">
      <a
        className="skip"
        href="#journal-main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("journal-main")?.focus();
        }}
      >
        Skip to journal
      </a>
      <aside
        ref={menuPanel}
        id="journal-navigation"
        role={menu ? "dialog" : undefined}
        aria-modal={menu || undefined}
        aria-label="All sections"
        className={menu ? "shown" : ""}
      >
        <div className="drawerBrand">
          <Wordmark />
          <button
            className="drawerClose icon"
            aria-label="Close navigation"
            onClick={() => setMenu(false)}
          >
            <X size={20} />
          </button>
        </div>
        <nav className="sidebarNav" aria-label="Sections">
          <small>My day</small>
          {(["Today", "Checklist", "Habits"] as Page[]).map(navItem)}
          <small>My logs</small>
          {(["Gym", "Food", "Water", "Steps"] as Page[]).map(navItem)}
          <small>History</small>
          {navItem("Progress")}
        </nav>
        <div className="sideFoot">
          {navItem("Settings")}
          <div className="storage">
            {mode === "account" ? <Cloud size={15} /> : <HardDrive size={15} />}{" "}
            {mode === "account"
              ? "Private journal"
              : mode === "local"
                ? "On this device"
                : "Journal storage"}
          </div>
        </div>
      </aside>
      {menu && (
        <button
          className="scrim"
          aria-label="Close menu"
          onClick={() => setMenu(false)}
        />
      )}
      <div className="main" inert={menu}>
        <header className="topbar">
          <div className="crumb">
            <span className="phoneBrand">
              <Wordmark />
            </span>
            <span className="crumbPrefix">My journal</span>
          </div>
          <div className="topActions">
            <AccountLink mode={mode} email={email} />
            <ThemeSwitch />
            <button
              className="primary"
              aria-label="Add entry"
              onClick={() => setDialog({ type: "quick" })}
            >
              <Plus size={16} />
              <span className="quickAddText">Add entry</span>
            </button>
          </div>
        </header>
        <main id="journal-main" tabIndex={-1}>
          <div className="pageHead">
            <div>
              {!["Settings", "Progress"].includes(page) && (
                <div className="dateLine">
                  {asDate(day).toLocaleDateString(undefined, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </div>
              )}
              <h1>
                {page === "Today" && day !== today
                  ? "Day log"
                  : pageNames[page]}
              </h1>
            </div>
            {!["Settings", "Progress"].includes(page) && (
              <div className="dateControls">
                {day !== today && (
                  <button onClick={() => setDay(today)}>Back to today</button>
                )}
                {dateInput}
              </div>
            )}
          </div>
          {error && (
            <div className="notice" role="alert">
              {error} <button onClick={load}>Reload records</button>
            </div>
          )}
          {mode === "loading" ? (
            <JournalLoading small />
          ) : mode === "error" ? null : (
            <div inert={busy}>
              {page === "Today" && (
                <>
                  <div className="todayLayout">
                    {dateBand}
                    <div className="todayFocus">
                      <div className="firstList">{checklist(false)}</div>
                    </div>
                    <div className="dashboardGrid" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
                      <div className="stack">

                        <section className="logPanel waterQuick">
                          <h2>
                            <Droplets size={19} />
                            Water
                          </h2>
                          <p>
                            {waterTotal(j, day).toLocaleString()} mL logged for
                            this date.
                          </p>
                          <div className="logButtons">
                            <button
                              disabled={day > today}
                              onClick={() => logGlass(day)}
                            >
                              Add 250 mL
                            </button>
                            <button
                              className="textBtn"
                              onClick={() => nav("Water")}
                            >
                              Log & reminders
                            </button>
                          </div>
                        </section>
                        <SupplementList
                          compact
                          j={j}
                          day={day}
                          save={commit}
                          onOpen={openSupplements}
                        />
                        <WellnessTree
                          score={wellnessScore}
                        />
                        <WaterGarden
                           water={waterTotal(j, day)}
                        />
                        <Achievements
                           score={wellnessScore}
                           water={waterTotal(j, day)}
                        />
                        <MoodTracker
                          mood={todayMood}
                          saveMood={saveMood}
                        />
                        <WellnessAnalysis
                          score={wellnessScore}
                          water={waterTotal(j, day)}
                          steps={todaySteps}
                          workouts={todayWorkouts}
                          habits={todayHabits}
                        />
                      
                        <Panel
                          title="Workouts"
                          action={
                            <button className="textBtn" onClick={startWorkout}>
                              <Plus size={15} />
                              Workout
                            </button>
                          }
                        >
                          {work.length ? (
                            work.map(sessionRow)
                          ) : (
                            <>
                              <p className="emptyLine">No workout scheduled.</p>
                              {sessions.find(
                                (w) => w.status === "complete" && w.date <= day,
                              ) && (
                                <>
                                  <small>Last completed session</small>
                                  {sessionRow(
                                    sessions.find(
                                      (w) =>
                                        w.status === "complete" &&
                                        w.date <= day,
                                    )!,
                                  )}
                                </>
                              )}
                              <button
                                className="textBtn"
                                onClick={startWorkout}
                              >
                                Start workout
                              </button>
                            </>
                          )}
                        </Panel>
                        <Panel
                          title="Meals"
                          action={
                            <button
                              className="textBtn"
                              onClick={() => addMeal()}
                            >
                              <Plus size={15} />
                              Meal
                            </button>
                          }
                        >
                          {meals.length ? (
                            <>
                              {meals.map(mealRow)}
                              <small>
                                Logged food only
                                {j.prefs.calories
                                  ? ", " + foodTotal(meals)
                                  : ""}
                              </small>
                            </>
                          ) : (
                            <p className="emptyLine">
                              No meals logged for this day.
                            </p>
                          )}
                          <button
                            className="textBtn"
                            onClick={() => addMeal(true)}
                          >
                            <Camera size={15} />
                            Upload food photo
                          </button>
                        </Panel>
                      </div>
                    </div>
                    <Heatmap
                      key={day.slice(0, 4)}
                      j={j}
                      day={day}
                      mode="Master"
                      compact
                      openDay={openDay}
                    />
                    <button className="textBtn" onClick={() => nav("Progress")}>
                      View all heatmaps
                    </button>
                  </div>
                </>
              )}
              {page === "Checklist" && (
                <>
                  <div className="toolbar">
                    {search("Search tasks")}
                    <select
                      aria-label="Checklist filter"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    >
                      {["Selected day", "Upcoming", "Overdue", "Completed"].map(
                        (n) => (
                          <option key={n}>{n}</option>
                        ),
                      )}
                    </select>
                  </div>
                  {checklist(true)}
                  <Heatmap j={j} day={day} mode="Tasks" openDay={openDay} />
                </>
              )}
              {page === "Habits" && (
                <>
                  <div className="toolbar">
                    {search("Search habits")}
                    <Quick primary onClick={() => setDialog({ type: "habit" })}>
                      <Plus size={16} />
                      Add habit
                    </Quick>
                  </div>
                  {!j.habits.length && (
                    <p className="empty">
                      Add a habit under Menu, Habits. Its yearly record
                      appears here.
                    </p>
                  )}
                  {j.habits
                    .filter((h) => matches(h.name))
                    .map((h) => {
                      const s = habitSchedule(h, day),
                        done = new Set(
                          ticks.filter((c) => c.id === h.id).map((c) => c.date),
                        ),
                        counts = streak(h, done, today),
                        paused = h.pauses.some((p) => !p.until),
                        unit = s.kind === "weekly" ? "weeks" : "scheduled days";
                      return (
                        <section className="habitBlock" key={h.id}>
                          <div className="sectionHead">
                            <h2>{h.name}</h2>
                            <button
                              className="textBtn"
                              onClick={() =>
                                setDialog({ type: "habit", item: h })
                              }
                            >
                              Edit habit
                            </button>
                          </div>
                          <p>
                            {h.archived
                              ? "Archived"
                              : paused
                                ? "Paused"
                                : s.kind === "weekly"
                                  ? s.target + " days per week"
                                  : s.kind === "weekdays"
                                    ? s.days
                                        .map(
                                          (d) =>
                                            [
                                              "Sun",
                                              "Mon",
                                              "Tue",
                                              "Wed",
                                              "Thu",
                                              "Fri",
                                              "Sat",
                                            ][d],
                                        )
                                        .join(", ")
                                    : "Every day"}
                          </p>
                          <div className="metrics">
                            <span>
                              Current{" "}
                              <b>
                                {counts.current} {unit}
                              </b>
                            </span>
                            <span>
                              Longest{" "}
                              <b>
                                {counts.longest} {unit}
                              </b>
                            </span>
                            <span>
                              {s.kind === "weekly"
                                ? "This week"
                                : "Scheduled to date"}{" "}
                              <b>
                                {s.kind === "weekly"
                                  ? [...done].filter(
                                      (d) =>
                                        d >= monday(day) &&
                                        d <= shift(monday(day), 6),
                                    ).length +
                                    " / " +
                                    s.target
                                  : dates(
                                      h.start,
                                      day > today ? today : day,
                                    ).filter(
                                      (d) => habitDue(h, d) && done.has(d),
                                    ).length +
                                    " / " +
                                    dates(
                                      h.start,
                                      day > today ? today : day,
                                    ).filter((d) => habitDue(h, d)).length}
                              </b>
                            </span>
                          </div>
                          <div className="toolbar">
                            {habitDue(h, day) && day <= today && (
                              <button
                                onClick={() => toggle("habits", h.id, day)}
                              >
                                {done.has(day)
                                  ? "Undo completion"
                                  : "Mark complete"}
                              </button>
                            )}
                            {!h.archived && (
                              <button
                                onClick={() =>
                                  save(
                                    {
                                      ...j,
                                      habits: replace(j.habits, {
                                        ...h,
                                        pauses: paused
                                          ? h.pauses.map((p) =>
                                              p.until
                                                ? p
                                                : { ...p, until: today },
                                            )
                                          : [
                                              ...h.pauses,
                                              { from: today, until: null },
                                            ],
                                      }),
                                    },
                                    "Habit updated",
                                    false,
                                  )
                                }
                              >
                                {paused ? "Resume today" : "Pause today"}
                              </button>
                            )}
                            <button
                              onClick={() =>
                                save(
                                  {
                                    ...j,
                                    habits: replace(j.habits, {
                                      ...h,
                                      archived: h.archived ? null : today,
                                      pauses: h.archived
                                        ? [
                                            ...h.pauses,
                                            { from: h.archived, until: today },
                                          ]
                                        : h.pauses,
                                    }),
                                  },
                                  "Habit updated",
                                  false,
                                )
                              }
                            >
                              {h.archived ? "Restore" : "Archive"}
                            </button>
                          </div>
                          <Heatmap
                            j={j}
                            day={day}
                            mode={h.id}
                            openDay={openDay}
                          />
                        </section>
                      );
                    })}
                </>
              )}
              {page === "Gym" && (
                <nav className="diaryTabs" aria-label="Workout sections">
                  <a
                    href="#Gym"
                    aria-current={!gymSupplements ? "page" : undefined}
                  >
                    Training log
                  </a>
                  <a
                    href="#Gym/Supplements"
                    aria-current={gymSupplements ? "page" : undefined}
                  >
                    Supplements
                  </a>
                </nav>
              )}
              {page === "Gym" && gymSupplements && (
                <>
                  <SupplementList j={j} day={day} save={commit} />
                  <Heatmap
                    j={j}
                    day={day}
                    mode="Supplements"
                    openDay={openDay}
                  />
                </>
              )}
              {page === "Gym" && !gymSupplements && (
                <>
                  <div className="toolbar trainingTools">
                    {search("Search workouts or exercises")}
                    <Quick primary onClick={startWorkout}>
                      <Plus size={16} />
                      Start workout
                    </Quick>
                  </div>
                  <Panel title="Workout history">
                    {sessions
                      .filter(
                        (w) =>
                          matches(w.name) ||
                          w.exercises.some((e) => matches(e.name)),
                      )
                      .map(sessionRow)}
                    {!sessions.some(
                      (w) =>
                        matches(w.name) ||
                        w.exercises.some((e) => matches(e.name)),
                    ) && (
                      <p className="emptyLine">
                        {q.trim()
                          ? "No workouts match your search."
                          : "Your workouts will appear here after you log your first session."}
                      </p>
                    )}
                  </Panel>
                  {q.trim() && (
                    <Panel title="Exercise history">
                      {[
                        ...new Set(
                          sessions
                            .filter((w) => w.status === "complete")
                            .flatMap((w) =>
                              w.exercises
                                .filter(
                                  (e) =>
                                    e.type === "Weighted" && matches(e.name),
                                )
                                .map((e) => e.name),
                            ),
                        ),
                      ].map((name) => {
                        const record = sessions
                          .filter((w) => w.status === "complete")
                          .flatMap((w) =>
                            w.exercises
                              .filter(
                                (e) => e.name === name && e.type === "Weighted",
                              )
                              .flatMap((e) =>
                                e.sets
                                  .filter((s) => s.kind === "Working")
                                  .map((s) => ({
                                    w,
                                    s,
                                    kg:
                                      Number(s.weight) *
                                      (w.unit === "lb" ? 0.45359237 : 1),
                                  })),
                              ),
                          )
                          .sort((a, b) => b.kg - a.kg)[0];
                        return (
                          record && (
                            <p key={name} className="previous">
                              {name}, Heaviest working set {record.s.weight}{" "}
                              {record.w.unit} × {record.s.reps} reps ·{" "}
                              {label(record.w.date)}
                            </p>
                          )
                        );
                      })}
                      {sessions
                        .filter((w) => w.status === "complete")
                        .flatMap((w) =>
                          w.exercises
                            .filter((e) => matches(e.name))
                            .map((e, i) => (
                              <div className="historyRow" key={w.id + i}>
                                <strong>
                                  {e.name}, {label(w.date)}
                                </strong>
                                <small>
                                  {e.sets
                                    .map((s) =>
                                      e.type === "Timed"
                                        ? s.minutes + " min"
                                        : (e.type === "Weighted"
                                            ? s.weight + " " + w.unit + " × "
                                            : "") +
                                          s.reps +
                                          " reps",
                                    )
                                    .join(" / ")}
                                </small>
                                {e.type === "Weighted" &&
                                  e.sets.some((s) => s.kind === "Working") && (
                                    <small>
                                      Session best ·{" "}
                                      {Math.max(
                                        ...e.sets
                                          .filter((s) => s.kind === "Working")
                                          .map((s) => Number(s.weight)),
                                      )}{" "}
                                      {w.unit}
                                    </small>
                                  )}
                              </div>
                            )),
                        )}
                    </Panel>
                  )}
                  <Heatmap j={j} day={day} mode="Gym" openDay={openDay} />
                </>
              )}
              {page === "Food" && (
                <>
                  <div className="toolbar">
                    <Quick primary onClick={() => addMeal()}>
                      <Plus size={16} />
                      Log meal
                    </Quick>
                    <Quick onClick={() => addMeal(true)}>
                      <Camera size={16} />
                      Upload food photo
                    </Quick>
                  </div>
                  <Panel title="Meals logged">
                    {meals.length ? (
                      <>
                        {meals.map(mealRow)}
                        <div className="metrics">
                          {(j.prefs.calories
                            ? (["kcal", "protein", "carbs", "fat"] as const)
                            : (["protein", "carbs", "fat"] as const)
                          ).map((k) => (
                            <span key={k}>
                              {k === "kcal" ? "Energy" : k}
                              <b>{foodTotal(meals, k)}</b>
                            </span>
                          ))}
                        </div>
                        <small>Estimates cover logged food only.</small>
                      </>
                    ) : (
                      <p className="emptyLine">No meals logged for this day.</p>
                    )}
                  </Panel>
                  {j.savedMeals.length > 0 && (
                    <Panel title="Saved meals">
                      {search("Search saved meals")}
                      {j.savedMeals
                        .filter((m) =>
                          matches(
                            m.type + " " + m.foods.map((f) => f.name).join(" "),
                          ),
                        )
                        .map((m) => (
                          <button
                            key={m.id}
                            className="record"
                            onClick={() =>
                              setDialog({
                                type: "meal",
                                item: {
                                  ...structuredClone(m),
                                  id: id(),
                                  date: day,
                                },
                              })
                            }
                          >
                            {m.foods.map((f) => f.name).join(", ")}
                            <Plus size={16} />
                          </button>
                        ))}
                    </Panel>
                  )}
                  <Heatmap j={j} day={day} mode="Food" openDay={openDay} />
                </>
              )}
              {page === "Water" && (
                <>
                  <div className="careColumns">
                    <WaterLog j={j} day={day} save={commit} />
                    <ReminderSettings reminder={reminder} />
                  </div>
                  <Heatmap j={j} day={day} mode="Water" openDay={openDay} />
                </>
              )}
              {page === "Steps" && (
                <>
                  <Walking j={j} day={day} tracker={tracker} commit={commit} />
                  <Heatmap j={j} day={day} mode="Steps" openDay={openDay} />
                </>
              )}
              {page === "Progress" && (
                <>
                  <div className="toolbar">
                    <Field title="Activity view">
                      <select
                        value={map}
                        onChange={(e) => setMap(e.target.value)}
                      >
                        {["Master", ...categories].map((n) => (
                          <option key={n} value={n}>
                            {n === "Master" ? "All activities" : n}
                          </option>
                        ))}
                        {j.habits.map((h) => (
                          <option key={h.id} value={h.id}>
                            Habit, {h.name}
                          </option>
                        ))}
                        <optgroup label="Tasks">
                          {j.tasks.map((t) => (
                            <option key={t.id} value={"task:" + t.id}>
                              {t.name}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Exercises">
                          {[
                            ...new Set(
                              sessions
                                .filter((w) => w.status === "complete")
                                .flatMap((w) => w.exercises.map((e) => e.name)),
                            ),
                          ].map((n) => (
                            <option key={n} value={"exercise:" + n}>
                              {n}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Supplements">
                          {(j.supplements ?? []).map((item) => (
                            <option
                              key={item.id}
                              value={"supplement:" + item.id}
                            >
                              {item.name}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Foods">
                          {[
                            ...new Set(
                              j.meals.flatMap((m) =>
                                m.foods.map((f) => f.name),
                              ),
                            ),
                          ].map((n) => (
                            <option key={n} value={"food:" + n}>
                              {n}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </Field>
                  </div>
                  <Heatmap
                    j={j}
                    day={day}
                    mode={map}
                    openDay={openDay}
                    changeFilters={(cats) =>
                      save(
                        { ...j, prefs: { ...j.prefs, categories: cats } },
                        "Filters saved",
                        false,
                      )
                    }
                  />
                  <Trends j={j} day={day} openDay={openDay} />
                  <Panel title="Wellness Score">
                    <div className="metrics">
                      <span>
                        Today's Score
                          <b>{wellnessScore}/100</b>
                      </span>
                    </div>
                  </Panel>
                  <Panel title="Mood Summary">
                  <p>
                   Total Mood Entries:
                  <b>
                   {" "}
                   {(j.moods ?? []).length}
                  </b>
                  </p>

                  <p>
                  Happy Days:
                  <b>
                   {" "}
                   {
                   (j.moods ?? [])
                    .filter(
                    m => m.mood==="Happy"
                    ).length
                   }
                  </b>
                  </p>

                  <p>
                  Stress Days:
                  <b>
                   {" "}
                   {
                    (j.moods ?? [])
                    .filter(
                    m => m.mood==="Stressed"
                    ).length
                   }
                 </b>
                 </p>
                </Panel>
                  <MoodHistory
                   moods={j.moods ?? []}
                  />
                  <Panel
                    title="Activity summary"
                    action={
                      <select
                        aria-label="Summary period"
                        value={summary}
                        onChange={(e) => setSummary(e.target.value)}
                      >
                        <option>Week</option>
                        <option>Month</option>
                      </select>
                    }
                  >
                    <p className="muted">
                      {label(
                        summary === "Week"
                          ? monday(day)
                          : day.slice(0, 8) + "01",
                      )}{" "}
                      through {label(day)}
                    </p>
                    <div className="metrics">
                      {categories.map((c) => {
                        const start =
                          summary === "Week"
                            ? monday(day)
                            : day.slice(0, 8) + "01";
                        const total = [...events.entries()]
                          .filter(([d]) => d >= start && d <= day)
                          .reduce(
                            (n, [d, v]) =>
                              n +
                              (c === "Food"
                                ? Number(v[c].length > 0)
                                : c === "Steps"
                                  ? (j.walks ?? [])
                                      .filter((w) => w.date === d)
                                      .reduce((sum, w) => sum + w.count, 0)
                                  : c === "Water"
                                    ? waterTotal(j, d)
                                    : v[c].length),
                            0,
                          );
                        return (
                          <span key={c}>
                            {c === "Food"
                              ? "Days with meals"
                              : c === "Water"
                                ? "Water (mL)"
                                : c}
                            <b>{total}</b>
                          </span>
                        );
                      })}
                    </div>
                  </Panel>
                </>
              )}
              {page === "Settings" && (
                <>
                  <Panel title="Journal preferences">
                    <ThemeSwitch settings />
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={!!j.prefs.largeText}
                        onChange={(e) =>
                          save(
                            {
                              ...j,
                              prefs: {
                                ...j.prefs,
                                largeText: e.target.checked,
                              },
                            },
                            "Reading size saved",
                            false,
                          )
                        }
                      />
                      Larger reading text
                    </label>
                    <Field title="Default unit for new workouts">
                      <select
                        value={j.prefs.unit}
                        onChange={(e) =>
                          save(
                            {
                              ...j,
                              prefs: { ...j.prefs, unit: e.target.value },
                            },
                            "Unit saved",
                            false,
                          )
                        }
                      >
                        <option>kg</option>
                        <option>lb</option>
                      </select>
                    </Field>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={j.prefs.calories}
                        onChange={(e) =>
                          save(
                            {
                              ...j,
                              prefs: { ...j.prefs, calories: e.target.checked },
                            },
                            "Preference saved",
                            false,
                          )
                        }
                      />
                      Show calorie totals
                    </label>
                  </Panel>
                  <Panel title="Account">
                    <p>
                      {mode === "account"
                        ? "Your private journal is connected."
                        : "Your journal is saved in this browser."}
                    </p>
                    {mode === "account" && email && (
                      <p className="settingsEmail">
                        <strong>Email</strong> {email}
                      </p>
                    )}
                    <a className="underLink" href="/login">
                      {mode === "account"
                        ? "Manage sign-in"
                        : "Sign in to your account"}
                    </a>
                  </Panel>
                  <ReminderSettings reminder={reminder} />
                  <Panel title="Data and privacy">
                    <p>
                      {mode === "account"
                        ? "Your entries are saved to your private account journal."
                        : "Your entries are saved in this browser on this device. Clearing site data removes them."}{" "}
                      Export a copy to keep a backup. Photo suggestions run on
                      this device by default. Choosing the optional OpenAI
                      analyzer sends the selected photo to OpenAI. UPA saves the
                      meal details you confirm.
                    </p>
                    <div className="toolbar">
                      <button
                        onClick={() => {
                          const url = URL.createObjectURL(
                            new Blob([JSON.stringify(j, null, 2)], {
                              type: "application/json",
                            }),
                          );
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = "upa-" + today + ".json";
                          a.click();
                          setTimeout(() => URL.revokeObjectURL(url), 1000);
                        }}
                      >
                        Export journal
                      </button>
                      <button
                        className="danger"
                        onClick={() => {
                          if (
                            confirm(
                              "Permanently erase all of your journal entries, saved routines and preferences?",
                            )
                          )
                            void commit(blank()).then((ok) => {
                              if (ok) {
                                reminder.stop();
                                setMsg("Journal cleared");
                              }
                            });
                        }}
                      >
                        Erase journal data
                      </button>
                    </div>
                  </Panel>
                </>
              )}
            </div>
          )}
        </main>
      </div>
      <nav className="bottomNav" aria-label="Quick navigation" inert={menu}>
        {phonePages.map(navItem)}
        <button
          ref={menuTrigger}
          type="button"
          className={
            "navItem moreNav " + (!phonePages.includes(page) ? "active" : "")
          }
          aria-controls="journal-navigation"
          aria-expanded={menu}
          aria-haspopup="dialog"
          onClick={() => setMenu(true)}
        >
          More
        </button>
      </nav>
      {reminder.alarm.enabled && reminder.alarm.due && (
        <section
          className="waterNudge"
          role="region"
          aria-label="Water reminder"
        >
          <div role="status">
            <Bell size={18} />
            <strong>Time for a water break</strong>
          </div>
          <div className="logButtons">
            <button
              className="primary"
              disabled={busy}
              onClick={() => logGlass(dateKey())}
            >
              Log 250 mL
            </button>
            <button onClick={reminder.dismiss}>Dismiss</button>
          </div>
        </section>
      )}
      {msg && (
        <div className="toast" role="status">
          <Tick />
          {msg}
        </div>
      )}
      {dialog && (
        <Modal
          title={
            dialog.type === "quick"
              ? "Add an entry"
              : dialog.type === "day"
                ? label(dialog.date, true)
                : dialog.type === "meal"
                  ? "Log meal"
                  : dialog.type === "workout"
                    ? "Workout session"
                    : (dialog.item ? "Edit " : "Add ") + dialog.type
          }
          onClose={() => setDialog(null)}
        >
          {error && (
            <div role="alert" className="notice">
              {error} <button onClick={load}>Reload records</button>
            </div>
          )}
          <div inert={busy}>
            {dialog.type === "quick" && (
              <div className="quickMenu">
                {(
                  [
                    ["Add a task", () => setDialog({ type: "task" })],
                    ["Add a habit", () => setDialog({ type: "habit" })],
                    ["Log a workout", startWorkout],
                    ["Log a meal", () => addMeal()],
                    ["Log water", () => nav("Water")],
                    ["Check supplements", openSupplements],
                  ] as const
                ).map(([name, action]) => (
                  <button key={name} onClick={action}>
                    {name}
                  </button>
                ))}
              </div>
            )}
            {(dialog.type === "task" || dialog.type === "habit") && (
              <PlannerForm
                kind={dialog.type}
                record={dialog.item}
                day={dialog.type === "habit" && dialog.item ? today : day}
                save={(v) =>
                  dialog.type === "task"
                    ? save(
                        { ...j, tasks: replace(j.tasks, v as Task) },
                        "Task saved",
                      )
                    : save(
                        { ...j, habits: replace(j.habits, v as Habit) },
                        "Habit saved",
                      )
                }
                remove={
                  dialog.item
                    ? () => {
                        const key = dialog.item!.id;
                        return dialog.type === "task"
                          ? save(
                              {
                                ...j,
                                tasks: j.tasks.filter((t) => t.id !== key),
                                checks: j.checks.filter((t) => t.id !== key),
                                steps: j.steps.filter(
                                  (s) => !s.startsWith(key + "/"),
                                ),
                                workouts: j.workouts.map((w) =>
                                  w.task === key ? { ...w, task: "" } : w,
                                ),
                              },
                              "Task deleted",
                            )
                          : save(
                              {
                                ...j,
                                habits: j.habits.filter((t) => t.id !== key),
                                ticks: j.ticks.filter((t) => t.id !== key),
                                workouts: j.workouts.map((w) =>
                                  w.habit === key ? { ...w, habit: "" } : w,
                                ),
                              },
                              "Habit deleted",
                            );
                      }
                    : undefined
                }
              />
            )}
            {dialog.type === "workout" && (
              <WorkoutEditor
                j={j}
                initial={dialog.item}
                save={(w, r) =>
                  save(
                    {
                      ...j,
                      workouts: replace(j.workouts, w),
                      routines: r
                        ? replace(j.routines, {
                            ...structuredClone(w),
                            task: "",
                            habit: "",
                          })
                        : j.routines,
                    },
                    w.status === "complete"
                      ? "Workout completed"
                      : "Session saved",
                  )
                }
                remove={
                  j.workouts.some((w) => w.id === dialog.item.id)
                    ? () =>
                        save(
                          {
                            ...j,
                            workouts: j.workouts.filter(
                              (w) => w.id !== dialog.item.id,
                            ),
                          },
                          "Session deleted",
                        )
                    : undefined
                }
              />
            )}
            {dialog.type === "meal" && (
              <MealEditor
                j={j}
                initial={dialog.item}
                photo={!!dialog.photo}
                save={(m, r) =>
                  save(
                    {
                      ...j,
                      meals: replace(j.meals, m),
                      savedMeals: r
                        ? replace(j.savedMeals, structuredClone(m))
                        : j.savedMeals,
                    },
                    "Meal saved",
                  )
                }
                remove={
                  j.meals.some((m) => m.id === dialog.item.id)
                    ? () =>
                        save(
                          {
                            ...j,
                            meals: j.meals.filter(
                              (m) => m.id !== dialog.item.id,
                            ),
                          },
                          "Meal deleted",
                        )
                    : undefined
                }
              />
            )}
            {dialog.type === "day" && (
              <div className="dayDetail">
                {(dialog.scope === "Master"
                  ? j.prefs.categories
                  : [scopeCategory(j, dialog.scope)]
                ).map((c) => {
                  const items =
                    events
                      .get(dialog.date)
                      ?.[c].filter((e) => scopeMatch(j, dialog.scope, e.id)) ??
                    [];
                  const h = j.habits.find((h) => h.id === dialog.scope);
                  const status = h
                    ? dialog.date > today
                      ? "Future"
                      : h.pauses.some(
                            (p) =>
                              p.from <= dialog.date &&
                              (!p.until || dialog.date < p.until),
                          )
                        ? "Paused"
                        : !habitDue(h, dialog.date)
                          ? "Unscheduled"
                          : habitSchedule(h, dialog.date).kind === "weekly"
                            ? "Weekly target"
                            : dialog.date === today
                              ? "Scheduled"
                              : "Missed"
                    : "";
                  
                  return (
                    <section key={c}>
                      <h3>
                        {dialog.scope === "Master"
                          ? c
                          : scopeName(j, dialog.scope)}
                      </h3>
                      {items.length ? (
                        items.map((e, k) => (
                          <button
                            key={e.id + k}
                            className="record"
                            onClick={() => editEvent(c, e.id, dialog.date)}
                          >
                            {e.name}
                            <ChevronRight size={15} />
                          </button>
                        ))
                      ) : (
                        <small>{status || "No activity recorded."}</small>
                      )}
                    </section>
                  );
                })}
                <button
                  onClick={() => {
                    setDay(dialog.date);
                    nav("Today");
                  }}
                >
                  Open this day
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
