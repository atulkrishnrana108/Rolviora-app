import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { identity, sameOrigin, validId, allowAuthAttempt } from "@/lib/account-server";
import { employerSchemaReady, reviewer, validatePosting } from "@/lib/employer-jobs";
export const dynamic="force-dynamic";
const response=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(req:NextRequest) {
  if(!sameOrigin(req)) return response({error:"Invalid origin."},403);
  const user=await identity();
  if(!user?.verified) return response({error:"Sign in first."},401);
  if(!await allowAuthAttempt(req,"employer-post")) return response({error:"Too many requests. Try again later."},429);
  const payload=validatePosting(await req.json().catch(()=>null));
  if(!payload) return response({error:"Check all fields, the HTTPS application link, description and closing date."},400);
  await employerSchemaReady();
  await db.execute(sql`INSERT INTO rolviora_employer_jobs (id,owner_id,payload) VALUES (${randomUUID()},${user.id},${JSON.stringify(payload)}::jsonb)`);
  return response({ok:true,status:"pending"},201);
}
export async function GET() {
  const user=await identity();
  if(!user?.verified || !reviewer(user.email)) return response({error:"Reviewer access required."},403);
  await employerSchemaReady();
  const result=await db.execute(sql.raw("SELECT id,payload,status,created_at FROM rolviora_employer_jobs ORDER BY created_at DESC LIMIT 500"));
  return response({jobs:result.rows});
}
export async function PATCH(req:NextRequest) {
  if(!sameOrigin(req)) return response({error:"Invalid origin."},403);
  const user=await identity();
  if(!user?.verified || !reviewer(user.email)) return response({error:"Reviewer access required."},403);
  const body=await req.json().catch(()=>null);
  if(!validId(body?.id) || !["approved","rejected"].includes(body?.status)) return response({error:"Invalid review."},400);
  await employerSchemaReady();
  const result=await db.execute(sql`UPDATE rolviora_employer_jobs SET status=${body.status},reviewed_at=now() WHERE id=${body.id} AND status='pending' RETURNING id`);
  return result.rows.length ? response({ok:true}) : response({error:"Job not found."},404);
}
