INSERT INTO users (username, password, role)
VALUES ('admin', '$2a$10$A.y600AXAZ5cA7zQC//f3.5KQ/HaKfQZGlA8J9qGaxXNqhTXmCdNm', 'ADMIN')
ON CONFLICT (username) DO NOTHING;
