import {test} from 'node:test';
import assert from 'node:assert/strict';
import {monthlyFuelReport} from './monthly-fueling.ts';
import {newFuelRun} from './fueling.ts';
const run=(start:string,end:string)=>({...newFuelRun(),name:'Run',members:['Adam'],start,end});
test('UTC midnight and month clipping with overlap deduplication',()=>{const a=run('2026-10-31T23:00:00Z','2026-11-01T02:00:00Z'),b=run('2026-11-01T01:00:00Z','2026-11-01T03:00:00Z');const r=monthlyFuelReport([a,b],'2026-11',Date.parse('2026-12-01T00:00:00Z'));assert.equal(r.daily.length,1);assert.equal(r.totals[0].hours,3);assert.equal(r.daily[0].date,'2026-11-01');});
test('personal attendance overrides run dates and ongoing time capped at now',()=>{const a={...run('2026-11-01T22:00:00Z',''),attendance:[{member:'Adam',start:'2026-11-01T23:00:00Z',end:''}]};const r=monthlyFuelReport([a],'2026-11',Date.parse('2026-11-02T01:00:00Z'));assert.deepEqual(r.daily.map(r=>r.hours),[1,1]);assert.equal(r.totals[0].provisional,true);});
test('jump fuel assigned once to start month, types separate, deliveries excluded',()=>{const a={...run('2026-11-30T23:00:00Z','2026-12-01T01:00:00Z'),entries:[{id:'1',kind:'jump' as const,member:'Adam',structure:'Route',fuel:'Helium Isotopes',quantity:100},{id:'2',kind:'structure' as const,member:'Adam',structure:'Station',fuel:'Blocks',quantity:50}]};assert.equal(monthlyFuelReport([a],'2026-11',Date.parse(a.end)).totals[0].fuel[0].quantity,100);assert.equal(monthlyFuelReport([a],'2026-12',Date.parse(a.end)).totals[0].fuel.length,0);});
