export type DenRecord={id:string;name:string;location:string;owner:string;notes:string};
export type SkyhookRecord={id:string;name:string;location:string;player:string;emptiedAt:string;items:string;notes:string};
export function validateOperations(dens:unknown,skyhooks:unknown){
 const text=(v:unknown,max:number,required=false)=>typeof v==='string'&&v.length<=max&&(!required||!!v.trim());
 function list(v:unknown){if(v===undefined)return [];if(!Array.isArray(v)||v.length>250)throw Error('Maximum 250 records per section.');const ids=new Set();for(const r of v){if(!r||!text(r.id,50,true)||ids.has(r.id))throw Error('Invalid or duplicate record ID.');ids.add(r.id);}return v;}
 const denRows=list(dens).map((r:DenRecord)=>{if(!text(r.name,160,true)||!text(r.location,160,true)||!text(r.owner,160,true)||!text(r.notes,2000))throw Error('Each den needs a name, location, and owner.');return {id:r.id,name:r.name.trim(),location:r.location.trim(),owner:r.owner.trim(),notes:r.notes.trim()};});
 const skyRows=list(skyhooks).map((r:SkyhookRecord)=>{if(!text(r.name,160,true)||!text(r.location,160,true)||!text(r.player,100,true)||!text(r.emptiedAt,50,true)||!Number.isFinite(Date.parse(r.emptiedAt))||!text(r.items,1000)||!text(r.notes,2000))throw Error('Each skyhook needs a name, location, player, and valid time emptied.');return {id:r.id,name:r.name.trim(),location:r.location.trim(),player:r.player.trim(),emptiedAt:new Date(r.emptiedAt).toISOString(),items:r.items.trim(),notes:r.notes.trim()};});
 return {dens:denRows,skyhooks:skyRows};
}
