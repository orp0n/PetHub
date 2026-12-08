-- Search clinics and filter services.
SELECT DISTINCT c.*
FROM clinics c
LEFT JOIN clinic_services cs ON cs.clinic_id = c.id
WHERE c.is_active = TRUE
  AND (? IS NULL OR c.city = ?)
  AND (? IS NULL OR c.is_open = TRUE)
  AND (? IS NULL OR CONCAT_WS(' ', c.name, c.city, c.area, cs.service_name)
       LIKE CONCAT('%', ?, '%'))
ORDER BY c.city, c.name;

-- Clinic services and veterinarians.
SELECT service_name FROM clinic_services WHERE clinic_id = ? ORDER BY service_name;
SELECT * FROM veterinarians WHERE clinic_id = ? ORDER BY full_name;
