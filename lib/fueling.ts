import {validateOperations,type DenRecord,type SkyhookRecord} from './operations.ts';
export type FuelEntry={kind?:'structure'|'jump';id:string;member:string;structure:string;fuel:string;quantity:number};
export type Attendance={estimatedEnd?:boolean;member:string;start:string;end:string};
export type FuelRun={dens?:DenRecord[];skyhooks?:SkyhookRecord[];attendance?:Attendance[];id:string;name:string;start:string;end:string;members:string[];entries:FuelEntry[];notes:string;revision:number};
export const newFuelRun=():FuelRun=>({id:'',name:'',start:'',end:'',members:[],entries:[],notes:'',revision:0});
export function validateFuelRun(value:unknown):FuelRun{
 const r=value as FuelRun;if(!r||typeof r!=='object')throw Error('Invalid fueling run.');
 const string=(v:unknown,max:number)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
 if(!string(r.name,120))throw Error('Enter a run name (up to 120 characters).');
 if(typeof r.id!=='string'||r.id&&!/^[a-f0-9-]{36}$/.test(r.id))throw Error('Invalid run ID.');
 if(!Number.isSafeInteger(r.revision)||r.revision<0)throw Error('Invalid revision.');
 if(typeof r.start!=='string'||!Number.isFinite(Date.parse(r.start)))throw Error('Enter a valid start time.');
 if(typeof r.end!=='string'||r.end&&(!Number.isFinite(Date.parse(r.end))||Date.parse(r.end)<Date.parse(r.start)))throw Error('End time must be at or after start time.');
 if(!Array.isArray(r.members)||!r.members.length||r.members.length>256||r.members.some(m=>!string(m,100)))throw Error('Add between 1 and 256 fleet members.');
 const members=r.members.map(m=>m.trim());if(new Set(members.map(m=>m.toLowerCase())).size!==members.length)throw Error('Fleet member names must be unique.');
 if(!Array.isArray(r.entries)||r.entries.length>1000)throw Error('Maximum 1,000 fuel entries per run.');
 const ids=new Set<string>();for(const e of r.entries){if(!e||(e.kind!==undefined&&e.kind!=='structure'&&e.kind!=='jump')||!string(e.id,50)||ids.has(e.id)||!members.includes(e.member)||!string(e.structure,160)||!string(e.fuel,100)||!Number.isSafeInteger(e.quantity)||e.quantity<1||e.quantity>1000000000)throw Error('Each fuel entry needs a fleet member, structure or jump route, fuel type, and positive whole quantity.');ids.add(e.id);}
 const attendance=r.attendance??[];
 if(!Array.isArray(attendance)||attendance.length>256)throw Error('Invalid fleet attendance.');
 const seen=new Set<string>();for(const a of attendance){if(!a||!members.includes(a.member)||seen.has(a.member)||typeof a.start!=='string'||typeof a.end!=='string')throw Error('Invalid fleet attendance.');seen.add(a.member);const start=a.start||r.start,end=a.end||r.end;if(!Number.isFinite(Date.parse(start))||(end&&(!Number.isFinite(Date.parse(end))||Date.parse(end)<Date.parse(start)))||Date.parse(start)<Date.parse(r.start)||(r.end&&(Date.parse(start)>Date.parse(r.end)||(end&&Date.parse(end)>Date.parse(r.end)))))throw Error('Player attendance must fall within the run, with leave time at or after join time.');}
 if(typeof r.notes!=='string'||r.notes.length>4000)throw Error('Notes must be under 4,000 characters.');
 return {...validateOperations(r.dens,r.skyhooks),attendance:attendance.map(a=>({member:a.member,estimatedEnd:a.estimatedEnd===true,start:a.start?new Date(a.start).toISOString():'',end:a.end?new Date(a.end).toISOString():''})),id:r.id,name:r.name.trim(),start:new Date(r.start).toISOString(),end:r.end?new Date(r.end).toISOString():'',members,entries:r.entries.map(e=>({kind:e.kind||'structure',id:e.id,member:e.member,structure:e.structure.trim(),fuel:e.fuel.trim(),quantity:e.quantity})),notes:r.notes,revision:r.revision};
}
export function fuelTotals(run:FuelRun,field:'member'|'structure',kind:'structure'|'jump'='structure'){
 const totals=new Map<string,{name:string;fuel:string;quantity:number}>();
 for(const e of run.entries){if((e.kind||'structure')!==kind)continue;const key=JSON.stringify([e[field].trim().toLowerCase(),e.fuel.trim().toLowerCase()]);const row=totals.get(key)||{name:e[field].trim(),fuel:e.fuel.trim(),quantity:0};row.quantity+=e.quantity;totals.set(key,row);}
 return [...totals.values()].sort((a,b)=>a.name.localeCompare(b.name)||a.fuel.localeCompare(b.fuel));
}

export function fleetReport(run:FuelRun,now:number){return run.members.map(member=>{const a=run.attendance?.find(a=>a.member===member);const start=a?.start||run.start,end=a?.end||run.end;const from=Date.parse(start),to=end?Date.parse(end):now;const hours=Number.isFinite(from)&&Number.isFinite(to)&&to>=from?(to-from)/3600000:null;const entries=run.entries.filter(e=>e.member===member);return {member,start,end,hours,estimated:!a?.start||!a?.end,ongoing:!end,structure:fuelTotals({...run,entries},'member'),jump:fuelTotals({...run,entries},'member','jump'),stations:[...new Map(entries.filter(e=>e.kind!=='jump').map(e=>[e.structure.trim().toLowerCase(),e.structure.trim()])).values()]};});}
export function renameFleetMember(run:FuelRun,oldName:string,newName:string):FuelRun{
 const name=newName.trim();if(!name||name.length>100)throw Error('Enter a character name between 1 and 100 characters.');if(!run.members.includes(oldName))throw Error('Fleet member no longer exists.');if(run.members.some(m=>m!==oldName&&m.toLowerCase()===name.toLowerCase()))throw Error('That name already belongs to another fleet member.');
 return {...run,members:run.members.map(m=>m===oldName?name:m),entries:run.entries.map(e=>e.member===oldName?{...e,member:name}:e),attendance:run.attendance?.map(a=>a.member===oldName?{...a,member:name}:a),skyhooks:run.skyhooks?.map(h=>h.player===oldName?{...h,player:name}:h)};
}
