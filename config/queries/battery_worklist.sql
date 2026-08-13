-- Electric and plug-in vehicles ranked by remaining battery capacity.
-- Below roughly 80% is where owners start to notice lost range.
-- @param make STRING
SELECT
  vin,
  concat(make, ' ', model)                        AS vehicle,
  model_year                                      AS year,
  powertrain,
  round(battery_soh_pct, 1)                       AS battery_health_pct,
  round(avg_state_of_charge_pct, 0)               AS avg_charge_pct,
  last_known_odometer_km                          AS odometer_km,
  open_recall_count                               AS open_recalls,
  current_customer_id                             AS customer
FROM workshop_demo.automotive_mobility.vehicle360
WHERE battery_soh_pct IS NOT NULL
  AND (:make = 'All' OR make = :make)
ORDER BY battery_soh_pct ASC, last_known_odometer_km DESC
LIMIT 200
