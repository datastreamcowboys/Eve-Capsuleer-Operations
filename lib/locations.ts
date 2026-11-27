export const structureScope='esi-universe.read_structures.v1';
export function hasStructureScope(token:string){try{const s=JSON.parse(atob(token.split('.')[1].replaceAll('-','+').replaceAll('_','/'))).scp;return (Array.isArray(s)?s:String(s||'').split(' ')).includes(structureScope);}catch{return false;}}
// Cache only within this character's request; structure access is character-specific.
export function locationResolver(token:string,fetcher:typeof fetch=fetch){
 const cache=new Map<number,Promise<string|undefined>>();let limited=false;
 return (id:number):Promise<string|undefined>=>{
  if(!Number.isSafeInteger(id)||id<=0)return Promise.resolve(undefined);
  if(!cache.has(id))cache.set(id,(async()=>{try{
   if(limited)return undefined;
   const structure=id>2147483647;if(structure&&!hasStructureScope(token))return undefined;
   const url=structure?`https://esi.evetech.net/latest/universe/structures/${id}/?compatibility_date=2026-09-23`:'https://esi.evetech.net/latest/universe/names/?compatibility_date=2026-09-23';
   const r=await fetcher(url,{method:structure?'GET':'POST',headers:{Accept:'application/json',...(structure?{Authorization:`Bearer ${token}`}:{'Content-Type':'application/json'})},...(structure?{}:{body:JSON.stringify([id])}),signal:AbortSignal.timeout(10000)});
   if(r.status===420||r.status===429)limited=true;
   if(!r.ok)return undefined;
   if(structure){const d=await r.json() as {name?:string};return d.name||undefined;}
   const d=await r.json() as {id:number;name:string;category:string}[];return d.find(x=>x.id===id&&['station','solar_system','planet','moon'].includes(x.category))?.name;
  }catch{return undefined;}})());return cache.get(id)!;
 };
}
