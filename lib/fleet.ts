import type {FuelRun,Attendance} from './fueling';
export type FleetSnapshot={fleetId:number;observedAt:string;members:{id:number;name:string;joined:string}[]};
export function mergeFleet(run:FuelRun,current:FleetSnapshot,previous?:FleetSnapshot){
 if(!run.start||!Number.isFinite(Date.parse(run.start)))throw Error('Set the run start time before importing members.');if(run.end)throw Error('This run has ended. Start a new run to import a live fleet.');if(previous&&previous.fleetId!==current.fleetId)throw Error('Fleet changed. Use a new run before importing.');
 const members=[...run.members],attendance:Attendance[]=(run.attendance||[]).map(a=>({...a}));const rejoined:string[]=[];
 for(const m of current.members){let name=members.find(n=>n.toLowerCase()===m.name.toLowerCase());if(!name){name=m.name;members.push(name);}let a=attendance.find(a=>a.member===name);if(!a){a={member:name,start:new Date(Math.max(Date.parse(run.start),Date.parse(m.joined))).toISOString(),end:''};attendance.push(a);}else if(!a.start){a.start=new Date(Math.max(Date.parse(run.start),Date.parse(m.joined))).toISOString();}if(a.end)rejoined.push(name);}
 if(members.length>256)throw Error('This run exceeds 256 members. Use a new run.');
 if(previous){const present=new Set(current.members.map(m=>m.id));for(const m of previous.members){if(present.has(m.id))continue;const name=members.find(n=>n.toLowerCase()===m.name.toLowerCase());const a=attendance.find(a=>a.member===name);if(a&&!a.end&&Date.parse(current.observedAt)>=Date.parse(a.start||run.start)){a.end=current.observedAt;a.estimatedEnd=true;}}}
 return {members,attendance,rejoined};
}
