# Parc Watch

Who to contact next across a 250,000-vehicle Toyota & Lexus parc: open safety
recalls, overdue services, and batteries losing capacity — each as a worklist
you can sort and work down.

Plus an **Ask about the parc** box: plain-English questions answered over the
same records, with the query shown behind each answer.

Reads `servco_02.parc_watch.vehicle360` — a deep clone of
`workshop_demo.automotive_mobility.vehicle360`, one row per VIN.

- **Live app:** https://vehicle-priority-7474651940795633.aws.databricksapps.com
- **Genie space:** `01f1977486181572aee0093121896869` — "Parc Watch - ask about the parc"
- **Stack:** Databricks AppKit (TypeScript + React), analytics + genie plugins over a SQL warehouse

## Develop

```bash
npm run dev        # http://localhost:8000
npm run typecheck
databricks apps deploy -t default
```
