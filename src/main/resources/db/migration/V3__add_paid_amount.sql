ALTER TABLE reservations
    ADD COLUMN paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0
    CHECK (paid_amount >= 0 AND paid_amount <= total_price);
