-- CodeArena local PostgreSQL seed. Use psql -X -v ON_ERROR_STOP=1.
-- Only new problems receive cases. Existing rows are never updated.
BEGIN;
SET LOCAL lock_timeout = '5s';
LOCK TABLE public.problems IN SHARE ROW EXCLUSIVE MODE;
CREATE TEMP TABLE seed_new (slug text PRIMARY KEY) ON COMMIT DROP;
CREATE TEMP TABLE seed_checks (ok integer NOT NULL CHECK (ok = 1)) ON COMMIT DROP;

-- Find Maximum Element
INSERT INTO seed_new SELECT 'find-maximum-element'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Find Maximum Element') OR lower(slug) = 'find-maximum-element');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Find Maximum Element', slug, 'EASY', 'Print the largest value in the input, including when every value is negative.

Input and constraints
First line: 1 to 100 space-separated integers in [-10000, 10000]. There is no length prefix.

Example
Input
2 7 11 15
Output
15

15 is larger than 2, 7 and 11.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'find-maximum-element';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '2 7 11 15', '15', TRUE),
    (2, '-3 -1 -7', '-1', TRUE),
    (3, '0', '0', TRUE),
    (4, '5 5 5', '5', FALSE),
    (5, '1 2 3 4 5', '5', FALSE),
    (6, '9 8 7 6', '9', FALSE),
    (7, '-2 0 4 -1 0', '4', FALSE),
    (8, '0 0', '0', FALSE),
    (9, '9 -4 9', '9', FALSE),
    (10, '0 3 0 1 0', '3', FALSE),
    (11, '-10000 10000', '10000', FALSE),
    (12, '-1 0 -1 2 2 3', '3', FALSE),
    (13, '4 -1 2 1 -5 4', '4', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'find-maximum-element' ORDER BY f.pos;

-- Reverse an Array
INSERT INTO seed_new SELECT 'reverse-an-array'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Reverse an Array') OR lower(slug) = 'reverse-an-array');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Reverse an Array', slug, 'EASY', 'Print the values from last to first, separated by single spaces.

Input and constraints
First line: 1 to 100 space-separated integers in [-10000, 10000]. There is no length prefix.

Example
Input
2 7 11 15
Output
15 11 7 2

The last value, 15, comes first and 2 comes last.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'reverse-an-array';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '2 7 11 15', '15 11 7 2', TRUE),
    (2, '-3 -1 -7', '-7 -1 -3', TRUE),
    (3, '0', '0', TRUE),
    (4, '5 5 5', '5 5 5', FALSE),
    (5, '1 2 3 4 5', '5 4 3 2 1', FALSE),
    (6, '9 8 7 6', '6 7 8 9', FALSE),
    (7, '-2 0 4 -1 0', '0 -1 4 0 -2', FALSE),
    (8, '0 0', '0 0', FALSE),
    (9, '9 -4 9', '9 -4 9', FALSE),
    (10, '0 3 0 1 0', '0 1 0 3 0', FALSE),
    (11, '-10000 10000', '10000 -10000', FALSE),
    (12, '-1 0 -1 2 2 3', '3 2 2 -1 0 -1', FALSE),
    (13, '4 -1 2 1 -5 4', '4 -5 1 2 -1 4', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'reverse-an-array' ORDER BY f.pos;

-- Two Sum
INSERT INTO seed_new SELECT 'two-sum'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Two Sum') OR lower(slug) = 'two-sum');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Two Sum', slug, 'EASY', 'Print two zero-based indices i j with i < j whose values sum to the target. Choose the smallest i, then the smallest j. Print -1 if no pair exists.

Input and constraints
First line: 1 to 100 space-separated integers in [-10000, 10000]. There is no length prefix. The second line contains the target in [-20000, 20000].

Example
Input
2 7 11 15
9
Output
0 1

Values 2 and 7 at indices 0 and 1 sum to 9.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'two-sum';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '2 7 11 15
9', '0 1', TRUE),
    (2, '3 2 4
6', '1 2', TRUE),
    (3, '3 3
6', '0 1', TRUE),
    (4, '1
2', '-1', FALSE),
    (5, '-5 4 6
1', '0 2', FALSE),
    (6, '0 0 0
0', '0 1', FALSE),
    (7, '2 3 4 5
7', '0 3', FALSE),
    (8, '1 5 5
6', '0 1', FALSE),
    (9, '2 4 8
4', '-1', FALSE),
    (10, '-4 -8 -2
-10', '1 2', FALSE),
    (11, '10000 -10000
0', '0 1', FALSE),
    (12, '0 -1 5
9', '-1', FALSE),
    (13, '1 4 2 3 6
5', '0 1', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'two-sum' ORDER BY f.pos;

-- Check Palindrome
INSERT INTO seed_new SELECT 'check-palindrome'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Check Palindrome') OR lower(slug) = 'check-palindrome');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Check Palindrome', slug, 'EASY', 'Print true if the word reads the same in both directions. Otherwise print false.

Input and constraints
One line of 1 to 100 lowercase English letters.

Example
Input
racecar
Output
true

Reversing racecar leaves the word unchanged.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'check-palindrome';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, 'racecar', 'true', TRUE),
    (2, 'hello', 'false', TRUE),
    (3, 'a', 'true', TRUE),
    (4, 'aa', 'true', FALSE),
    (5, 'ab', 'false', FALSE),
    (6, 'abba', 'true', FALSE),
    (7, 'abcabcbb', 'false', FALSE),
    (8, 'banana', 'false', FALSE),
    (9, 'pwwkew', 'false', FALSE),
    (10, 'dvdf', 'false', FALSE),
    (11, 'aaaab', 'false', FALSE),
    (12, 'abacaba', 'true', FALSE),
    (13, 'abcdefghijklmnopqrstuvwxyz', 'false', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'check-palindrome' ORDER BY f.pos;

-- Contains Duplicate
INSERT INTO seed_new SELECT 'contains-duplicate'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Contains Duplicate') OR lower(slug) = 'contains-duplicate');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Contains Duplicate', slug, 'EASY', 'Print true if any two positions hold equal values. Otherwise print false.

Input and constraints
First line: 1 to 100 space-separated integers in [-10000, 10000]. There is no length prefix.

Example
Input
2 7 11 15
Output
false

All four values are distinct.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'contains-duplicate';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '2 7 11 15', 'false', TRUE),
    (2, '5 5 5', 'true', TRUE),
    (3, '0', 'false', TRUE),
    (4, '-3 -1 -7', 'false', FALSE),
    (5, '1 2 3 4 5', 'false', FALSE),
    (6, '9 8 7 6', 'false', FALSE),
    (7, '-2 0 4 -1 0', 'true', FALSE),
    (8, '0 0', 'true', FALSE),
    (9, '9 -4 9', 'true', FALSE),
    (10, '0 3 0 1 0', 'true', FALSE),
    (11, '-10000 10000', 'false', FALSE),
    (12, '-1 0 -1 2 2 3', 'true', FALSE),
    (13, '4 -1 2 1 -5 4', 'true', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'contains-duplicate' ORDER BY f.pos;

-- Binary Search
INSERT INTO seed_new SELECT 'binary-search'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Binary Search') OR lower(slug) = 'binary-search');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Binary Search', slug, 'EASY', 'Use binary search to find the first occurrence of the target in a nondecreasing array. Print its zero-based index or -1 if absent.

Input and constraints
First line: 1 to 100 space-separated integers in [-10000, 10000]. There is no length prefix. Values are sorted. The next line holds the target in [-20000, 20000].

Example
Input
2 7 11 15
7
Output
1

Sorted values are 2, 7, 11 and 15. The value 7 first occurs at index 1.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'binary-search';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '2 7 11 15
7', '1', TRUE),
    (2, '-7 -3 -1
-7', '0', TRUE),
    (3, '0
1', '-1', TRUE),
    (4, '5 5 5
5', '0', FALSE),
    (5, '1 2 3 4 5
5', '4', FALSE),
    (6, '6 7 8 9
8', '2', FALSE),
    (7, '-2 -1 0 0 4
0', '2', FALSE),
    (8, '0 0
0', '0', FALSE),
    (9, '-4 9 9
8', '-1', FALSE),
    (10, '0 0 0 1 3
3', '4', FALSE),
    (11, '-10000 10000
10000', '1', FALSE),
    (12, '-1 -1 0 2 2 3
-1', '0', FALSE),
    (13, '-5 -1 1 2 4 4
6', '-1', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'binary-search' ORDER BY f.pos;

-- Move Zeroes
INSERT INTO seed_new SELECT 'move-zeroes'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Move Zeroes') OR lower(slug) = 'move-zeroes');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Move Zeroes', slug, 'EASY', 'Move every zero to the end while preserving the order of all nonzero values. Print the result separated by single spaces.

Input and constraints
First line: 1 to 100 space-separated integers in [-10000, 10000]. There is no length prefix.

Example
Input
0 3 0 1 0
Output
3 1 0 0 0

The nonzero values 3 and 1 stay in order before the three zeroes.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'move-zeroes';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '0 3 0 1 0', '3 1 0 0 0', TRUE),
    (2, '2 7 11 15', '2 7 11 15', TRUE),
    (3, '-3 -1 -7', '-3 -1 -7', TRUE),
    (4, '0', '0', FALSE),
    (5, '5 5 5', '5 5 5', FALSE),
    (6, '1 2 3 4 5', '1 2 3 4 5', FALSE),
    (7, '9 8 7 6', '9 8 7 6', FALSE),
    (8, '-2 0 4 -1 0', '-2 4 -1 0 0', FALSE),
    (9, '0 0', '0 0', FALSE),
    (10, '9 -4 9', '9 -4 9', FALSE),
    (11, '-10000 10000', '-10000 10000', FALSE),
    (12, '-1 0 -1 2 2 3', '-1 -1 2 2 3 0', FALSE),
    (13, '4 -1 2 1 -5 4', '4 -1 2 1 -5 4', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'move-zeroes' ORDER BY f.pos;

-- Valid Parentheses
INSERT INTO seed_new SELECT 'valid-parentheses'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Valid Parentheses') OR lower(slug) = 'valid-parentheses');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Valid Parentheses', slug, 'EASY', 'Print true if all brackets close in reverse opening order with matching types. Otherwise print false.

Input and constraints
One line of 1 to 100 characters from ()[]{}.

Example
Input
([{}])
Output
true

The braces close first, then the square brackets, then the parentheses.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'valid-parentheses';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '([{}])', 'true', TRUE),
    (2, '([)]', 'false', TRUE),
    (3, '()[]{}', 'true', TRUE),
    (4, '(', 'false', FALSE),
    (5, ')', 'false', FALSE),
    (6, '[]', 'true', FALSE),
    (7, '{]', 'false', FALSE),
    (8, '((()))', 'true', FALSE),
    (9, '(())(', 'false', FALSE),
    (10, '][', 'false', FALSE),
    (11, '{[]}', 'true', FALSE),
    (12, '(()())', 'true', FALSE),
    (13, '[{}])', 'false', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'valid-parentheses' ORDER BY f.pos;

-- Maximum Subarray Sum
INSERT INTO seed_new SELECT 'maximum-subarray-sum'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Maximum Subarray Sum') OR lower(slug) = 'maximum-subarray-sum');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Maximum Subarray Sum', slug, 'MEDIUM', 'Print the greatest sum of a nonempty contiguous part of the array.

Input and constraints
First line: 1 to 100 space-separated integers in [-10000, 10000]. There is no length prefix.

Example
Input
4 -1 2 1 -5 4
Output
6

The first four values 4, -1, 2 and 1 sum to 6. Extending farther reduces that sum.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'maximum-subarray-sum';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '4 -1 2 1 -5 4', '6', TRUE),
    (2, '2 7 11 15', '35', TRUE),
    (3, '-3 -1 -7', '-1', TRUE),
    (4, '0', '0', FALSE),
    (5, '5 5 5', '15', FALSE),
    (6, '1 2 3 4 5', '15', FALSE),
    (7, '9 8 7 6', '30', FALSE),
    (8, '-2 0 4 -1 0', '4', FALSE),
    (9, '0 0', '0', FALSE),
    (10, '9 -4 9', '14', FALSE),
    (11, '0 3 0 1 0', '4', FALSE),
    (12, '-10000 10000', '10000', FALSE),
    (13, '-1 0 -1 2 2 3', '7', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'maximum-subarray-sum' ORDER BY f.pos;

-- Longest Substring Without Repeating Characters
INSERT INTO seed_new SELECT 'longest-substring-without-repeating-characters'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Longest Substring Without Repeating Characters') OR lower(slug) = 'longest-substring-without-repeating-characters');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Longest Substring Without Repeating Characters', slug, 'MEDIUM', 'Print the maximum length of a contiguous substring with no repeated letter.

Input and constraints
One line of 1 to 100 lowercase English letters.

Example
Input
abcabcbb
Output
3

abc has three distinct letters. Every longer substring contains a repeated letter.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'longest-substring-without-repeating-characters';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, 'abcabcbb', '3', TRUE),
    (2, 'racecar', '4', TRUE),
    (3, 'hello', '3', TRUE),
    (4, 'a', '1', FALSE),
    (5, 'aa', '1', FALSE),
    (6, 'ab', '2', FALSE),
    (7, 'abba', '2', FALSE),
    (8, 'banana', '3', FALSE),
    (9, 'pwwkew', '3', FALSE),
    (10, 'dvdf', '3', FALSE),
    (11, 'aaaab', '2', FALSE),
    (12, 'abacaba', '3', FALSE),
    (13, 'abcdefghijklmnopqrstuvwxyz', '26', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'longest-substring-without-repeating-characters' ORDER BY f.pos;

-- Product of Array Except Self
INSERT INTO seed_new SELECT 'product-of-array-except-self'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Product of Array Except Self') OR lower(slug) = 'product-of-array-except-self');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Product of Array Except Self', slug, 'MEDIUM', 'For each index, multiply all entries except the one at that index. Print the products in order separated by spaces. Use 64-bit integers.

Input and constraints
One line of 2 to 10 space-separated integers from -10 through 10.

Example
Input
1 2 3 4
Output
24 12 8 6

The first product is 2 times 3 times 4. The last is 1 times 2 times 3.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'product-of-array-except-self';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '1 2 3 4', '24 12 8 6', TRUE),
    (2, '-1 0 2', '0 -2 0', TRUE),
    (3, '0 0', '0 0', TRUE),
    (4, '5 5 5', '25 25 25', FALSE),
    (5, '1 2 3 4 5', '120 60 40 30 24', FALSE),
    (6, '9 8 7 6', '336 378 432 504', FALSE),
    (7, '-2 0 4 -1 0', '0 0 0 0 0', FALSE),
    (8, '9 -4 9', '-36 81 -36', FALSE),
    (9, '0 3 0 1 0', '0 0 0 0 0', FALSE),
    (10, '-1 0 -1 2 2 3', '0 12 0 0 0 0', FALSE),
    (11, '4 -1 2 1 -5 4', '40 -160 80 160 -32 40', FALSE),
    (12, '10 10 10 10 10 10 10 10 10 10', '1000000000 1000000000 1000000000 1000000000 1000000000 1000000000 1000000000 1000000000 1000000000 1000000000', FALSE),
    (13, '-10 5', '5 -10', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'product-of-array-except-self' ORDER BY f.pos;

-- Container With Most Water
INSERT INTO seed_new SELECT 'container-with-most-water'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Container With Most Water') OR lower(slug) = 'container-with-most-water');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Container With Most Water', slug, 'MEDIUM', 'Choose two vertical lines at indices i < j. Their capacity is (j - i) times the smaller height. Print the maximum capacity.

Input and constraints
One line of 2 to 100 space-separated heights from 0 through 10000.

Example
Input
1 8 6 2 5 4 8 3 7
Output
49

At indices 1 and 8 the width is 7 and the smaller height is 7, giving 49.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'container-with-most-water';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '1 8 6 2 5 4 8 3 7', '49', TRUE),
    (2, '0 1 0 2 1 0 1 3 2 1 2 1', '14', TRUE),
    (3, '0 0', '0', TRUE),
    (4, '1 1', '1', FALSE),
    (5, '5 0 5', '10', FALSE),
    (6, '1 2 3 4', '4', FALSE),
    (7, '4 3 2 1', '4', FALSE),
    (8, '3 3 3', '6', FALSE),
    (9, '4 2 0 3 2 5', '20', FALSE),
    (10, '0 5 0', '0', FALSE),
    (11, '9 1 2 3 9', '36', FALSE),
    (12, '10000 0 0 10000', '30000', FALSE),
    (13, '3 0 2 0 4', '12', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'container-with-most-water' ORDER BY f.pos;

-- Spiral Matrix
INSERT INTO seed_new SELECT 'spiral-matrix'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Spiral Matrix') OR lower(slug) = 'spiral-matrix');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Spiral Matrix', slug, 'MEDIUM', 'Start at the top left and move right. Visit the outer border clockwise, then repeat on each inner border. Print all entries once, separated by spaces.

Input and constraints
First line: rows and columns, each from 1 to 10. Then one line per row with space-separated integers, one per column. Values range from -100 to 100.

Example
Input
3 3
1 2 3
4 5 6
7 8 9
Output
1 2 3 6 9 8 7 4 5

After visiting 1 2 3 6 9 8 7 4 around the border, only 5 remains.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'spiral-matrix';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '3 3
1 2 3
4 5 6
7 8 9', '1 2 3 6 9 8 7 4 5', TRUE),
    (2, '1 4
-3 -2 -1 0', '-3 -2 -1 0', TRUE),
    (3, '3 1
-3
-2
-1', '-3 -2 -1', TRUE),
    (4, '1 1
1', '1', FALSE),
    (5, '2 2
1 2
3 4', '1 2 4 3', FALSE),
    (6, '2 3
-3 -2 -1
0 1 2', '-3 -2 -1 2 1 0', FALSE),
    (7, '3 2
-3 -2
-1 0
1 2', '-3 -2 0 2 1 -1', FALSE),
    (8, '4 4
1 2 3 4
5 6 7 8
9 10 11 12
13 14 15 16', '1 2 3 4 8 12 16 15 14 13 9 5 6 7 11 10', FALSE),
    (9, '3 5
-3 -2 -1 0 1
2 3 4 5 6
7 8 9 10 11', '-3 -2 -1 0 1 6 11 10 9 8 7 2 3 4 5', FALSE),
    (10, '5 3
-3 -2 -1
0 1 2
3 4 5
6 7 8
9 10 11', '-3 -2 -1 2 5 8 11 10 9 6 3 0 1 4 7', FALSE),
    (11, '2 5
-3 -2 -1 0 1
2 3 4 5 6', '-3 -2 -1 0 1 6 5 4 3 2', FALSE),
    (12, '6 2
-3 -2
-1 0
1 2
3 4
5 6
7 8', '-3 -2 0 2 4 6 8 7 5 3 1 -1', FALSE),
    (13, '4 3
-3 -2 -1
0 1 2
3 4 5
6 7 8', '-3 -2 -1 2 5 8 7 6 3 0 1 4', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'spiral-matrix' ORDER BY f.pos;

-- Number of Islands
INSERT INTO seed_new SELECT 'number-of-islands'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Number of Islands') OR lower(slug) = 'number-of-islands');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Number of Islands', slug, 'MEDIUM', 'Land cells (1) sharing a side form an island. Water (0) separates islands. Print the island count. Diagonal contact does not join islands.

Input and constraints
First line: rows and columns, each from 1 to 10. Then one line per row with space-separated integers, one per column. Each value is 0 or 1.

Example
Input
3 3
1 1 0
0 1 0
0 0 1
Output
2

The three upper land cells connect by sides. The lower right cell is a separate island.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'number-of-islands';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '3 3
1 1 0
0 1 0
0 0 1', '2', TRUE),
    (2, '1 1
0', '0', TRUE),
    (3, '1 1
1', '1', TRUE),
    (4, '1 5
1 0 1 0 1', '3', FALSE),
    (5, '3 1
1
0
1', '2', FALSE),
    (6, '2 2
1 1
1 1', '1', FALSE),
    (7, '2 2
1 0
0 1', '2', FALSE),
    (8, '2 3
0 0 0
0 0 0', '0', FALSE),
    (9, '3 3
1 1 1
1 0 1
1 1 1', '1', FALSE),
    (10, '3 3
1 0 1
0 1 0
1 0 1', '5', FALSE),
    (11, '2 4
1 0 0 1
1 1 0 1', '2', FALSE),
    (12, '3 3
1 0 0
1 1 1
0 0 1', '1', FALSE),
    (13, '3 4
0 1 0 1
1 0 1 0
0 1 0 1', '6', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'number-of-islands' ORDER BY f.pos;

-- Trapping Rain Water
INSERT INTO seed_new SELECT 'trapping-rain-water'
WHERE NOT EXISTS (SELECT 1 FROM public.problems
    WHERE lower(trim(title)) = lower('Trapping Rain Water') OR lower(slug) = 'trapping-rain-water');
INSERT INTO public.problems (title, slug, difficulty, description, created_at, updated_at)
SELECT 'Trapping Rain Water', slug, 'HARD', 'Each height describes a solid bar of width one. Water drains past either end. Print the total units of water retained between bars after rain.

Input and constraints
One line of 2 to 100 space-separated heights from 0 through 10000.

Example
Input
1 8 6 2 5 4 8 3 7
Output
19

At indices 2, 3, 4, 5 and 7 the trapped depths are 2, 6, 3, 4 and 4. Their sum is 19.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_new WHERE slug = 'trapping-rain-water';
WITH fixtures (pos, stdin_text, answer, visible) AS (VALUES
    (1, '1 8 6 2 5 4 8 3 7', '19', TRUE),
    (2, '0 1 0 2 1 0 1 3 2 1 2 1', '6', TRUE),
    (3, '0 0', '0', TRUE),
    (4, '1 1', '0', FALSE),
    (5, '5 0 5', '5', FALSE),
    (6, '1 2 3 4', '0', FALSE),
    (7, '4 3 2 1', '0', FALSE),
    (8, '3 3 3', '0', FALSE),
    (9, '4 2 0 3 2 5', '9', FALSE),
    (10, '0 5 0', '0', FALSE),
    (11, '9 1 2 3 9', '21', FALSE),
    (12, '10000 0 0 10000', '20000', FALSE),
    (13, '3 0 2 0 4', '7', FALSE))
INSERT INTO public.test_cases (problem_id, input, expected_output, is_sample, order_index, created_at)
SELECT p.id, f.stdin_text, f.answer, f.visible, f.pos, CURRENT_TIMESTAMP
FROM public.problems p JOIN seed_new s ON s.slug = p.slug CROSS JOIN fixtures f
WHERE s.slug = 'trapping-rain-water' ORDER BY f.pos;

-- Abort the entire transaction if any imported problem has an incomplete test suite.
INSERT INTO seed_checks
SELECT CASE WHEN count(t.id) = 13 AND count(DISTINCT t.input) = 13
    AND sum(CASE WHEN t.is_sample THEN 1 ELSE 0 END) = 3 THEN 1 ELSE 0 END
FROM seed_new s LEFT JOIN public.problems p ON p.slug = s.slug
LEFT JOIN public.test_cases t ON t.problem_id = p.id GROUP BY s.slug;
SELECT count(*) AS problems_added, 15 - count(*) AS skipped,
       3 * count(*) AS samples_added, 10 * count(*) AS hidden_added FROM seed_new;
COMMIT;
