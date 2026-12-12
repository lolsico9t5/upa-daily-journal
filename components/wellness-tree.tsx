"use client";

export default function WellnessTree({
  score,
}: {
  score: number;
}) {
  const color =
    score >= 75
      ? "#2e7d32"
      : score >= 50
      ? "#4caf50"
      : score >= 25
      ? "#8bc34a"
      : "#795548";

  return (
    <section className="panel">
      <h2>Wellness Tree</h2>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          marginTop: "10px",
        }}
      >
        <svg width="180" height="220">
          <rect
            x="80"
            y="120"
            width="20"
            height="70"
            fill="#7b4f2c"
          />

          {score >= 25 && (
            <circle
              cx="90"
              cy="100"
              r="30"
              fill={color}
            />
          )}

          {score >= 50 && (
            <circle
              cx="60"
              cy="90"
              r="25"
              fill={color}
            />
          )}

          {score >= 75 && (
            <circle
              cx="120"
              cy="90"
              r="25"
              fill={color}
            />
          )}
        </svg>
      </div>

      <p
        style={{
          textAlign: "center",
          fontWeight: "bold",
        }}
      >
        Wellness Score: {score}
      </p>
    </section>
  );
}
