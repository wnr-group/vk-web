BEGIN;

ALTER TABLE order_items ADD COLUMN stock_reserved boolean NOT NULL DEFAULT false;

-- Earlier checkouts decremented furnished inventory at checkout and upon successful
-- re-reservation. A late payment flagged for attention emitted no CONFIRMED transition.
UPDATE order_items i
SET stock_reserved = true
FROM orders o, products p
WHERE i.order_id = o.id AND i.product_id = p.id
  AND i.category = 'FURNISHED' AND p.stock IS NOT NULL
  AND (o.payment_status = 'PENDING' OR (o.payment_status = 'PAID' AND EXISTS (
    SELECT 1 FROM order_events e WHERE e.order_id = o.id
      AND e.type = 'PAYMENT_RECEIVED' AND e.to_status = 'CONFIRMED'
  )));

COMMIT;
