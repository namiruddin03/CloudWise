import { NextResponse } from "next/server";
import { estimate, Workload } from "@/lib/calculations";
export async function POST(req:Request) {
  try { const body=await req.json(); const result=estimate(body as Workload); return NextResponse.json(result); }
  catch(e) { return NextResponse.json({error:e instanceof Error?e.message:"Invalid workload."},{status:400}); }
}
