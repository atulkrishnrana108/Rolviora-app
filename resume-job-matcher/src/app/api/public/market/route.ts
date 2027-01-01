import type { NextRequest } from "next/server";
import { isMarketField, MARKET_COUNTRIES } from "@/lib/market-fields";
import { marketDemand } from "@/lib/market-demand";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest) {
  const field=req.nextUrl.searchParams.get("field") || "all";
  const country=req.nextUrl.searchParams.get("country") || "All locations";
  if(!isMarketField(field) || !(MARKET_COUNTRIES as readonly string[]).includes(country))
    return Response.json({error:"Invalid field or location."},{status:400});
  try {
    return Response.json(await marketDemand(field,country),{headers:{"Cache-Control":"public, s-maxage=600, stale-while-revalidate=1200"}});
  } catch {
    return Response.json({error:"Market data is temporarily unavailable."},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
