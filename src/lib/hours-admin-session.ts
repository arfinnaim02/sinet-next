import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
export const HOURS_ADMIN_COOKIE="sinet_hours_admin";
const maxAge=86400;
function sign(payload: string) {
  const password=process.env.ADMIN_PASSWORD;
  if(!password) throw new Error("Admin password is not configured.");
  const key=process.env.AUTH_SECRET && process.env.AUTH_SECRET!=="change-this-secret-before-production" ? process.env.AUTH_SECRET : password;
  return createHmac("sha256",key).update("sinet-hours-v1:"+password+":"+payload).digest("hex");
}
export function createHoursAdminSession() {
  const payload=String(Math.floor(Date.now()/1000)+maxAge)+"."+randomBytes(16).toString("hex");
  return payload+"."+sign(payload);
}
export function verifyHoursAdminSession() {
  try {
    const value=cookies().get(HOURS_ADMIN_COOKIE)?.value||"";
    const [exp,nonce,sig,...extra]=value.split(".");
    if(extra.length || !/^\d+$/.test(exp)|| !/^[a-f0-9]{32}$/.test(nonce)|| !/^[a-f0-9]{64}$/.test(sig)) return false;
    const now=Math.floor(Date.now()/1000);
    if(Number(exp)<=now||Number(exp)>now+maxAge) return false;
    return timingSafeEqual(Buffer.from(sig,"hex"),Buffer.from(sign(exp+"."+nonce),"hex"));
  } catch { return false; }
}
