"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {DAYS,defaultHours,type Day,type HoursConfig,type Exception,type HoursStatus} from "../../../lib/opening-hours";
const names=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const control="rounded-xl border border-[#d8c9ac] bg-white px-3 py-2 text-sm text-[#3b1f18]";
function DayFields({value,onChange,label}:{value:Day;onChange:(v:Day)=>void;label:string}) {
  return <div className="flex flex-wrap items-center gap-3">
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={value.closed} onChange={e=>onChange({...value,closed:e.target.checked})}/>Closed</label>
    <label className="text-xs font-bold">Opens <input aria-label={label+" opening time"} className={control} type="time" required={!value.closed} disabled={value.closed} value={value.opens} onChange={e=>onChange({...value,opens:e.target.value})}/></label>
    <label className="text-xs font-bold">Closes <input aria-label={label+" closing time"} className={control} type="time" required={!value.closed} disabled={value.closed} value={value.closes} onChange={e=>onChange({...value,closes:e.target.value})}/></label>
    {!value.closed&&value.closes<value.opens&&<span className="text-xs font-bold text-[#7b6255]">Next day</span>}
  </div>;
}
export default function OpeningHoursPage() {
  const [config,setConfig]=useState<HoursConfig>(defaultHours);
  const [status,setStatus]=useState<HoursStatus|null>(null);
  const [ready,setReady]=useState(false);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [unauthorized,setUnauthorized]=useState(false);
  const [newDate,setNewDate]=useState("");
  async function load() {
    setLoading(true);setError("");setReady(false);setUnauthorized(false);
    try {
      const res=await fetch("/api/admin/opening-hours",{cache:"no-store"});
      const data=await res.json();
      if(res.status===401)setUnauthorized(true);
      if(!res.ok||!data.success)throw new Error(data.message||"Unable to load.");
      setConfig(data.config);setReady(data.storageReady);setStatus(data.status);
      setNewDate(data.status.localDate);
    } catch(e:any){setError(e.message||"Unable to load.");} finally{setLoading(false);}
  }
  useEffect(()=>{void load();},[]);
  function changeDay(i:number,day:Day){setConfig(c=>({...c,weekly:c.weekly.map((d,j)=>i===j?day:d)}));}
  function addException(){
    if(!newDate||config.exceptions.length>=120||config.exceptions.some(e=>e.date===newDate))return;
    setConfig(c=>({...c,exceptions:[...c.exceptions,{date:newDate,closed:true,opens:"10:00",closes:"22:00"}].sort((a,b)=>a.date.localeCompare(b.date))}));
  }
  function changeException(date:string,day:Day){setConfig(c=>({...c,exceptions:c.exceptions.map(e=>e.date===date?{...day,date}:e)}));}
  async function save(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setSaving(true);setError("");setMessage("");
    try{
      const res=await fetch("/api/admin/opening-hours",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(config)});
      const data=await res.json();
      if(res.status===401)setUnauthorized(true);
      if(!res.ok||!data.success)throw new Error(data.message||"Unable to save.");
      setConfig(data.config);setStatus(data.status);setMessage("Opening hours saved. The storefront will refresh automatically.");
    }catch(e:any){setError(e.message||"Unable to save.");}finally{setSaving(false);}
  }
  return <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
    <div><p className="text-xs font-black uppercase tracking-[0.3em] text-[#b09876]">Restaurant operations</p><h1 className="mt-2 font-display text-3xl font-black text-[#3b1f18]">Opening Hours</h1><p className="mt-2 text-sm text-[#7b6255]">All times are in Joensuu (Europe/Helsinki). Closing after midnight belongs to the previous opening day.</p></div>
    {status&&<div className="rounded-2xl border border-[#ddcfba] bg-white p-5"><p className="text-xs font-bold uppercase text-[#b09876]">Last checked · {status.localDate} {status.localTime}</p><p className="mt-2 text-xl font-black text-[#3b1f18]">{status.isOpen?"Restaurant open":"Restaurant closed"} · {status.acceptingOrders?"Accepting online orders":"Online orders unavailable"}</p></div>}
    {error&&<p role="alert" className="rounded-xl bg-red-50 p-4 text-sm font-bold text-red-800">{error} {unauthorized&&<Link className="underline" href="/admin/login">Sign in again</Link>}</p>}
    {message&&<p role="status" className="rounded-xl bg-green-50 p-4 text-sm font-bold text-green-800">{message}</p>}
    {!loading&&!ready&&!error&&<p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">Database setup is required. Default hours are displayed; changes cannot be saved until the restaurant-hours table is installed.</p>}
    {loading?<p>Loading…</p>:<form onSubmit={save} className="space-y-6">
      <fieldset disabled={!ready||saving||unauthorized} className="space-y-6 disabled:opacity-70">
        <section className="space-y-4 rounded-3xl border border-[#ddcfba] bg-white p-5 sm:p-7">
          <h2 className="font-display text-xl font-black">Online ordering controls</h2>
          <label className="flex items-center gap-3 text-sm font-bold"><input type="checkbox" checked={config.ordersPaused} onChange={e=>setConfig(c=>({...c,ordersPaused:e.target.checked}))}/>Temporarily pause online orders</label>
          <p className="text-xs text-[#7b6255]">Customers can still browse the menu. Resume using this switch; normal opening hours still apply.</p>
          <label className="flex flex-wrap items-center gap-3 text-sm font-bold">Estimated preparation time <input className={control+" w-24"} type="number" required min={5} max={180} value={config.prepMinutes} onChange={e=>setConfig(c=>({...c,prepMinutes:Number(e.target.value)}))}/> minutes</label>
        </section>
        <section className="rounded-3xl border border-[#ddcfba] bg-white p-5 sm:p-7">
          <h2 className="font-display text-xl font-black">Weekly opening hours</h2>
          <p className="mb-4 mt-2 text-xs text-[#7b6255]">For Friday 10:00–02:00, enter 10:00 and 02:00. Select Closed for a day with no opening shift.</p>
          {DAYS.map((d,i)=><div key={d} className="grid gap-3 border-t border-[#eadfce] py-4 lg:grid-cols-[110px_1fr]"><strong>{names[i]}</strong><DayFields label={names[i]} value={config.weekly[i]} onChange={v=>changeDay(i,v)}/></div>)}
        </section>
        <section className="rounded-3xl border border-[#ddcfba] bg-white p-5 sm:p-7">
          <h2 className="font-display text-xl font-black">Special dates &amp; holidays</h2>
          <p className="mt-2 text-xs text-[#7b6255]">A special date replaces that entire local calendar day, including any overnight hours from the previous day.</p>
          <div className="my-4 flex flex-wrap gap-3"><input aria-label="Special date" className={control} type="date" value={newDate} onChange={e=>setNewDate(e.target.value)}/><button type="button" disabled={!newDate||config.exceptions.length>=120||config.exceptions.some(e=>e.date===newDate)} className="rounded-xl bg-[#3b1f18] px-4 py-2 text-sm font-bold text-white disabled:opacity-40" onClick={addException}>Add special date</button></div>
          {config.exceptions.map((v:Exception)=><div key={v.date} className="space-y-3 border-t border-[#eadfce] py-4"><div className="flex items-center justify-between"><strong>{v.date}</strong><button type="button" className="text-xs font-bold text-red-700 underline" onClick={()=>setConfig(c=>({...c,exceptions:c.exceptions.filter(e=>e.date!==v.date)}))}>Remove</button></div><DayFields label={v.date} value={v} onChange={d=>changeException(v.date,d)}/></div>)}
        </section>
        <button type="submit" className="sinet-gold-button disabled:opacity-50">{saving?"Saving…":"Save opening hours"}</button>
      </fieldset>
    </form>}
  </div>;
}
