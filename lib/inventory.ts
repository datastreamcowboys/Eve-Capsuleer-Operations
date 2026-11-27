import {locationResolver} from './locations';
import {access,db,type Character} from './server';
import {request} from './esi';
import {emptyInventory,type Inventory,type Blueprint,type Stock} from './projects';
type Asset={item_id:number;type_id:number;location_id:number;location_flag:string;is_singleton:boolean;is_blueprint_copy?:boolean;quantity:number};
type EsiBlueprint={item_id:number;type_id:number;location_id:number;location_flag:string;quantity:number;runs:number;material_efficiency:number};
type Saved={pilot:number;data:string;updated:number;error:string|null};
const excluded=/^(HiSlot|MedSlot|LoSlot|RigSlot|SubSystemSlot|FighterTube|Implant|Skill|AssetSafety|Locked|HiddenModifiers)/;
async function pages<T>(path:string,token:string){const result:T[]=[];let total=1;for(let page=1;page<=total;page++){const r=await request(path+`?page=${page}`,token);total=Number(r.headers.get('X-Pages')||1);if(!Number.isInteger(total)||total>100)throw Error('Inventory exceeds the supported 100-page import.');result.push(...await r.json() as T[]);}return result;}
export async function inventory(user:string,refresh=false):Promise<Inventory>{
 const chars=(await db().prepare('SELECT owner,id,name,tokens FROM characters WHERE owner=? ORDER BY name').bind(user).all<Character>()).results;
 const saved=(await db().prepare('SELECT pilot,data,updated,error FROM inventories WHERE owner=?').bind(user).all<Saved>()).results;
 const output=emptyInventory();
 for(const c of chars){let previous=saved.find(s=>s.pilot===c.id),error=previous?.error||undefined;
  if(refresh&&(!previous||previous.error||Date.now()-previous.updated>300000)){
   try{
    const token=await access(c);
    const granted=JSON.parse(atob(token.split('.')[1].replaceAll('-','+').replaceAll('_','/'))).scp;
    const permissions=Array.isArray(granted)?granted:String(granted||'').split(' ');
    if(!['esi-assets.read_assets.v1','esi-characters.read_blueprints.v1'].every(s=>permissions.includes(s)))throw Error('Reconnect this character to grant inventory and blueprint access.');
    const [assets,bps,jobs]=await Promise.all([pages<Asset>(`characters/${c.id}/assets/`,token),pages<EsiBlueprint>(`characters/${c.id}/blueprints/`,token),request(`characters/${c.id}/industry/jobs/?include_completed=false`,token).then(r=>r.json() as Promise<{blueprint_id:number;status:string}[]>)]);
    const byId=new Map(assets.map(a=>[a.item_id,a]));
    function location(id:number){const visited=new Set<number>();let available=true;while(byId.has(id)&&!visited.has(id)){visited.add(id);const a=byId.get(id)!;if(excluded.test(a.location_flag))available=false;id=a.location_id;}return {id,available:available&&!visited.has(id)};}
    const amounts=new Map<string,Stock>();
    for(const a of assets){if(a.is_singleton||a.is_blueprint_copy||a.quantity<=0||excluded.test(a.location_flag))continue;const loc=location(a.location_id);if(!loc.available)continue;const key=`${loc.id}:${a.type_id}`;const row=amounts.get(key)||{pilot:c.id,location:loc.id,type:a.type_id,quantity:0};row.quantity+=a.quantity;amounts.set(key,row);}
    const busy=new Set(jobs.filter(j=>['active','paused','ready'].includes(j.status)).map(j=>j.blueprint_id));
    const blueprints:Blueprint[]=bps.map(b=>{const loc=location(b.location_id);return {id:b.item_id,pilot:c.id,location:loc.id,type:b.type_id,copy:b.quantity===-2,runs:b.runs,me:b.material_efficiency,busy:busy.has(b.item_id)||excluded.test(b.location_flag)||!loc.available};});
    const locations:Record<string,string>={},resolve=locationResolver(token);const ids=[...new Set([...amounts.values(),...blueprints].map(x=>x.location))];let index=0;
    await Promise.all(Array.from({length:Math.min(4,ids.length)},async()=>{while(index<ids.length){const id=ids[index++],name=await resolve(id);if(name)locations[id]=name;}}));
    const data=JSON.stringify({stock:[...amounts.values()],blueprints,locations});
    if(new TextEncoder().encode(data).length>1800000)throw Error('This character’s inventory is too large to save in one snapshot.');
    const updated=Date.now();await db().prepare('INSERT INTO inventories(owner,pilot,data,updated,error) VALUES(?,?,?,?,NULL) ON CONFLICT(owner,pilot) DO UPDATE SET data=excluded.data,updated=excluded.updated,error=NULL').bind(user,c.id,data,updated).run();previous={pilot:c.id,data,updated,error:null};error=undefined;
   }catch(e){error=(e as Error).message;await db().prepare('INSERT INTO inventories(owner,pilot,data,updated,error) VALUES(?,?,?,?,?) ON CONFLICT(owner,pilot) DO UPDATE SET error=excluded.error').bind(user,c.id,JSON.stringify({stock:[],blueprints:[]}),0,error).run();}
  }
  if(previous){const data=JSON.parse(previous.data) as {stock:Stock[];blueprints:Blueprint[];locations?:Record<string,string>};output.locations={...output.locations,...data.locations};output.stock.push(...data.stock);output.blueprints.push(...data.blueprints);}
  output.pilots.push({id:c.id,name:c.name,updated:previous?.updated?new Date(previous.updated).toISOString():null,error});
 }
 const times=output.pilots.flatMap(p=>p.updated?[Date.parse(p.updated)]:[]);output.updated=times.length?new Date(Math.min(...times)).toISOString():null;return output;
}
