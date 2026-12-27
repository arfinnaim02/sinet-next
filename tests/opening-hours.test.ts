import assert from "node:assert/strict";
import {defaultHours,getHoursStatus,parseHours} from "../src/lib/opening-hours";
function at(iso:string, config=defaultHours()) { return getHoursStatus(config,new Date(iso)); }
const checks: [string,()=>void][]=[
  ["winter Monday before opening",()=>{const s=at("2026-12-28T07:59:00Z");assert.equal(s.isOpen,false);assert.deepEqual(s.opensAt,{date:"2026-12-28",time:"10:00"});}],
  ["opening boundary inclusive",()=>assert.equal(at("2026-12-28T08:00:00Z").acceptingOrders,true)],
  ["closing soon",()=>assert.equal(at("2026-12-28T19:35:00Z").closingSoon,true)],
  ["closing boundary exclusive",()=>assert.equal(at("2026-12-28T20:00:00Z").acceptingOrders,false)],
  ["Friday overnight before midnight",()=>assert.deepEqual(at("2026-12-25T21:00:00Z").closesAt,{date:"2026-12-26",time:"02:00"})],
  ["Saturday 01:00 is Friday overnight",()=>assert.equal(at("2026-12-25T23:00:00Z").isOpen,true)],
  ["Saturday 02:00 closes overnight",()=>assert.equal(at("2026-12-26T00:00:00Z").isOpen,false)],
  ["Sunday 01:00 is Saturday overnight",()=>assert.equal(at("2026-12-26T23:00:00Z").isOpen,true)],
  ["Sunday holiday stops prior carryover",()=>{const c=defaultHours();c.exceptions=[{date:"2026-12-27",closed:true,opens:"10:00",closes:"22:00"}];assert.equal(at("2026-12-26T23:00:00Z",c).isOpen,false);}],
  ["special shorter hours",()=>{const c=defaultHours();c.exceptions=[{date:"2026-12-28",closed:false,opens:"12:00",closes:"16:00"}];assert.equal(at("2026-12-28T08:00:00Z",c).isOpen,false);assert.equal(at("2026-12-28T10:00:00Z",c).isOpen,true);assert.equal(at("2026-12-28T14:00:00Z",c).isOpen,false);}],
  ["pause leaves restaurant open",()=>{const c=defaultHours();c.ordersPaused=true;const s=at("2026-12-28T10:00:00Z",c);assert.equal(s.isOpen,true);assert.equal(s.acceptingOrders,false);}],
  ["summer time",()=>{assert.equal(at("2026-07-06T06:59:00Z").isOpen,false);assert.equal(at("2026-07-06T07:00:00Z").isOpen,true);}],
  ["DST change Sunday morning",()=>assert.equal(at("2026-03-29T07:00:00Z").isOpen,true)],
  ["DST end Sunday morning",()=>assert.equal(at("2026-10-25T08:00:00Z").isOpen,true)],
  ["invalid dates and duplicate dates rejected",()=>{const c=defaultHours();c.exceptions=[{date:"2026-02-30",closed:true,opens:"10:00",closes:"22:00"}];assert.throws(()=>parseHours(c));c.exceptions=[{date:"2026-12-28",closed:true,opens:"10:00",closes:"22:00"},{date:"2026-12-28",closed:true,opens:"10:00",closes:"22:00"}];assert.throws(()=>parseHours(c));}],
  ["all weekly closed and future special date",()=>{const c=defaultHours();c.weekly=c.weekly.map(d=>({...d,closed:true}));c.exceptions=[{date:"2027-02-01",closed:false,opens:"11:00",closes:"20:00"}];assert.deepEqual(at("2026-12-28T10:00:00Z",c).opensAt,{date:"2027-02-01",time:"11:00"});}],
];
for(const [name,test] of checks){test();console.log("PASS "+name);}
console.log(checks.length+" opening-hours tests passed.");
