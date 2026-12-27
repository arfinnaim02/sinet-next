export const runtime="nodejs";
export const dynamic="force-dynamic";
import { NextResponse } from "next/server";
import { readRestaurantHours } from "../../../lib/restaurant-hours-db";
export async function GET() {
  try {
    const {config,status}=await readRestaurantHours();
    return NextResponse.json({success:true,weekly:config.weekly,exceptions:config.exceptions,prepMinutes:config.prepMinutes,status},{headers:{"Cache-Control":"no-store"}});
  } catch {
    return NextResponse.json({success:false,message:"Opening hours unavailable."},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
