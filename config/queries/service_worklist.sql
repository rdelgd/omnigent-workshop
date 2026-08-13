-- Vehicles flagged as due for service, longest-unseen first.
-- Cars that have never been through a workshop sort to the very top.
-- @param make STRING
SELECT
  vin,
  concat(make, ' ', model)                        AS vehicle,
  model_year                                      AS year,
  coalesce(cast(days_since_last_service AS STRING), 'never serviced')
                                                  AS days_since_service,
  last_service_date                               AS last_seen,
  service_visits                                  AS visits,
  round(lifetime_service_spend, 0)                AS lifetime_spend,
  coalesce(top_failing_system, '—')               AS watch_area,
  current_tenure_type                             AS held_as,
  current_customer_id                             AS customer
FROM workshop_demo.automotive_mobility.vehicle360
WHERE service_due
  AND (:make = 'All' OR make = :make)
ORDER BY days_since_last_service DESC NULLS FIRST, lifetime_service_spend DESC
LIMIT 200
