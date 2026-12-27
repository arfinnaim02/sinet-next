export const TIME_ZONE = "Europe/Helsinki";
export const DAYS = ["mon","tue","wed","thu","fri","sat","sun"] as const;
export type Day = { closed: boolean; opens: string; closes: string };
export type Exception = Day & { date: string };
export type HoursConfig = { weekly: Day[]; exceptions: Exception[]; ordersPaused: boolean; prepMinutes: number };
export type Transition = { date: string; time: string };
export type HoursStatus = { isOpen: boolean; acceptingOrders: boolean; closingSoon: boolean; closesAt: Transition | null; opensAt: Transition | null; localDate: string; localTime: string };
export function defaultHours(): HoursConfig {
  return { weekly: DAYS.map((_,i)=>({closed:false,opens:"10:00",closes:i===4||i===5?"02:00":"22:00"})),exceptions:[],ordersPaused:false,prepMinutes:20 };
}
function minute(s: string) { const [h,m]=s.split(":").map(Number); return h*60+m; }
function dateShift(s: string,n: number) { const d=new Date(s+"T00:00:00Z"); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }
function weekday(s: string) { return (new Date(s+"T00:00:00Z").getUTCDay()+6)%7; }
function isDate(s: unknown): s is string {
  if(typeof s!=="string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d=new Date(s+"T00:00:00Z"); return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===s && s>="2000-01-01" && s<="2100-12-31";
}
function validDay(v: any): v is Day {
  const time=(s: unknown)=>typeof s==="string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  return !!v && typeof v.closed==="boolean" && time(v.opens) && time(v.closes) && (v.closed || v.opens!==v.closes);
}
export function parseHours(v: any): HoursConfig {
  if(!v || !Array.isArray(v.weekly) || v.weekly.length!==7 || !v.weekly.every(validDay) ||
    !Array.isArray(v.exceptions) || v.exceptions.length>120 || !v.exceptions.every((e: any)=>!!e&&isDate(e.date)&&validDay(e)) ||
    new Set(v.exceptions.map((e: Exception)=>e.date)).size!==v.exceptions.length ||
    typeof v.ordersPaused!=="boolean" || !Number.isInteger(v.prepMinutes) || v.prepMinutes<5 || v.prepMinutes>180) {
    throw new Error("Invalid opening hours. Use valid times, unique dates and a preparation time of 5–180 minutes.");
  }
  const day=(d: Day)=>({closed:d.closed,opens:d.opens,closes:d.closes});
  return {weekly:v.weekly.map(day),exceptions:v.exceptions.map((e: Exception)=>({...day(e),date:e.date})).sort((a: Exception,b: Exception)=>a.date.localeCompare(b.date)),ordersPaused:v.ordersPaused,prepMinutes:v.prepMinutes};
}
function localParts(now: Date) {
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:TIME_ZONE,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now);
  const get=(k: string)=>parts.find(p=>p.type===k)?.value || "";
  return {date:get("year")+"-"+get("month")+"-"+get("day"),time:get("hour")+":"+get("minute")};
}
function rule(c: HoursConfig,date: string) { return c.exceptions.find(e=>e.date===date)||c.weekly[weekday(date)]; }
// Each interval is restricted to its local calendar date. A special date replaces
// the entire day, including overnight hours carried over from the previous date.
function intervals(c: HoursConfig,date: string): [number,number][] {
  const result: [number,number][]=[];
  const today=rule(c,date);
  if(!c.exceptions.some(e=>e.date===date)) {
    const prev=rule(c,dateShift(date,-1));
    if(!prev.closed && minute(prev.closes)<minute(prev.opens) && minute(prev.closes)>0) result.push([0,minute(prev.closes)]);
  }
  if(!today.closed) {
    const start=minute(today.opens), end=minute(today.closes);
    result.push([start,end>start?end:1440]);
  }
  return result;
}
function transition(date: string,n: number): Transition {
  const m=((n%1440)+1440)%1440;
  return {date:dateShift(date,Math.floor(n/1440)),time:String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
}
export function getHoursStatus(c: HoursConfig,now=new Date()): HoursStatus {
  const local=localParts(now), m=minute(local.time);
  // Merge touching intervals, including midnight, for correct overnight closing times.
  // Look far enough to cover all consecutive exceptions plus a weekly cycle.
  const ranges: [number,number][]=[];
  const futureExceptions=c.exceptions.filter(e=>e.date>=local.date).length;
  const horizon=Math.max(14,futureExceptions+8);
  for(let d=0;d<=horizon;d++) for(const [a,b] of intervals(c,dateShift(local.date,d))) ranges.push([d*1440+a,d*1440+b]);
  ranges.sort((a,b)=>a[0]-b[0]);
  const merged: [number,number][]=[];
  for(const r of ranges) {
    const last=merged[merged.length-1];
    if(last && r[0]<=last[1]) last[1]=Math.max(last[1],r[1]); else merged.push([r[0],r[1]]);
  }
  const current=merged.find(r=>r[0]<=m && m<r[1]);
  const next=merged.find(r=>r[0]>m);
  const distant=!next?c.exceptions.find(e=>!e.closed&&e.date>dateShift(local.date,horizon)):undefined;
  const isOpen=!!current;
  return {isOpen,acceptingOrders:isOpen&&!c.ordersPaused,closingSoon:!!current && current[1]-m<=30,
    closesAt:current&&current[1]<(horizon+1)*1440?transition(local.date,current[1]):null,
    opensAt:next?transition(local.date,next[0]):distant?{date:distant.date,time:distant.opens}:null,localDate:local.date,localTime:local.time};
}
