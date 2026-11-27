-- 1. Read the published questions exported by the previous script.
CREATE TEMP TABLE seed_q (question_id bigint, quiz_id bigint, quiz_title text,
                          owner_id bigint, text text, correct_index int);
COPY seed_q FROM '/tmp/published_questions.csv' CSV;

-- 2. Remove previously seeded attempts, so the script can be run again.
DELETE FROM attempt_answers WHERE attempt_id IN
    (SELECT id FROM attempts WHERE user_id BETWEEN 1001 AND 1035);
DELETE FROM attempts WHERE user_id BETWEEN 1001 AND 1035;

-- 3. Each student gets a random "skill" between 0.45 and 1.00.
CREATE TEMP TABLE seed_students AS
SELECT g AS user_id, 0.45 + random() * 0.55 AS skill
FROM generate_series(1001, 1035) AS g;

-- 4. One line per seeded quiz, with its number of questions.
CREATE TEMP TABLE seed_quizzes AS
SELECT quiz_id, max(quiz_title) AS quiz_title, max(owner_id) AS owner_id, count(*)::int AS total
FROM seed_q GROUP BY quiz_id;

-- 5. Attempts: about 80% of the (student, quiz) pairs take the quiz,
--    at a random moment within the last 14 days.
--    nextval(...) takes the next id from the table's own id sequence.
CREATE TEMP TABLE seed_attempts AS
SELECT nextval(pg_get_serial_sequence('attempts', 'id')) AS id,
       s.user_id, s.skill, z.quiz_id, z.quiz_title, z.owner_id, z.total,
       localtimestamp - random() * interval '14 days' AS taken_at
FROM seed_students s CROSS JOIN seed_quizzes z
WHERE random() < 0.8;

-- About 25% of the pairs try a second time (this fills the history).
INSERT INTO seed_attempts
SELECT nextval(pg_get_serial_sequence('attempts', 'id')),
       s.user_id, s.skill, z.quiz_id, z.quiz_title, z.owner_id, z.total,
       localtimestamp - random() * interval '7 days'
FROM seed_students s CROSS JOIN seed_quizzes z
WHERE random() < 0.25;

-- 6. For every attempt and every question, draw random numbers.
--    p_ok = chance to answer correctly = student's skill x question difficulty.
--    The question difficulty is fixed per question (between 0.55 and 1.00),
--    so some questions are consistently missed more than others.
CREATE TEMP TABLE seed_answers AS
SELECT a.id AS attempt_id, q.question_id, q.text AS question_text, q.correct_index,
       random() AS r_blank, random() AS r_ok, random() AS r_pick,
       (a.skill * (0.55 + 0.45 * ((q.question_id * 37) % 10) / 9.0))::double precision AS p_ok
FROM seed_attempts a JOIN seed_q q ON q.quiz_id = a.quiz_id;

-- 7. Decide each answer: 3% left blank; otherwise correct with probability p_ok;
--    otherwise a random WRONG option (never the correct one).
CREATE TEMP TABLE seed_final AS
SELECT attempt_id, question_id, question_text,
       (r_blank >= 0.03 AND r_ok < p_ok) AS is_correct,
       CASE WHEN r_blank < 0.03 THEN NULL
            WHEN r_ok < p_ok THEN correct_index
            ELSE (correct_index + 1 + floor(r_pick * 3)::int) % 4
       END AS chosen_index
FROM seed_answers;

-- 8. Save: the score is the number of correct answers of each attempt.
INSERT INTO attempts (id, quiz_id, quiz_title, quiz_owner_id, user_id, score, total, taken_at)
SELECT a.id, a.quiz_id, a.quiz_title, a.owner_id, a.user_id,
       count(*) FILTER (WHERE f.is_correct)::int, a.total, a.taken_at
FROM seed_attempts a JOIN seed_final f ON f.attempt_id = a.id
GROUP BY a.id, a.quiz_id, a.quiz_title, a.owner_id, a.user_id, a.total, a.taken_at;

INSERT INTO attempt_answers (attempt_id, question_id, question_text, chosen_index, correct)
SELECT attempt_id, question_id, question_text, chosen_index, is_correct FROM seed_final;

-- Report
SELECT quiz_title, count(*) AS attempts,
       round(avg(score::numeric / total * 100), 1) AS avg_percent
FROM attempts WHERE user_id BETWEEN 1001 AND 1035
GROUP BY quiz_title ORDER BY quiz_title;