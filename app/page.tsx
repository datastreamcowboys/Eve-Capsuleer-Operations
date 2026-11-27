import Dashboard from './dashboard'; import {demoData} from '@/lib/model'; export const dynamic='force-dynamic'; export default function Page() { return <Dashboard initialDemo={demoData()}/>; }
