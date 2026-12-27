export const runtime="nodejs";
export const dynamic="force-dynamic";
import { NextResponse } from "next/server";
import { verifyHoursAdminSession } from "../../../../lib/hours-admin-session";
import { readRestaurantHours,saveRestaurantHours } from "../../../../lib/restaurant-hours-db";
import { parseHours } from "../../../../lib/opening-hours";
const reply=(body: object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function GET() {
  if(!verifyHoursAdminSession()) return reply({success:false,message:"Sign out and sign in again to manage opening hours."},401);
  try {return reply({success:true,...await readRestaurantHours()});} catch {return reply({success:false,message:"Unable to load opening hours."},503);}
}
export async function PATCH(request: Request) {
  if(!verifyHoursAdminSession()) return reply({success:false,message:"Please sign in again."},401);
  if(!request.headers.get("content-type")?.startsWith("application/json")) return reply({success:false,message:"JSON required."},415);
  const origin=request.headers.get("origin");
  if(origin) {
    const host=request.headers.get("host");
    try {if(new URL(origin).host!==host) return reply({success:false,message:"Invalid origin."},403);} catch {return reply({success:false,message:"Invalid origin."},403);}
  }
  let config;
  try {config=parseHours(await request.json());} catch(error: any) {return reply({success:false,message:error?.message||"Invalid hours."},400);}
  try {
    const current=await readRestaurantHours();
    if(!current.storageReady) return reply({success:false,message:"Opening hours storage is not installed. Apply the additive SQL first."},503);
    await saveRestaurantHours(config);
    return reply({success:true,...await readRestaurantHours()});
  } catch {return reply({success:false,message:"Could not save hours. Please try again."},503);}
}
