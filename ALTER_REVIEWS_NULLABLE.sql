ALTER TABLE performance_reviews
ALTER COLUMN review_period_start DROP NOT NULL,
ALTER COLUMN review_period_end DROP NOT NULL;
