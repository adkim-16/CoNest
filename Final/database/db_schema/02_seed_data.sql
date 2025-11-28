-- Insert test users (passwords are 'password123' hashed with bcrypt)
INSERT INTO users (username, email, password_hash, first_name, last_name) VALUES
('bryan', 'bryan@example.com', '$2b$10$zJPSw773Y6xXPyoA1YUt0elIaNnrm9LaoNYsHEIZxFJqZJEPRkJge', 'Bryan', 'Phillips'),
('casey', 'casey@example.com', '$2b$10$zJPSw773Y6xXPyoA1YUt0elIaNnrm9LaoNYsHEIZxFJqZJEPRkJge', 'Casey', 'Rhee'),
('ricky', 'ricky@example.com', '$2b$10$zJPSw773Y6xXPyoA1YUt0elIaNnrm9LaoNYsHEIZxFJqZJEPRkJge', 'Ricky', 'Rodriguez'),
('kevin', 'kevin@example.com', '$2b$10$zJPSw773Y6xXPyoA1YUt0elIaNnrm9LaoNYsHEIZxFJqZJEPRkJge', 'Kevin', 'Sokphat');

-- Insert test household (Bryan is the creator)
INSERT INTO households (name, created_by, invite_code) VALUES ('Team O House', 1, 'HOUSE-TEAM');

-- Add users to household (Bryan is admin, others are members)
INSERT INTO household_members (household_id, user_id, role) VALUES
(1, 1, 'admin'),
(1, 2, 'member'),
(1, 3, 'member'),
(1, 4, 'member');

-- Insert chores (various statuses and assignments)
INSERT INTO chores (household_id, name, description, assigned_to, status, deadline, frequency) VALUES
(1, 'Clean bathroom', 'Deep clean all surfaces, mirrors, and floors', 1, 'Pending', DATE_ADD(CURDATE(), INTERVAL 3 DAY), 'weekly'),
(1, 'Take out trash', 'Take all trash and recycling to curb', 2, 'In Progress', DATE_ADD(CURDATE(), INTERVAL 1 DAY), 'weekly'),
(1, 'Vacuum living room', 'Vacuum carpets and rugs', 3, 'Completed', DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'weekly'),
(1, 'Wash dishes', 'Clean all dishes and put away', 4, 'Pending', CURDATE(), 'daily'),
(1, 'Mow lawn', 'Mow front and back yard', 1, 'Pending', DATE_ADD(CURDATE(), INTERVAL 7 DAY), 'biweekly'),
(1, 'Grocery shopping', 'Buy weekly groceries', 2, 'In Progress', DATE_ADD(CURDATE(), INTERVAL 2 DAY), 'weekly'),
(1, 'Clean kitchen', 'Wipe counters, clean appliances', 3, 'Pending', DATE_ADD(CURDATE(), INTERVAL 4 DAY), 'weekly');

-- Insert bills (various statuses)
INSERT INTO bills (household_id, name, amount, due_date, status, created_by, split_type) VALUES
(1, 'Electricity', 120.50, DATE_ADD(CURDATE(), INTERVAL 5 DAY), 'Pending', 1, 'equal'),
(1, 'Internet', 79.99, DATE_ADD(CURDATE(), INTERVAL 10 DAY), 'Pending', 2, 'equal'),
(1, 'Water', 45.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'Overdue', 3, 'equal'),
(1, 'Rent', 2000.00, DATE_ADD(CURDATE(), INTERVAL 15 DAY), 'Pending', 1, 'equal'),
(1, 'Netflix Subscription', 15.99, DATE_ADD(CURDATE(), INTERVAL 3 DAY), 'Paid', 4, 'equal');

-- Insert bill payments (split equally among 4 members)
-- Electricity: $120.50 / 4 = $30.125 each
INSERT INTO bill_payments (bill_id, user_id, amount_owed, amount_paid, paid) VALUES
(1, 1, 30.13, 0, FALSE),
(1, 2, 30.13, 0, FALSE),
(1, 3, 30.12, 30.12, TRUE),
(1, 4, 30.12, 0, FALSE);

-- Internet: $79.99 / 4 = $19.9975 each
INSERT INTO bill_payments (bill_id, user_id, amount_owed, amount_paid, paid) VALUES
(2, 1, 20.00, 0, FALSE),
(2, 2, 20.00, 20.00, TRUE),
(2, 3, 20.00, 0, FALSE),
(2, 4, 19.99, 0, FALSE);

-- Water: $45.00 / 4 = $11.25 each
INSERT INTO bill_payments (bill_id, user_id, amount_owed, amount_paid, paid) VALUES
(3, 1, 11.25, 0, FALSE),
(3, 2, 11.25, 0, FALSE),
(3, 3, 11.25, 0, FALSE),
(3, 4, 11.25, 0, FALSE);

-- Rent: $2000.00 / 4 = $500.00 each
INSERT INTO bill_payments (bill_id, user_id, amount_owed, amount_paid, paid) VALUES
(4, 1, 500.00, 500.00, TRUE),
(4, 2, 500.00, 500.00, TRUE),
(4, 3, 500.00, 0, FALSE),
(4, 4, 500.00, 0, FALSE);

