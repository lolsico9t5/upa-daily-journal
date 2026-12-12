"use client";

type Props = {
  score: number;
  water: number;
  steps: number;
  workouts: number;
  habits: number;
};

export default function WellnessAnalysis({
  score,
  water,
  steps,
  workouts,
  habits,
}: Props) {

  function hydration() {
    if (water >= 2000)
      return "✅ Excellent";

    if (water >= 1000)
      return "⚠ Moderate";

    return "❌ Low";
  }

  function activity() {
    if (steps >= 8000)
      return "✅ Active";

    if (steps >= 4000)
      return "⚠ Average";

    return "❌ Low";
  }

  function exercise() {
    return workouts > 0
      ? "✅ Completed"
      : "❌ Not Completed";
  }

  function habitStatus() {
    return habits >= 2
      ? "✅ Consistent"
      : "⚠ Needs Improvement";
  }

  return (
    <section className="panel">

      <h2>Wellness Analysis</h2>

      <div className="record">
        <span>Hydration</span>
        <strong>{hydration()}</strong>
      </div>

      <div className="record">
        <span>Activity</span>
        <strong>{activity()}</strong>
      </div>

      <div className="record">
        <span>Exercise</span>
        <strong>{exercise()}</strong>
      </div>

      <div className="record">
        <span>Habits</span>
        <strong>{habitStatus()}</strong>
      </div>

      <div className="record">
        <span>Overall Score</span>
        <strong>{score}/100</strong>
      </div>

    </section>
  );
}
