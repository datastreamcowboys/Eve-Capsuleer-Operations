import piCatalog from './pi-catalog.json';
export type MiningRecord={pilot:number;date:string;typeId:number;name:string;quantity:number;system:number};
import type {Facility} from './pi';
export type Pilot = {id:number; name:string};
export type Payment = {id:number; pilot:number; date:string; amount:number; kind:string};
export type Product = {name:string; typeId:number; daily:number; stored:number};
export type Colony = {inventoryUnchanged?:boolean;esi?:{lastModified:string|null;expires:string|null;date:string|null};facilities?:Facility[];fetched?:string;id:number; pilot:number; name:string; type:string; products:Product[]; extractors:{name:string; expires:string; remaining:number}[]; updated:string};
export type Job = {id:number; pilot:number; blueprint:string; activity:number; runs:number; start:string; end:string; status:string; facility:string};
export type Snapshot = {mining?:MiningRecord[];miningUpdated?:Record<string,string>;pilots:Pilot[]; payments:Payment[]; colonies:Colony[]; jobs:Job[]; errors:string[]; updated:string|null};
export const activities:Record<number,string>={1:'Build',3:'Research · TE',4:'Research · ME',5:'Copy',8:'Invention'};
export function demoData():Snapshot {
 const now=Date.now();const date=(h:number)=>new Date(now+h*3600000).toISOString();
 return {pilots:[{id:1,name:'Astra Voss'},{id:2,name:'Kael Orin'},{id:3,name:'Nova Thorne'}],updated:date(0),errors:[],
 payments:Array.from({length:52},(_,i)=>({id:i,pilot:i%3+1,date:date(-i*3.1),amount:(12+(i*7%19))*1000000,kind:i%11===0?'ess_escrow_transfer':'bounty_prizes'})),
 colonies:[['P4-3TJ III','Barren','Mechanical Parts',3689,960,4200],['P4-3TJ V','Temperate','Consumer Electronics',9836,720,1820],['D-W7F0 II','Gas','Coolant',9832,960,2880],['D-W7F0 IV','Lava','Enriched Uranium',44,480,1560],['O-EUHA VI','Oceanic','Water',3645,7680,14800],['O-EUHA II','Storm','Oxygen',3683,7680,22100]].map((p,i)=>({id:i+1,pilot:i%3+1,name:String(p[0]),type:String(p[1]),fetched:date(-.1),facilities:[{id:1000+i*2,typeId:2470,name:'Advanced Industry Facility',factory:true,schematic:{id:Number(Object.entries(piCatalog.recipes).find(([,r])=>r.outputs.some(([id])=>id===Number(p[3])))?.[0]),name:String(p[2]),cycle:i<4?3600:1800},lastCycle:date(-.5),inventory:[],inputs:(Object.values(piCatalog.recipes).find(r=>r.outputs.some(([id])=>id===Number(p[3])))?.inputs||[]).map(([id,quantity])=>({typeId:id,name:(piCatalog.types as Record<string,{name:string}>)[id].name,quantity,facility:1001+i*2})),outputs:[{typeId:Number(p[3]),name:String(p[2]),quantity:Number(p[4])/24,facility:1001+i*2}]},{id:1001+i*2,typeId:2256,name:'Launchpad',factory:false,inventory:[{typeId:Number(p[3]),name:String(p[2]),amount:Number(p[5])},...(Object.values(piCatalog.recipes).find(r=>r.outputs.some(([id])=>id===Number(p[3])))?.inputs||[]).map(([id,quantity])=>({typeId:id,name:(piCatalog.types as Record<string,{name:string}>)[id].name,amount:quantity*(i===0?2:24)}))],inputs:[{typeId:Number(p[3]),name:String(p[2]),quantity:Number(p[4])/24,facility:1000+i*2}],outputs:[]}],products:[{name:String(p[2]),typeId:Number(p[3]),daily:Number(p[4]),stored:Number(p[5])}],extractors:[{name:i<4?'Base Metals':'Aqueous Liquids',expires:date(i===0?-2:i*6+1.5),remaining:i===0?0:42000+i*9000}],updated:date(-.1)})),
 jobs:[['Raven Blueprint',1,5,28],['Ishtar Blueprint',8,10,5],['Antimatter Charge M Blueprint',5,20,12],['Hobgoblin II Blueprint',1,100,9],['Vexor Blueprint',4,1,42],['Scourge Heavy Missile Blueprint',3,1,18],['Caldari Shuttle Blueprint',5,10,-1],['Hammerhead II Blueprint',8,20,3]].map((j,i)=>({id:100+i,pilot:i%3+1,blueprint:String(j[0]),activity:Number(j[1]),runs:Number(j[2]),start:date(-24-i*4),end:date(Number(j[3])),status:'active',facility:i%2?'D-W7F0 · Engineering complex':'P4-3TJ · Industry complex'}))};
}
export function jobState(job:Job,now=Date.now()){return job.status==='paused'?'Paused':job.status==='ready'||new Date(job.end).getTime()<=now?'Ready':'Running';}
export function remaining(date:string,now=Date.now()){const ms=new Date(date).getTime()-now;if(ms<=0)return 'Expired';const m=Math.ceil(ms/60000);return m>=1440?`${Math.floor(m/1440)}d ${Math.floor(m%1440/60)}h`:m>=60?`${Math.floor(m/60)}h ${m%60}m`:`${m}m`;}
export function extractionRemaining(details:{qty_per_cycle:number;cycle_time:number},install:string,expiry:string,now=Date.now()){
 const cycle=details.cycle_time, duration=(Date.parse(expiry)-Date.parse(install))/1000;if(!cycle||!Number.isFinite(duration))return 0;
 const start=Math.max(0,Math.floor((now-Date.parse(install))/1000/cycle));const count=Math.min(10000,Math.floor(duration/cycle));let total=0;
 for(let i=start;i<count;i++){const width=cycle/900,t=(i+.5)*width,phase=details.qty_per_cycle**.7;const noise=Math.max(0,(Math.cos(phase+t/12)+Math.cos(phase/2+t/5)+Math.cos(t/2))/3);total+=Math.max(0,Math.ceil(width*details.qty_per_cycle/(1+t*.012)*(1+.8*noise))-1);}
 return total;
}

