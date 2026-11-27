import {owner,sameOrigin,json,failure} from '@/lib/server';
import {inventory} from '@/lib/inventory';
export async function GET(){try{return json(await inventory(await owner()));}catch(e){return failure(e);}}
export async function POST(request:Request){try{sameOrigin(request);return json(await inventory(await owner(),true));}catch(e){return failure(e);}}
