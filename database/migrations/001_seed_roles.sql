INSERT INTO roles (name, description)
VALUES
  ('Customer', 'Standard PetHub account'),
  ('Admin', 'PetHub administration account')
ON DUPLICATE KEY UPDATE description = VALUES(description);
