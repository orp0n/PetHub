ALTER TABLE adoption_listings
  ADD COLUMN photo_score DECIMAL(5,2) NULL AFTER published_at;
