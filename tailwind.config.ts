import type { Config } from "tailwindcss";
const config: Config = { content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"], theme: { extend: { colors: { ink:"#101828", brand:"#3157D5", aqua:"#13B8A6" }, boxShadow:{ soft:"0 18px 50px rgba(20,35,70,.08)" } } }, plugins: [] };
export default config;