import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { defaultHours, parseHours, getHoursStatus, type HoursConfig } from "./opening-hours";

export async function readRestaurantHours() {
  let config=defaultHours();
  let storageReady=true;
  try {
    const row=await prisma.restaurantHours.findUnique({where:{id:"sinet"}});
    if(row) config=parseHours(row.config);
  } catch(error: any) {
    // The additive table must be installed before enabling admin controls.
    if(error?.code!=="P2021") throw error;
    storageReady=false;
  }
  return {config,storageReady,status:getHoursStatus(config)};
}

export async function saveRestaurantHours(config: HoursConfig) {
  await prisma.restaurantHours.upsert({where:{id:"sinet"},create:{id:"sinet",config:config as Prisma.InputJsonValue},update:{config:config as Prisma.InputJsonValue}});
}
