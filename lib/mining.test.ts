import {test} from 'node:test';
import assert from 'node:assert/strict';
import {oreTargets,type Ore} from './mining.ts';
const ore:Ore={id:1,name:'Test ore',volume:.1,batch:100,standard:true,materials:[[34,100],[35,50]]};
test('ore targets round batches and credit co-produced minerals only once',()=>{const p=oreTargets([{type:34,missing:101},{type:35,missing:50}],[ore],50);assert.equal(p.targets[0].units,300);assert.equal(p.targets[0].volume,30);assert.deepEqual(p.uncovered,[]);});
test('zero shortfalls do not require ore and unavailable minerals remain uncovered',()=>{assert.equal(oreTargets([{type:34,missing:0}],[ore],50).targets.length,0);assert.deepEqual(oreTargets([{type:99,missing:7}],[ore],50).uncovered,[{type:99,missing:7}]);});
test('invalid yields never produce infinite ore targets',()=>{for(const value of [0,101,NaN]){const p=oreTargets([{type:34,missing:1}],[ore],value);assert.equal(p.targets.length,0);assert.equal(p.uncovered.length,1);}});
