-- Headline counts for the whole parc, with an optional marque filter.
-- @param make STRING
SELECT
  count(*)                                                        AS vehicles,
  sum(CASE WHEN open_recall_count > 0 THEN 1 ELSE 0 END)          AS recall_vehicles,
  sum(open_recall_count)                                          AS open_recalls,
  sum(CASE WHEN service_due THEN 1 ELSE 0 END)                    AS service_due_vehicles,
  sum(CASE WHEN last_service_date IS NULL THEN 1 ELSE 0 END)      AS never_serviced_vehicles,
  sum(CASE WHEN battery_soh_pct < 80 THEN 1 ELSE 0 END)           AS battery_risk_vehicles,
  sum(CASE WHEN battery_soh_pct IS NOT NULL THEN 1 ELSE 0 END)    AS electrified_vehicles,
  sum(
    CASE
      WHEN open_recall_count > 0 OR service_due OR battery_soh_pct < 80 THEN 1
      ELSE 0
    END
  )                                                               AS needs_attention,
  max(last_service_date)                                          AS data_through
FROM workshop_demo.automotive_mobility.vehicle360
WHERE (:make = 'All' OR make = :make)
