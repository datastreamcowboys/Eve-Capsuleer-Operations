import {db,owner,sameOrigin,json,failure} from '@/lib/server';
import type {Project} from '@/lib/projects';
export async function GET(){try{const user=await owner();const rows=(await db().prepare('SELECT data FROM projects WHERE owner=? ORDER BY updated DESC LIMIT 100').bind(user).all<{data:string}>()).results;return json(rows.map(r=>JSON.parse(r.data)));}catch(e){return failure(e);}}
export async function POST(request:Request){try{
 sameOrigin(request);const user=await owner();const text=await request.text();if(text.length>10000)throw Error('Project is too large.');const p=JSON.parse(text) as Project;
 if(typeof p.name!=='string'||!p.name.trim()||p.name.length>120)throw Error('Enter a project name (up to 120 characters).');
 if(!Number.isSafeInteger(p.blueprint)||p.blueprint<=0||!Number.isSafeInteger(p.units)||p.units<1||p.units>1000000||!Number.isInteger(p.me)||p.me<0||p.me>10||typeof p.buildComponents!=='boolean')throw Error('Check blueprint, quantity, and material efficiency.');
 if(![p.pilot,p.location].every(v=>typeof v==='string'&&/^(all|[0-9]{1,16})$/.test(v))||typeof p.source!=='string'||!/^(auto|planned|[0-9]{1,16})$/.test(p.source))throw Error('Invalid inventory selection.');
 const id=p.id||crypto.randomUUID();if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid project.');
 if(!p.id){const n=await db().prepare('SELECT count(*) AS n FROM projects WHERE owner=?').bind(user).first<{n:number}>();if((n?.n||0)>=100)throw Error('You have reached 100 saved projects.');}
 const project:Project={id,name:p.name.trim(),blueprint:p.blueprint,source:p.source,units:p.units,me:p.me,buildComponents:p.buildComponents,pilot:p.pilot,location:p.location};
 await db().prepare('INSERT INTO projects(owner,id,data,updated) VALUES(?,?,?,?) ON CONFLICT(owner,id) DO UPDATE SET data=excluded.data,updated=excluded.updated').bind(user,id,JSON.stringify(project),Date.now()).run();return json(project);
 }catch(e){return failure(e);}}
export async function DELETE(request:Request){try{
 sameOrigin(request);const user=await owner();const text=await request.text();if(text.length>200)throw Error('Invalid project.');const body=JSON.parse(text);
 if(!body||typeof body.id!=='string'||!/^[a-f0-9-]{36}$/.test(body.id))throw Error('Invalid project.');
 const result=await db().prepare('DELETE FROM projects WHERE owner=? AND id=?').bind(user,body.id).run();
 if(!result.meta.changes)return json({error:'Project not found. Refresh your saved projects.'},404);
 return json({deleted:true});
 }catch(e){return failure(e);}}
