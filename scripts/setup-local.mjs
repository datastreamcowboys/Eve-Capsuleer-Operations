import {existsSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const env=new URL('../.env',import.meta.url);
if(existsSync(env)){console.log('Existing .env preserved; encryption key was not changed.');}else{writeFileSync(env,'EVE_CLIENT_ID=\nAPP_ORIGIN=http://localhost:5173\nTOKEN_ENCRYPTION_KEY='+randomBytes(32).toString('base64')+'\n',{mode:0o600,flag:'wx'});console.log('Created .env with a new encryption key. Keep it private and backed up.');}
