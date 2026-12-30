import "./globals.css";
import type { Metadata } from "next";
export const metadata:Metadata={title:"CloudWise | Cloud Cost & Scaling Advisor",description:"Cloud service model recommendations, monthly cost comparison and elasticity simulation."};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
