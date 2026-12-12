"use client";

type MoodEntry = {
  id: string;
  date: string;
  mood: string;
};

export default function MoodHistory({
  moods,
}:{
  moods:MoodEntry[];
}) {

  const last30 =
    [...moods]
      .sort((a,b)=>
        b.date.localeCompare(a.date)
      )
      .slice(0,30);

  function emoji(mood:string){

    if(mood==="Happy") return "😀";
    if(mood==="Good") return "🙂";
    if(mood==="Sad") return "☹️";
    if(mood==="Stressed") return "😫";

    return "😐";
  }

  return (
    <section className="panel">

      <h2>Mood History</h2>

      {
        last30.length===0
        ?
        <p>No mood data available.</p>
        :
        last30.map(entry=>(
          <div
            key={entry.id}
            className="record"
          >
            <span>{entry.date}</span>

            <span>
              {emoji(entry.mood)}
              {" "}
              {entry.mood}
            </span>
          </div>
        ))
      }

    </section>
  );
}
