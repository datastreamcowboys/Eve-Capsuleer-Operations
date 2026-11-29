import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planetFlow} from './pi-flow.ts';
import type {Colony} from './model';
import type {Facility} from './pi';
const catalog={types:{1:{name:'Raw',tier:0},2:{name:'Basic',tier:1}},recipes:{10:{cycle:3600,inputs:[[1,40]],outputs:[[2,5]]}}};
const factory=(id:number):Facility=>({id,typeId:100,name:'Factory',factory:true,schematic:{id:10,name:'Basic',cycle:3600},inventory:[],inputs:[{typeId:1,name:'Raw',quantity:999,facility:9}],outputs:[]});
const colony=(facilities:Facility[])=>({facilities,products:[]} as unknown as Colony);
test('shared source stock counted once; recipe demand includes each factory, not route quantity',()=>{
 const r=planetFlow(colony([factory(1),factory(2),{id:9,typeId:100,name:'Storage',factory:false,inventory:[{typeId:1,name:'Raw',amount:400}],inputs:[],outputs:[]}]),catalog);
 assert.equal(r.nodes[0].available,400);assert.equal(r.nodes[0].demand,80);assert.equal(r.nodes[0].hours,5);assert.equal(r.nodes[0].low,true);assert.equal(r.nodes[1].output,10);assert.deepEqual(r.edges,[{from:1,to:2}]);
});
test('unconnected inventory does not conceal empty input and missing route',()=>{
 const f=factory(1);f.inputs=[];const r=planetFlow(colony([f,{id:9,typeId:100,name:'Storage',factory:false,inventory:[{typeId:1,name:'Raw',amount:4000}],inputs:[],outputs:[]}]),catalog);
 assert.equal(r.nodes[0].stored,4000);assert.equal(r.nodes[0].available,0);assert.equal(r.nodes[0].low,true);assert.equal(r.nodes[0].missingRoute,true);
});
test('six-hour boundary and missing recipe remain distinct',()=>{const f=factory(1);f.inventory=[{typeId:1,name:'Raw',amount:240}];const r=planetFlow(colony([f]),catalog);assert.equal(r.nodes[0].low,false);f.schematic=undefined;assert.equal(planetFlow(colony([f]),catalog).unknown,1);});
test('runway advances from colony state, without changing reported stock or resetting on re-fetch',()=>{
 const f=factory(1);f.inventory=[{typeId:1,name:'Raw',amount:280}];const c={...colony([f]),updated:'2026-11-28T12:00:00Z',fetched:'2026-11-28T13:00:00Z'};
 const a=planetFlow(c,catalog,Date.parse('2026-11-28T14:00:00Z')).nodes[0];assert.equal(a.hours,5);assert.equal(a.low,true);assert.equal(a.stored,280);assert.equal(a.snapshotHours,7);
 const same=planetFlow({...c,fetched:'2026-11-28T14:00:00Z'},catalog,Date.parse('2026-11-28T14:00:00Z')).nodes[0];assert.equal(same.hours,5);
 const newer=planetFlow({...c,updated:'2026-11-28T14:00:00Z'},catalog,Date.parse('2026-11-28T14:00:00Z')).nodes[0];assert.equal(newer.hours,7);assert.equal(newer.low,false);
 assert.equal(planetFlow(c,catalog).nodes[0].hours,7);assert.equal(planetFlow(c,catalog,Date.parse('2026-11-29T14:00:00Z')).nodes[0].hours,0);
});
test('new inventory and recipe snapshots rebuild the graph; missing/future dates never inflate elapsed time',()=>{
 const f=factory(1);f.inventory=[{typeId:1,name:'Raw',amount:40}];const c=colony([f]);assert.equal(planetFlow(c,catalog,Date.now()).nodes[0].hours,1);
 f.inventory[0].amount=400;assert.equal(planetFlow(c,catalog).nodes[0].hours,10);
 f.schematic=undefined;assert.equal(planetFlow(c,catalog).edges.length,0);
});
