import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { estimate, Workload } from "@/lib/calculations";
import { ensureSchema, getPool } from "@/lib/db";
export async function GET() {
  try { await ensureSchema(); const r=await getPool().query("SELECT id,name,workload,result,created_at FROM scenarios ORDER BY created_at DESC LIMIT 100"); return NextResponse.json({scenarios:r.rows}); }
  catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Database error"},{status:503});}
}
export async function POST(req:Request) {
  try {
    const body=await req.json(); const workload=body.workload as Workload; const result=estimate(workload);
    await ensureSchema(); const id=randomUUID().replaceAll("-","").slice(0,12); const name=String(body.name||workload.name||"Untitled scenario").slice(0,80);
    await getPool().query("INSERT INTO scenarios(id,name,workload,result) VALUES($1,$2,$3::jsonb,$4::jsonb)",[id,name,JSON.stringify(workload),JSON.stringify(result)]);
    return NextResponse.json({id,name,url:`/scenario/${id}`,result},{status:201});
  } catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Could not save scenario."},{status:400});}
}
