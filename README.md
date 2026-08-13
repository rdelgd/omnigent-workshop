# Parc Watch

Who to contact next across a 250,000-vehicle Toyota & Lexus parc: open safety
recalls, overdue services, and batteries losing capacity — each as a worklist
you can sort and work down.

Reads `workshop_demo.automotive_mobility.vehicle360` (one row per VIN).

- **Live app:** _added after first deploy_
- **Stack:** Databricks AppKit (TypeScript + React), analytics plugin over a SQL warehouse

## Develop

```bash
npm run dev        # http://localhost:8000
npm run typecheck
databricks apps deploy -t default
```
