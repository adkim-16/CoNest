-- Insert test users (passwords are 'password123' hashed with bcrypt)
INSERT INTO users (username, email, password_hash, first_name, last_name) VALUES
('bryan', 'bryan@example.com', '$2b$10$zJPSw773Y6xXPyoA1YUt0elIaNnrm9LaoNYsHEIZxFJqZJEPRkJge', 'Bryan', 'Phillips'),
('casey', 'casey@example.com', '$2b$10$zJPSw773Y6xXPyoA1YUt0elIaNnrm9LaoNYsHEIZxFJqZJEPRkJge', 'Casey', 'Rhee'),
('ricky', 'ricky@example.com', '$2b$10$zJPSw773Y6xXPyoA1YUt0elIaNnrm9LaoNYsHEIZxFJqZJEPRkJge', 'Ricky', 'Rodriguez'),
('kevin', 'kevin@example.com', '$2b$10$zJPSw773Y6xXPyoA1YUt0elIaNnrm9LaoNYsHEIZxFJqZJEPRkJge', 'Kevin', 'Sokphat');

-- Insert test household (Bryan is the creator)
INSERT INTO households (name, created_by) VALUES ('Team O House', 1);

-- Add users to household (Bryan is admin, others are members)
INSERT INTO household_members (household_id, user_id, role) VALUES
(1, 1, 'admin'),
(1, 2, 'member'),
(1, 3, 'member'),
(1, 4, 'member');
