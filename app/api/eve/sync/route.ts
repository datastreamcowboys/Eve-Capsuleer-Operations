import {owner,sameOrigin,json,failure} from '@/lib/server';
import {sync} from '@/lib/esi';
export async function POST(request:Request){try{sameOrigin(request);return json(await sync(await owner(),new URL(request.url).searchParams.get('force')==='1'));}catch(e){return failure(e);}}
