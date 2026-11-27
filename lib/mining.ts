export type Ore={id:number;name:string;volume:number;batch:number;standard:boolean;materials:[number,number][]};
export type OreCatalog={released:string;ores:Ore[]};
export function oreTargets(deficits:{type:number;missing:number}[],ores:Ore[],yieldPercent:number){
 if(!Number.isFinite(yieldPercent)||yieldPercent<=0||yieldPercent>100)return {targets:[],uncovered:deficits.filter(d=>d.missing>0)};
 const remaining=new Map(deficits.map(d=>[d.type,d.missing]));const targets=new Map<number,{ore:Ore;units:number;volume:number}>();
 for(const d of deficits){const need=remaining.get(d.type)||0;if(need<=0)continue;
 const options=ores.filter(o=>o.standard&&o.batch>0&&o.volume>0).map(ore=>{const output=Math.floor((ore.materials.find(m=>m[0]===d.type)?.[1]||0)*yieldPercent/100);const batches=output>0?Math.ceil(need/output):Infinity;return {ore,batches,volume:batches*ore.batch*ore.volume};}).filter(o=>Number.isFinite(o.volume)).sort((a,b)=>a.volume-b.volume||a.ore.name.localeCompare(b.ore.name));
 const best=options[0];if(!best)continue;const old=targets.get(best.ore.id)||{ore:best.ore,units:0,volume:0};old.units+=best.batches*best.ore.batch;old.volume+=best.volume;targets.set(best.ore.id,old);
 for(const [id,quantity] of best.ore.materials)if(remaining.has(id))remaining.set(id,Math.max(0,remaining.get(id)!-Math.floor(quantity*yieldPercent/100)*best.batches));
 }
 return {targets:[...targets.values()],uncovered:[...remaining].filter(([,n])=>n>0).map(([type,missing])=>({type,missing}))};
}
