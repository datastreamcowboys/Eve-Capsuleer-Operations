export type PiPin={pin_id:number;type_id:number;schematic_id?:number;factory_details?:{schematic_id:number};contents?:{type_id:number;amount:number}[];last_cycle_start?:string;install_time?:string;expiry_time?:string;extractor_details?:{product_type_id?:number;qty_per_cycle?:number;cycle_time?:number}};
export type PiRoute={source_pin_id:number;destination_pin_id:number;content_type_id:number;quantity:number};
export type Facility={id:number;typeId:number;name:string;factory:boolean;schematic?:{id:number;name:string;cycle:number};lastCycle?:string;inventory:{typeId:number;name:string;amount:number}[];inputs:{typeId:number;name:string;quantity:number;facility:number}[];outputs:{typeId:number;name:string;quantity:number;facility:number}[]};
export async function planetFacilities(pins:PiPin[],routes:PiRoute[],typeInfo:(id:number)=>Promise<{name:string;group_id:number}>,schematicInfo:(id:number)=>Promise<{schematic_name:string;cycle_time:number}>):Promise<Facility[]>{
 const result:Facility[]=[];
 for(const pin of pins){const type=await typeInfo(pin.type_id),sid=pin.schematic_id??pin.factory_details?.schematic_id;const s=sid?await schematicInfo(sid):undefined;
 const route=async(r:PiRoute,direction:'input'|'output')=>({typeId:r.content_type_id,name:(await typeInfo(r.content_type_id)).name,quantity:r.quantity,facility:direction==='input'?r.source_pin_id:r.destination_pin_id});
 result.push({id:pin.pin_id,typeId:pin.type_id,name:type.name,factory:type.group_id===1028||!!sid,...(s?{schematic:{id:sid!,name:s.schematic_name,cycle:s.cycle_time}}:{}),lastCycle:pin.last_cycle_start,inventory:await Promise.all((pin.contents||[]).map(async c=>({typeId:c.type_id,name:(await typeInfo(c.type_id)).name,amount:c.amount}))),inputs:await Promise.all(routes.filter(r=>r.destination_pin_id===pin.pin_id).map(r=>route(r,'input'))),outputs:await Promise.all(routes.filter(r=>r.source_pin_id===pin.pin_id).map(r=>route(r,'output')))});
 }return result;
}
