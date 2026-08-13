-- Vehicles with at least one outstanding safety recall, worst first.
-- Longest-unseen cars rank above recently serviced ones with the same count.
-- @param make STRING
SELECT
  vin,
  concat(make, ' ', model)                        AS vehicle,
  model_year                                      AS year,
  open_recall_count                               AS open_recalls,
  current_tenure_type                             AS held_as,
  coalesce(cast(days_since_last_service AS STRING), 'never serviced')
                                                  AS days_since_service,
  last_known_odometer_km                          AS odometer_km,
  current_customer_id                             AS customer
FROM workshop_demo.automotive_mobility.vehicle360
WHERE open_recall_count > 0
  AND (:make = 'All' OR make = :make)
ORDER BY open_recall_count DESC, days_since_last_service DESC NULLS FIRST
LIMIT 200
