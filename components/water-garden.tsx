"use client";

export default function WaterGarden({
 water,
}:{
 water:number
}) {

 let plant = "🌱";

 if (water >= 500)
   plant = "🌿";

 if (water >= 1000)
   plant = "🪴";

 if (water >= 2000)
   plant = "🌸";

 return (
   <section className="panel">
     <h2>Water Garden</h2>

     <div
       style={{
         fontSize:"70px",
         textAlign:"center"
       }}
     >
       {plant}
     </div>

     <p style={{textAlign:"center"}}>
       {water} mL logged
     </p>
   </section>
 );
}
