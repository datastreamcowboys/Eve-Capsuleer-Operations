export type Recipe={id:number;product:number;quantity:number;materials:[number,number][]};
export type Catalog={groups?:Record<string,{id:number;name:string;category:number}>;build:number;released:string;recipes:Recipe[];names:Record<string,string>};
export type Stock={pilot:number;location:number;type:number;quantity:number};
export type Blueprint={id:number;pilot:number;location:number;type:number;copy:boolean;runs:number;me:number;busy:boolean};
export type Inventory={locations?:Record<string,string>;stock:Stock[];blueprints:Blueprint[];pilots:{id:number;name:string;updated:string|null;error?:string}[];updated:string|null};
export type Project={id:string;name:string;blueprint:number;source:string;units:number;me:number;buildComponents:boolean;pilot:string;location:string};
export const newProject=():Project=>({id:'',name:'',blueprint:0,source:'auto',units:1,me:0,buildComponents:true,pilot:'all',location:'all'});
export const emptyInventory=():Inventory=>({stock:[],blueprints:[],pilots:[],updated:null});
export type Material={type:number;required:number;onHand:number;allocated:number;build:number;missing:number};
export type BuildStep={blueprint:number;product:number;runs:number;me:number;source:Blueprint|null;missing:boolean;depth:number};
export function materialQuantity(base:number,runs:number,me:number){return Math.max(runs,Math.ceil(Math.round(base*runs*(1-me/100)*100)/100));}
export function planProject(project:Project,catalog:Catalog,inventory:Inventory){
 const recipes=new Map(catalog.recipes.map(r=>[r.id,r])),products=new Map(catalog.recipes.map(r=>[r.product,r]));
 const root=recipes.get(project.blueprint),stock=new Map<number,number>(),surplus=new Map<number,number>(),rows=new Map<number,Material>(),steps:BuildStep[]=[],warnings:string[]=[];
 const inScope=(x:{pilot:number;location:number})=>(project.pilot==='all'||x.pilot===Number(project.pilot))&&(project.location==='all'||x.location===Number(project.location));
 for(const x of inventory.stock.filter(inScope))stock.set(x.type,(stock.get(x.type)||0)+x.quantity);
 const initial=new Map(stock),owned=inventory.blueprints.filter(inScope),reserved=new Map<number,number>();
 const name=(id:number)=>catalog.names[id]||`Type ${id}`;
 function build(recipe:Recipe,runs:number,depth:number,path:Set<number>,rootJob=false){
  if(depth>20||path.has(recipe.product)){warnings.push(`Cannot expand ${name(recipe.product)}: recipe cycle or depth limit.`);return false;}
  const next=new Set(path).add(recipe.product);
  let candidates=owned.filter(b=>b.type===recipe.id&&!b.busy).sort((a,b)=>b.me-a.me||Number(a.copy)-Number(b.copy)||a.id-b.id);
  if(rootJob&&project.source!=='auto')candidates=project.source==='planned'?[]:candidates.filter(b=>String(b.id)===project.source);
  let left=runs;
  const batches:{runs:number;me:number;source:Blueprint|null}[]=[];
  for(const bp of candidates){const available=bp.copy?Math.max(0,bp.runs-(reserved.get(bp.id)||0)):left;const count=Math.min(left,available);if(!count)continue;batches.push({runs:count,me:bp.me,source:bp});reserved.set(bp.id,(reserved.get(bp.id)||0)+count);left-=count;if(!left)break;}
  if(left)batches.push({runs:left,me:project.me,source:null});
  for(const batch of batches){steps.push({blueprint:recipe.id,product:recipe.product,runs:batch.runs,me:batch.me,source:batch.source,missing:!batch.source,depth});
   for(const [type,quantity] of recipe.materials)need(type,materialQuantity(quantity,batch.runs,batch.me),depth+1,next);
  }
  return true;
 }
 function need(type:number,quantity:number,depth:number,path:Set<number>){
  const row=rows.get(type)||{type,required:0,onHand:initial.get(type)||0,allocated:0,build:0,missing:0};rows.set(type,row);row.required+=quantity;
  const take=Math.min(quantity,stock.get(type)||0);row.allocated+=take;stock.set(type,(stock.get(type)||0)-take);let left=quantity-take;
  const extra=Math.min(left,surplus.get(type)||0);surplus.set(type,(surplus.get(type)||0)-extra);left-=extra;
  if(!left)return;
  const recipe=products.get(type);
  if(project.buildComponents&&recipe){const runs=Math.ceil(left/recipe.quantity);if(build(recipe,runs,depth,path)){row.build+=runs*recipe.quantity;surplus.set(type,(surplus.get(type)||0)+runs*recipe.quantity-left);return;}}
  row.missing+=left;
 }
 const runs=root?Math.ceil(project.units/root.quantity):0;
 if(root)build(root,runs,0,new Set(),true);
 return {runs,produced:runs*(root?.quantity||0),materials:[...rows.values()].sort((a,b)=>Number(b.missing>0)-Number(a.missing>0)||name(a.type).localeCompare(name(b.type))),steps,warnings};
}
export function demoInventory():Inventory{return {updated:'2026-09-23T12:00:00Z',pilots:[{id:1,name:'Demo inventory',updated:'2026-09-23T12:00:00Z'}],stock:[{pilot:1,location:60003760,type:34,quantity:1500000},{pilot:1,location:60003760,type:35,quantity:150000},{pilot:1,location:60003760,type:36,quantity:50000},{pilot:1,location:60003760,type:37,quantity:10000}],blueprints:[{id:99001,pilot:1,location:60003760,type:687,copy:false,runs:-1,me:10,busy:false},{id:99002,pilot:1,location:60003760,type:687,copy:true,runs:2,me:8,busy:false}]};}

export function materialCategory(catalog:Catalog|null,id:number){const g=catalog?.groups?.[id];if(!g)return 'Other / unknown';if([42,43].includes(g.category)||g.id===1031)return 'PI';if(g.id===18)return 'Minerals';if(g.id===423)return 'Ice products';if(g.id===427)return 'Moon materials';if(g.category===25)return 'Ores & ice';return g.name;}
