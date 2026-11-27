import type {Colony} from './model';
export type PiCatalog={types:Record<string,{name:string;tier:number}>;recipes:Record<string,{cycle:number;inputs:number[][];outputs:number[][]}>};
export function planetFlow(colony:Colony,catalog:PiCatalog){
 const nodes=new Map<number,{id:number;name:string;tier:number;stored:number;available:number;demand:number;output:number;factories:number;missingRoute:boolean;sources:Set<number>}>();
 const get=(id:number,name?:string)=>{if(!nodes.has(id))nodes.set(id,{id,name:catalog.types[id]?.name||name||`Type ${id}`,tier:catalog.types[id]?.tier??5,stored:0,available:0,demand:0,output:0,factories:0,missingRoute:false,sources:new Set()});return nodes.get(id)!;};
 const edges=new Map<string,{from:number;to:number}>();let unknown=0;
 for(const f of colony.facilities||[]){for(const i of f.inventory)get(i.typeId,i.name).stored+=i.amount;
  if(!f.factory)continue;
  const recipe=f.schematic&&catalog.recipes[f.schematic.id];
  if(!recipe){unknown++;for(const r of [...f.inputs,...f.outputs])get(r.typeId,r.name);continue;}
  for(const [id,amount] of recipe.inputs){const n=get(id);n.demand+=amount*3600/recipe.cycle;n.sources.add(f.id);const routes=f.inputs.filter(r=>r.typeId===id);if(!routes.length)n.missingRoute=true;for(const r of routes)n.sources.add(r.facility);}
  for(const [id,amount] of recipe.outputs){const n=get(id);n.output+=amount*3600/recipe.cycle;n.factories++;for(const [input] of recipe.inputs)edges.set(`${input}-${id}`,{from:input,to:id});}
 }
 if(!colony.facilities)for(const p of colony.products)get(p.typeId,p.name).stored=p.stored;
 for(const n of nodes.values())for(const f of colony.facilities||[])if(n.sources.has(f.id))n.available+=f.inventory.filter(i=>i.typeId===n.id).reduce((s,i)=>s+i.amount,0);
 return {nodes:[...nodes.values()].map(n=>({...n,hours:n.demand>0?n.available/n.demand:null,low:n.demand>0&&n.available/n.demand<6})).sort((a,b)=>a.tier-b.tier||a.name.localeCompare(b.name)),edges:[...edges.values()],unknown};
}
