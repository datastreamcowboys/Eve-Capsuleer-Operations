'use client';
import {useId,useState} from 'react';
import type {Colony} from '@/lib/model';
import {planetFlow,type PiCatalog} from '@/lib/pi-flow';
import catalog from '@/lib/pi-catalog.json';
const num=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:1});
const tiers=['P0 · Raw resources','P1 · Basic','P2 · Refined','P3 · Specialized','P4 · Advanced','Unknown tier'];
export default function PiFlowDiagram({colony,pilot}:{colony:Colony;pilot:string}){
 const flow=planetFlow(colony,catalog as PiCatalog),[selected,setSelected]=useState<number|null>(null),uid=useId().replace(/:/g,'');
 const columns=[...new Set(flow.nodes.map(n=>n.tier))];const width=Math.max(1,columns.length)*252-32,height=Math.max(1,...columns.map(t=>flow.nodes.filter(n=>n.tier===t).length))*240+44;
 const positions=new Map(flow.nodes.map(n=>[n.id,{x:columns.indexOf(n.tier)*252,y:44+flow.nodes.filter(m=>m.tier===n.tier).indexOf(n)*240}]));
 const related=new Set(selected===null?flow.nodes.map(n=>n.id):[selected,...flow.edges.filter(e=>e.from===selected||e.to===selected).flatMap(e=>[e.from,e.to])]);
 const warnings=flow.nodes.filter(n=>n.low||n.missingRoute),stale=!colony.fetched||Date.now()-Date.parse(colony.fetched)>3600000;
 return <><header className="pi-flow-head"><div><h4>{colony.name}</h4><span>{pilot} · {colony.type}</span></div><span className={`pi-status ${warnings.length?'pi-warning':''}`}>{warnings.length?`⚠ ${warnings.length} inputs to check`:!colony.facilities?'Refresh needed':flow.nodes.some(n=>n.demand)?'Assessed inputs ≥ 6h':'No assessed inputs'}</span></header>
 <div className="pi-flow-meta"><span>{colony.facilities?.filter(f=>f.factory).length??'—'} factories</span><span>Snapshot: {colony.fetched?new Date(colony.fetched).toISOString().replace('T',' ').slice(0,16)+' UTC':'not fetched'}</span>{flow.unknown>0&&<strong className="pi-warning">{flow.unknown} factories unassessed</strong>}{stale&&<strong className="pi-warning">Snapshot stale · refresh EVE data</strong>}</div>
 {!colony.facilities?<div className="notice">Refresh EVE data to load factory connections and input warnings.</div>:null}
 {flow.nodes.length?<div className="pi-flow-scroll" tabIndex={0} role="region" aria-label={`${colony.name} production diagram; scroll horizontally for higher tiers`}><div className="pi-flow-canvas" style={{width,height}}>
 {columns.map((t,i)=><div className="pi-tier" key={t} style={{left:i*252}}>{tiers[t]}</div>)}
 <svg width={width} height={height} className="pi-flow-lines" aria-hidden="true"><defs><marker id={uid} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="currentColor"/></marker></defs>{flow.edges.map(e=>{const a=positions.get(e.from)!,b=positions.get(e.to)!;const active=selected===null||e.from===selected||e.to===selected;return <path key={`${e.from}-${e.to}`} d={`M${a.x+220},${a.y+90} C${a.x+236},${a.y+90} ${b.x-16},${b.y+90} ${b.x-3},${b.y+90}`} fill="none" stroke="currentColor" strokeWidth={active?2:1} opacity={active?.7:.12} markerEnd={`url(#${uid})`}/>;})}</svg>
 {flow.nodes.map(n=>{const pos=positions.get(n.id)!;return <button key={n.id} type="button" className={`pi-flow-node ${n.low||n.missingRoute?'pi-node-low':''} ${selected===n.id?'pi-node-selected':''}`} style={{left:pos.x,top:pos.y,opacity:related.has(n.id)?1:.4}} onClick={()=>setSelected(selected===n.id?null:n.id)} aria-pressed={selected===n.id} aria-label={`${n.name}, ${num(n.stored)} stored${n.hours!==null?`, ${num(n.hours)} estimated hours of connected supply`:''}${n.missingRoute?', missing input route':''}`}>
 <strong>{n.name}</strong><span className="pi-stock">{num(n.stored)} <small>stored</small></span>
 {n.hours!==null?<><span className={n.low?'pi-warning':''}>{n.available===0?'⚠ Empty input':n.low?`⚠ Low · ${num(n.hours)}h supply`:`~${num(n.hours)}h supply`}</span><span className="pi-node-small">{num(n.available)} connected · {num(n.demand)}/h needed</span></>:<span className="pi-node-small">{n.output?'Output stock':'Stored inventory'}</span>}
 {n.missingRoute&&<span className="pi-warning">⚠ Missing input route</span>}
 {n.factories>0&&<span className="pi-node-small">{n.factories} {n.factories===1?'factory':'factories'} · {num(n.output)}/h capacity</span>}
 </button>})}</div></div>:<div className="notice">No inventory or configured recipes reported for this planet.</div>}
 <div className="pi-flow-key">Low = under 6h connected supply · Select an item to highlight its recipe links.</div>
 <details className="pi-flow-help"><summary>How warnings are calculated</summary><p>Supply uses stock in consuming factories and their directly routed source facilities, counted once per item. Demand assumes every configured factory runs at its recipe rate. Incoming extraction and production are not credited. Shared or disconnected networks can leave individual factories short even when a combined supply looks sufficient. Lines show recipe dependencies, not verified transport or running factories. Recipe data: {catalog.released}. Refresh EVE data for a newer inventory snapshot.</p>{flow.unknown>0&&<p>{flow.unknown} factories have no recognized recipe; their demand cannot be assessed.</p>}</details>
 </>;
}
