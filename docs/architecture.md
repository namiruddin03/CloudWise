# CloudWise Architecture

```mermaid
flowchart LR
  U[User Browser] --> F[Next.js UI on Vercel]
  F --> A[Next.js API Routes]
  A --> C[Calculation Engine]
  A --> D[(Neon PostgreSQL)]
  C --> R[Cost & Scaling Result]
  R --> F
```

Frontend: Next.js pages and React components, deployed to Vercel (PaaS).
Backend: Next.js serverless API routes, deployed to Vercel (PaaS).
Database: Neon managed PostgreSQL (DBaaS / PaaS).
Object storage: not required for this implementation.
