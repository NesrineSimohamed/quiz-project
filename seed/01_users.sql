-- pgcrypto gives us crypt() / gen_salt(): it produces BCrypt hashes
-- that Spring's BCryptPasswordEncoder accepts at login.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- OVERRIDING SYSTEM VALUE = "yes, I choose the id myself" (safe for identity columns).
-- ON CONFLICT DO NOTHING = running the script twice doesn't create duplicates.

-- 2 teachers (ids 901, 902): prof1@revisia.test, prof2@revisia.test
WITH h AS (SELECT crypt('123456', gen_salt('bf', 10)) AS pwd)
INSERT INTO users (id, email, password, role) OVERRIDING SYSTEM VALUE
SELECT 900 + g, format('prof%s@revisia.test', g), h.pwd, 'TEACHER'
FROM h, generate_series(1, 2) AS g
ON CONFLICT DO NOTHING;

-- 35 students (ids 1001..1035): etudiant01@revisia.test ... etudiant35@revisia.test
WITH h AS (SELECT crypt('123456', gen_salt('bf', 10)) AS pwd)
INSERT INTO users (id, email, password, role) OVERRIDING SYSTEM VALUE
SELECT 1000 + g, format('etudiant%s@revisia.test', lpad(g::text, 2, '0')), h.pwd, 'STUDENT'
FROM h, generate_series(1, 35) AS g
ON CONFLICT DO NOTHING;

SELECT role, count(*) AS users FROM users GROUP BY role ORDER BY role;