import type {FuelRun} from './fueling';
export function monthlyFuelReport(runs:FuelRun[],month:string,now=Date.now()){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))return {daily:[],totals:[]};
 const start=Date.parse(month+'-01T00:00:00Z'),d=new Date(start),end=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1);
 type Row={name:string;date:string;hours:number;provisional:boolean;estimated:boolean;fuel:Map<string,{name:string;quantity:number}>;intervals:[number,number][]};
 const rows=new Map<string,Row>();
 function row(name:string,date:string){const k=JSON.stringify([name.toLowerCase(),date]);let r=rows.get(k);if(!r){r={name,date,hours:0,provisional:false,estimated:false,fuel:new Map(),intervals:[]};rows.set(k,r);}return r;}
 for(const run of runs){for(const name of run.members){const a=run.attendance?.find(a=>a.member===name);const from=Math.max(start,Date.parse(a?.start||run.start)),to=Math.min(end,now,Date.parse(a?.end||run.end||new Date(now).toISOString()));if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from)continue;for(let cursor=from;cursor<to;){const day=new Date(cursor).toISOString().slice(0,10),next=Math.min(to,Date.parse(day+'T00:00:00Z')+86400000);const r=row(name,day);r.intervals.push([cursor,next]);r.provisional||=!(a?.end||run.end);r.estimated||=!!a?.estimatedEnd||!a?.start||!a?.end;cursor=next;}}
 const when=Date.parse(run.start);if(when>=start&&when<end&&when<=now)for(const e of run.entries.filter(e=>e.kind==='jump')){const r=row(e.member,new Date(when).toISOString().slice(0,10)),key=e.fuel.trim().toLowerCase(),f=r.fuel.get(key)||{name:e.fuel,quantity:0};f.quantity+=e.quantity;r.fuel.set(key,f);}}
 for(const r of rows.values()){const sorted=r.intervals.sort((a,b)=>a[0]-b[0]);let left=0,right=0,total=0;for(const [a,b] of sorted){if(a>right){total+=right-left;left=a;right=b;}else right=Math.max(right,b);}r.hours=(total+right-left)/3600000;}
 const daily=[...rows.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name)).map(({intervals,...r})=>({...r,fuel:[...r.fuel.values()]}));
 const sums=new Map<string,{name:string;hours:number;provisional:boolean;estimated:boolean;fuel:Map<string,{name:string;quantity:number}>}>();for(const r of daily){const key=r.name.toLowerCase(),t=sums.get(key)||{name:r.name,hours:0,provisional:false,estimated:false,fuel:new Map()};t.hours+=r.hours;t.provisional||=r.provisional;t.estimated||=r.estimated;for(const f of r.fuel){const k=f.name.toLowerCase(),v=t.fuel.get(k)||{name:f.name,quantity:0};v.quantity+=f.quantity;t.fuel.set(k,v);}sums.set(key,t);}
 return {daily,totals:[...sums.values()].sort((a,b)=>a.name.localeCompare(b.name)).map(r=>({...r,fuel:[...r.fuel.values()]}))};
}
