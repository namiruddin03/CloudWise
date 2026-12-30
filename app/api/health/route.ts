import { NextResponse } from "next/server";
export async function GET() {
  return NextResponse.json({status:"ok",roll_no:process.env.ROLL_NO||"SET_ROLL_NO_IN_ENV",problem:2,commit:process.env.VERCEL_GIT_COMMIT_SHA||process.env.GIT_COMMIT_SHA||"local-development",timestamp:new Date().toISOString()});
}
