# CloudWise — Cloud Service Model & Cost Advisor

A full-stack implementation of ABES Cloud Hackathon 2026, Problem 2. It recommends service/deployment models, compares five monthly cost options, simulates 24-hour elasticity, persists scenarios in PostgreSQL and exposes a JSON estimate API.

## Stack
- Next.js 14 App Router + React + TypeScript
- Tailwind CSS, Recharts, Lucide
- Neon PostgreSQL (via `pg`)
- Vercel-ready API routes

## Quick start
1. Install Node.js 20+.
2. `npm install`
3. Copy `.env.example` to `.env.local` and set `DATABASE_URL` to a Neon PostgreSQL connection string. Set `ROLL_NO` to your own university roll number.
4. `npm run dev`
5. Open http://localhost:3000

The dashboard's estimator works without a database. Saving/listing scenarios requires `DATABASE_URL`; the table is created automatically on first use. Never commit `.env.local`.

## System parameters
All fixed values are centralized in `lib/config.ts`:
- Target utilisation: 70%
- Minimum instances: 1 every hour
- Scale-up delay: 1 hour
- Month: 30 days / 720 hours
- Fictional ABES rate card prices and capacities

## Cost methodology
- IaaS on-demand: for each hour, calculate required instances using `ceil(RPS / (capacity × 0.70))`, minimum 1; sum instance-hours and multiply by VM hourly rate × 30.
- Reserved IaaS: reserve peak instance count for all 720 monthly hours and apply 40% discount.
- PaaS: simulate the 24-hour curve with one-hour scale-up delay; multiply simulated daily instance-hours by 30 and ₹6/hour.
- SaaS: users × ₹150/month.
- On-premise: ₹2,40,000 / 36 + ₹3,000/month.
- Storage and transfer are added to each option separately at ₹2/GB-month and ₹5/GB.

The PaaS simulator starts with one instance. At each hour, available instances are limited by the previous hour's capacity plus the one-hour delay. A deficit is reported as an SLA breach hour. Fixed provisioning is the peak required instance count held for all 24 hours.

## Innovation features\n- Mixed plan: evaluates each reserved base instance count and adds on-demand capacity for hourly peaks, choosing the lowest compute cost.\n- Break-even: compares cumulative on-premise purchase + upkeep against the cheapest recurring cloud option; reports the first month on-premise becomes cheaper, or not reached.\n- PDF scenario report export from the dashboard.\n\n## Recommendation rules
- OS-level control required → IaaS; otherwise → PaaS.
- Data must stay on campus → Private Cloud; otherwise → Public Cloud.
- SaaS is included in cost comparison but not auto-selected by the current simple rule engine. Hybrid and Community are explained as valid deployment choices but not auto-selected by current inputs.

These transparent rules are intentionally deterministic for viva explanation and can be extended.

## API
### `POST /api/estimate`
Request:
```json
{
  "name":"College ERP",
  "users":800,
  "traffic":[10,8,7,6,5,8,25,60,90,120,100,80,70,65,90,130,150,110,80,55,35,25,18,12],
  "storageGB":500,
  "dataOutGB":120,
  "needsOSControl":false,
  "campusData":false,
  "template":"College ERP"
}
```
Returns recommendation, all cost breakdowns, elasticity chart data, SLA breach hours and assumptions.

### `GET /api/health`
Returns `status`, `roll_no`, `problem: 2`, `commit` and timestamp. Set `ROLL_NO` and let Vercel populate `VERCEL_GIT_COMMIT_SHA`, or set `GIT_COMMIT_SHA`.

### `GET /api/scenarios`
Lists up to 100 saved scenarios.

### `POST /api/scenarios`
Body: `{ "name": "Scenario name", "workload": { ...workload fields... } }`. Calculates and stores the result in PostgreSQL and returns a shareable `/scenario/{id}` path.

### `GET /api/scenarios/{id}`
Returns one saved scenario with workload and result.

## Database
The app creates the `scenarios` table on first request. Equivalent schema is in `db/schema.sql`.

## Deploy
1. Push this project to your own public GitHub repository with your own commits.
2. Import the repository into Vercel.
3. Add `DATABASE_URL` and `ROLL_NO` in Vercel project environment variables.
4. Deploy. Check `/api/health`.
5. Keep the frontend deployed for the required evaluation period. Follow the hackathon zero-cost rules: free tiers only, no payment card and no paid plan.

## Testing checklist
- Run `npm run build`.
- Try zero traffic and high peak traffic.
- Change OS control and campus-data inputs; confirm recommendation changes.
- Confirm five cost rows show compute, storage and transfer.
- Check simulator chart, waste %, saved money and SLA breach hours.
- Save two scenarios and compare them.
- Verify `/api/health` and `/api/estimate`.

## AI declaration
If AI assistance was used, declare the tool and the work it helped with in the hackathon submission. You must understand and be able to explain every file and calculation.
