"use client";

type Props = {
  mood: string;
  saveMood: (mood: string) => void;
};

export default function MoodTracker({
  mood,
  saveMood,
}: Props) {
  const current =
    mood === "Happy"
      ? "😀"
      : mood === "Good"
      ? "🙂"
      : mood === "Sad"
      ? "☹️"
      : mood === "Stressed"
      ? "😫"
      : "😐";

  return (
    <section className="panel">
      <h2>Mood Tracker</h2>

      <div
        style={{
          textAlign: "center",
          fontSize: "70px",
        }}
      >
        {current}
      </div>

      <p
        style={{
          textAlign: "center",
          fontWeight: "bold",
        }}
      >
        Current Mood: {mood}
      </p>

      <div
        style={{
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        <button onClick={() => saveMood("Happy")}>
          😀
        </button>

        <button onClick={() => saveMood("Good")}>
          🙂
        </button>

        <button onClick={() => saveMood("Neutral")}>
          😐
        </button>

        <button onClick={() => saveMood("Sad")}>
          ☹️
        </button>

        <button onClick={() => saveMood("Stressed")}>
          😫
        </button>
      </div>
    </section>
  );
}
