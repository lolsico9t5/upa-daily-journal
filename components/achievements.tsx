"use client";

export default function Achievements({
 score,
 water,
}:{
 score:number;
 water:number;
}) {

 const badges:string[] = [];

 if(score >= 50)
   badges.push("🏆 Wellness Hero");

 if(score >= 75)
   badges.push("🌟 Health Champion");

 if(water >= 2000)
   badges.push("💧 Hydration Hero");

 return (
 <section className="panel">

 <h2>Achievements</h2>

 {
 badges.length === 0
 ?
 <p>No achievements unlocked</p>
 :
 badges.map(b => (
 <p key={b}>{b}</p>
 ))
 }

 </section>
 );
}
