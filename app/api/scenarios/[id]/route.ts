import { NextResponse } from "next/server";
import { ensureSchema,getPool } from "@/lib/db";
export async function GET(_:Request,{params}:{params:{id:string}}) {
  try { await ensureSchema(); const r=await getPool().query("SELECT id,name,workload,result,created_at FROM scenarios WHERE id=$1",[params.id]); if(!r.rowCount)return NextResponse.json({error:"Scenario not found."},{status:404}); return NextResponse.json(r.rows[0]); }
  catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Database error"},{status:503});}
}
