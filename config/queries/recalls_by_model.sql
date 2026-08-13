-- Where the outstanding recalls are concentrated, by model.
-- @param make STRING
SELECT
  concat(make, ' ', model)                               AS model,
  sum(CASE WHEN open_recall_count > 0 THEN 1 ELSE 0 END) AS vehicles
FROM workshop_demo.automotive_mobility.vehicle360
WHERE (:make = 'All' OR make = :make)
GROUP BY concat(make, ' ', model)
HAVING sum(CASE WHEN open_recall_count > 0 THEN 1 ELSE 0 END) > 0
ORDER BY vehicles DESC
LIMIT 10
