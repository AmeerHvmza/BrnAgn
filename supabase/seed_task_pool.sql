-- Seeds task_pool with 9 rows per category (3 per tier), 54 rows total.
-- Must be run with the service role / SQL editor -- task_pool has no client
-- insert policy (see 0001_init.sql), by design.
-- Run this AFTER 0001_init.sql and BEFORE any user completes onboarding.

insert into task_pool (category, description, difficulty_tier, xp_value) values
-- sleep
('sleep', 'Go to bed by 11 PM tonight', 'easy', 5),
('sleep', 'No caffeine after 2 PM', 'easy', 5),
('sleep', 'Turn off screens 30 minutes before bed', 'easy', 6),
('sleep', 'Get 7+ hours of sleep tonight', 'medium', 12),
('sleep', 'Wake up at a consistent time', 'medium', 10),
('sleep', 'Keep your phone out of bed tonight', 'medium', 12),
('sleep', 'Get 8 hours of sleep, lights out by 10 PM', 'hard', 20),
('sleep', 'No caffeine after 12 PM and 8 hours of sleep', 'hard', 22),
('sleep', 'Full digital sunset: no screens for 1 hour before bed', 'hard', 20),

-- water
('water', 'Drink a glass of water right when you wake up', 'easy', 5),
('water', 'Carry a water bottle with you today', 'easy', 5),
('water', 'Drink 4 glasses of water today', 'easy', 6),
('water', 'Drink 6 glasses of water today', 'medium', 12),
('water', 'Replace one sugary drink with water', 'medium', 10),
('water', 'Drink 2 liters of water today', 'medium', 12),
('water', 'Drink 3 liters of water today', 'hard', 20),
('water', 'No sugary drinks today -- water only', 'hard', 22),
('water', 'Drink a glass of water before every meal, 3L total', 'hard', 20),

-- exercise
('exercise', 'Take a 10-minute walk', 'easy', 5),
('exercise', '5 minutes of stretching', 'easy', 5),
('exercise', 'Take the stairs instead of the elevator today', 'easy', 6),
('exercise', 'Take a 20-minute walk or light workout', 'medium', 12),
('exercise', '15 minutes of bodyweight exercise', 'medium', 12),
('exercise', 'Take a 30-minute walk', 'medium', 10),
('exercise', '45-minute workout session', 'hard', 22),
('exercise', 'Run or jog for 20 minutes', 'hard', 20),
('exercise', 'Full workout session, 45+ minutes', 'hard', 22),

-- screen_time
('screen_time', 'No phone for the first 30 minutes after waking', 'easy', 5),
('screen_time', 'One hour today without social media', 'easy', 5),
('screen_time', 'Turn on screen time tracking for today', 'easy', 4),
('screen_time', 'Keep social media under 2 hours today', 'medium', 12),
('screen_time', 'No phone during meals today', 'medium', 10),
('screen_time', 'Take a 2-hour screen-free block today', 'medium', 12),
('screen_time', 'Keep social media under 1 hour today', 'hard', 20),
('screen_time', 'No screens after 8 PM tonight', 'hard', 20),
('screen_time', 'Under 3 hours of total screen time today', 'hard', 22),

-- mind
('mind', '5 minutes of deep breathing', 'easy', 5),
('mind', 'Write down one thing you''re grateful for', 'easy', 4),
('mind', 'Take a 1-minute mindfulness pause', 'easy', 4),
('mind', '10-minute meditation', 'medium', 12),
('mind', 'Journal for 5 minutes', 'medium', 10),
('mind', '15 minutes of quiet reflection, no phone', 'medium', 12),
('mind', '20-minute meditation session', 'hard', 20),
('mind', 'Journal for 15 minutes about your goals', 'hard', 20),
('mind', '30 minutes phone-free reflection and planning', 'hard', 22),

-- shower
('shower', 'Take a shower today', 'easy', 4),
('shower', 'Wash your face morning and night', 'easy', 5),
('shower', 'Brush your teeth twice today', 'easy', 4),
('shower', 'End your shower with 15 seconds of cold water', 'medium', 12),
('shower', 'Full skincare routine, morning and night', 'medium', 10),
('shower', 'Shower and change into fresh clothes', 'medium', 10),
('shower', 'Take a full cold shower', 'hard', 22),
('shower', 'Shower twice today, morning and night', 'hard', 18),
('shower', 'Cold shower plus a full grooming routine', 'hard', 20);
