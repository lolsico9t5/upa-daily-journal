import { Journal, waterTotal } from "@/lib/journal";

export function getWellnessScore(
  j: Journal,
  day: string
) {
  let score = 0;

  const water = waterTotal(j, day);

  if (water >= 2000)
    score += 25;

  const steps =
    (j.walks ?? [])
      .filter(w => w.date === day)
      .reduce((sum, w) => sum + w.count, 0);

  if (steps >= 8000)
    score += 25;

  const workoutDone =
    j.workouts.some(
      w =>
        w.date === day &&
        w.status === "complete"
    );

  if (workoutDone)
    score += 25;

  const habitsDone =
    j.ticks.filter(
      h => h.date === day
    ).length;

  if (habitsDone >= 2)
    score += 25;

  return score;
}