-- Netflix: $15.99 / 4 = $3.9975 each
INSERT INTO bill_payments (bill_id, user_id, amount_owed, amount_paid, paid) VALUES
(5, 1, 4.00, 4.00, TRUE),
(5, 2, 4.00, 4.00, TRUE),
(5, 3, 4.00, 4.00, TRUE),
(5, 4, 3.99, 3.99, TRUE);

-- Insert supplies (mix of shared and personal items)
INSERT INTO supplies (household_id, name, owner_id, tag, status, is_shared, purchase_date, expiration_date) VALUES
(1, 'Milk', 1, 'Food', 'Expiring Soon', TRUE, DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_ADD(CURDATE(), INTERVAL 2 DAY)),
(1, 'Eggs', 2, 'Food', NULL, TRUE, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_ADD(CURDATE(), INTERVAL 10 DAY)),
(1, 'Bread', 3, 'Food', NULL, TRUE, DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_ADD(CURDATE(), INTERVAL 5 DAY)),
(1, 'Toilet Paper', 1, 'Household', NULL, TRUE, DATE_SUB(CURDATE(), INTERVAL 10 DAY), NULL),
(1, 'Paper Towels', 2, 'Household', NULL, TRUE, DATE_SUB(CURDATE(), INTERVAL 7 DAY), NULL),
(1, 'Laundry Detergent', 3, 'Household', NULL, TRUE, DATE_SUB(CURDATE(), INTERVAL 15 DAY), NULL),
(1, 'Shampoo', 1, 'Personal', NULL, FALSE, DATE_SUB(CURDATE(), INTERVAL 20 DAY), NULL),
(1, 'Toothpaste', 2, 'Personal', NULL, FALSE, DATE_SUB(CURDATE(), INTERVAL 14 DAY), NULL),
(1, 'Yogurt', 4, 'Food', 'Expired', TRUE, DATE_SUB(CURDATE(), INTERVAL 8 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(1, 'Cheese', 1, 'Food', NULL, TRUE, DATE_SUB(CURDATE(), INTERVAL 4 DAY), DATE_ADD(CURDATE(), INTERVAL 3 DAY)),
(1, 'Cleaning Spray', 2, 'Household', NULL, TRUE, DATE_SUB(CURDATE(), INTERVAL 12 DAY), NULL),
(1, 'Laptop Charger', 3, 'Personal', NULL, FALSE, NULL, NULL);

-- Insert tasks (various priorities and statuses)
INSERT INTO tasks (household_id, name, description, priority, status, assigned_to, created_by, due_date, completed) VALUES
(1, 'Buy groceries', 'Weekly shopping trip for household items', 'high priority', 'Pending', 2, 1, DATE_ADD(CURDATE(), INTERVAL 2 DAY), FALSE),
(1, 'Fix leaky faucet', 'Kitchen sink faucet needs repair', 'high priority', 'In Progress', 3, 2, DATE_ADD(CURDATE(), INTERVAL 5 DAY), FALSE),
(1, 'Organize storage room', 'Clean and organize the storage area', 'medium priority', 'Pending', 4, 1, DATE_ADD(CURDATE(), INTERVAL 7 DAY), FALSE),
(1, 'Update household budget', 'Review and update monthly budget spreadsheet', 'medium priority', 'Completed', 1, 3, DATE_SUB(CURDATE(), INTERVAL 3 DAY), TRUE),
(1, 'Plan housewarming party', 'Organize details for upcoming party', 'low priority', 'Pending', 2, 4, DATE_ADD(CURDATE(), INTERVAL 14 DAY), FALSE),
(1, 'Set up WiFi extender', 'Install WiFi extender in basement', 'high priority', 'In Progress', 1, 2, DATE_ADD(CURDATE(), INTERVAL 1 DAY), FALSE),
(1, 'Deep clean refrigerator', 'Remove all items and thoroughly clean', 'medium priority', 'Pending', 3, 1, DATE_ADD(CURDATE(), INTERVAL 6 DAY), FALSE),
(1, 'Change air filters', 'Replace HVAC air filters', 'medium priority', 'Completed', 4, 3, DATE_SUB(CURDATE(), INTERVAL 5 DAY), TRUE);

-- Insert agreements (household rules and agreements)
INSERT INTO agreements (household_id, title, description, last_modified_by) VALUES
(1, 'Quiet Hours', 'No loud noise or music after 10 PM on weekdays and 11 PM on weekends. Be respectful of others studying or sleeping.', 1),
(1, 'Cleaning Schedule', 'Each roommate is responsible for their assigned weekly chores. Chores rotate monthly. Kitchen must be cleaned immediately after cooking.', 2),
(1, 'Guest Policy', 'Overnight guests are allowed but please notify roommates in advance. Maximum 2 nights per week per roommate.', 3),
(1, 'Shared Items', 'Food and household items marked as "shared" are for everyone. Personal items should be clearly labeled. Replace what you use.', 1),
(1, 'Bills and Payments', 'All bills are split equally. Payments are due by the 5th of each month. Use the app to track who has paid.', 2),
(1, 'Kitchen Rules', 'Clean up immediately after cooking. Label personal food items. Take turns buying shared groceries.', 4);
