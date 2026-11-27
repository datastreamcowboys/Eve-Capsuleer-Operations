'use client';
import {useEffect,useRef} from 'react';
const INTERVAL=15*60*1000;
// Serialize wallet/PI/jobs and inventory syncs so token refreshes cannot race.
let queue:Promise<unknown>=Promise.resolve();
export function syncRequest<T>(path:string):Promise<T>{
 const task=queue.then(async()=>{const r=await fetch(path,{method:'POST',signal:AbortSignal.timeout(180000)});const data=await r.json() as T&{error?:string};if(!r.ok)throw Error(data.error||'Unable to refresh EVE data.');return data;});
 queue=task.catch(()=>undefined);return task;
}
export function useAutoRefresh(enabled:boolean,refresh:()=>Promise<boolean>,updated:string|null){
 const latest=useRef(refresh);latest.current=refresh;
 const savedTime=useRef(updated);savedTime.current=updated;
 useEffect(()=>{
  if(!enabled)return;
  let lastAttempt=0,completed=0,running=false,disposed=false;
  async function tick(){
   const now=Date.now(),saved=Date.parse(savedTime.current||'')||0;
   if(disposed||running||now-Math.max(saved,completed)<INTERVAL||now-lastAttempt<60000||!navigator.onLine)return;
   lastAttempt=now;running=true;
   try{if(await latest.current())completed=Date.now();}catch{/* The next check retries; callers display request errors. */}finally{running=false;}
  }
  const timer=setInterval(()=>void tick(),30000);
  const resume=()=>{if(document.visibilityState==='visible')void tick();};
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('focus',resume);window.addEventListener('pageshow',resume);window.addEventListener('online',resume);
  void tick();
  return()=>{disposed=true;clearInterval(timer);document.removeEventListener('visibilitychange',resume);window.removeEventListener('focus',resume);window.removeEventListener('pageshow',resume);window.removeEventListener('online',resume);};
 },[enabled]);
}
