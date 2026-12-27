"use client";
import {useRestaurantHours} from "../contexts/RestaurantHoursContext";
import {useLanguage} from "../i18n/LanguageContext";
import type {Transition} from "../lib/opening-hours";

export default function RestaurantStatus({compact=false}:{compact?:boolean}) {
  const {data,loading}=useRestaurantHours();
  const {lang}=useLanguage();
  const fi=lang==="fi";
  const status=data?.status;
  function when(v:Transition) {
    const date=v.date===status?.localDate?(fi?"tänään":"today"):new Intl.DateTimeFormat(fi?"fi-FI":"en-GB",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(v.date+"T12:00:00Z"));
    return date+" "+(fi?"klo ":"at ")+v.time;
  }
  let headline=fi?"Tarkistetaan aukioloa":"Checking opening hours";
  let detail="";
  let dot="bg-stone-400";
  if(!loading&&!status) headline=fi?"Aukioloa ei voitu tarkistaa":"Opening hours unavailable";
  if(status) {
    if(status.isOpen&&!status.acceptingOrders) {
      headline=fi?"Verkkotilaukset tauolla":"Online ordering paused";
      detail=fi?"Ravintola on avoinna.":"Restaurant is open.";
      dot="bg-amber-500";
    } else if(status.isOpen) {
      headline=status.closingSoon?(fi?"Suljetaan pian":"Closing soon"):(fi?"Avoinna nyt":"Open now");
      detail=status.closesAt?(fi?"Suljetaan ":"Closes ")+when(status.closesAt):"";
      if(data&&status.acceptingOrders) detail+=(detail?" · ":"")+(fi?"Arvioitu valmistusaika ":"Estimated prep ")+data.prepMinutes+" min";
      dot=status.closingSoon?"bg-amber-500":"bg-emerald-600";
    } else {
      headline=fi?"Suljettu":"Currently closed";
      detail=status.opensAt?(fi?"Avataan ":"Opens ")+when(status.opensAt):(fi?"Tarkista aukioloajat alta.":"See opening hours below.");
      dot="bg-red-500";
    }
  }
  return <div role="status" aria-live="polite" className={compact?"text-center":"border-b border-[#ddcfba] bg-[#fffaf3] px-4 py-3 text-center"}>
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
      <span className="inline-flex items-center gap-2 text-sm font-bold text-[#3b1f18]"><span aria-hidden="true" className={"h-2.5 w-2.5 shrink-0 rounded-full "+dot}/>{headline}</span>
      {detail&&<span className="text-xs leading-5 text-[#7b6255]">{detail}</span>}
    </div>
  </div>;
}
