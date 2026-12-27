"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
import type { Day, Exception, HoursStatus } from "../lib/opening-hours";

type HoursData={weekly:Day[];exceptions:Exception[];prepMinutes:number;status:HoursStatus};
type HoursContext={data:HoursData|null;loading:boolean};
const Context=createContext<HoursContext>({data:null,loading:true});
export function RestaurantHoursProvider({children}:{children:ReactNode}) {
  const [data,setData]=useState<HoursData|null>(null);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    let active=true,sequence=0;
    let controller:AbortController|undefined;
    const refresh=async()=>{
      const seq=++sequence;
      controller?.abort(); controller=new AbortController();
      try {
        const response=await fetch("/api/restaurant-hours",{cache:"no-store",signal:controller.signal});
        const result=await response.json();
        if(!response.ok||!result.success) throw new Error("Unavailable");
        if(active&&seq===sequence) setData(result);
      } catch {if(active&&seq===sequence) setData(null);}
      finally {if(active&&seq===sequence) setLoading(false);}
    };
    void refresh();
    const timer=window.setInterval(refresh,30000);
    window.addEventListener("focus",refresh);
    const onVisible=()=>{if(document.visibilityState==="visible") void refresh();};
    document.addEventListener("visibilitychange",onVisible);
    return ()=>{active=false;controller?.abort();window.clearInterval(timer);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",onVisible);};
  },[]);
  return <Context.Provider value={{data,loading}}>{children}</Context.Provider>;
}
export function useRestaurantHours(){return useContext(Context);}
