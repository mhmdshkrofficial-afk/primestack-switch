-- Check the direct ledger payout entry
SELECT 
    je.id AS journal_entry_id, 
    je.type, 
    je.status, 
    je.reference, 
    jev.account_id, 
    jev.amount_cents, 
    jev.direction, 
    a.name AS account_name, 
    a.type AS account_type 
FROM journal_entries je 
JOIN journal_entry_values jev ON je.id = jev.journal_entry_id 
JOIN accounts a ON jev.account_id = a.id 
WHERE je.reference LIKE '%PAYOUT%' 
ORDER BY je.created_at DESC 
LIMIT 5;
