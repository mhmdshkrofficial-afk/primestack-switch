SELECT 
    t.serial_number,
    t.model,
    t.merchant_id,
    m.legal_name,
    m.code as merchant_code
FROM terminals t
LEFT JOIN merchants m ON t.merchant_id = m.id
WHERE t.status = 'ACTIVE'
ORDER BY t.serial_number;
