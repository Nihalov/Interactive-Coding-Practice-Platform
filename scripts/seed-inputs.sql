-- Optional backfill for scripts/seed-15.sql after adding the input_metadata column.
-- Only apply to unconfigured problems whose first visible input matches the seed.
BEGIN;
SET LOCAL lock_timeout = '5s';
WITH definitions(slug, example, metadata) AS (VALUES
    ('find-maximum-element', '2 7 11 15', '[{"name":"nums","type":"ARRAY","line":1}]'),
    ('reverse-an-array', '2 7 11 15', '[{"name":"nums","type":"ARRAY","line":1}]'),
    ('two-sum', '2 7 11 15\n9', '[{"name":"nums","type":"ARRAY","line":1},{"name":"target","type":"INTEGER","line":2}]'),
    ('check-palindrome', 'racecar', '[{"name":"s","type":"STRING","line":1}]'),
    ('contains-duplicate', '2 7 11 15', '[{"name":"nums","type":"ARRAY","line":1}]'),
    ('binary-search', '2 7 11 15\n7', '[{"name":"nums","type":"ARRAY","line":1},{"name":"target","type":"INTEGER","line":2}]'),
    ('move-zeroes', '0 3 0 1 0', '[{"name":"nums","type":"ARRAY","line":1}]'),
    ('valid-parentheses', '([{}])', '[{"name":"s","type":"STRING","line":1}]'),
    ('maximum-subarray-sum', '4 -1 2 1 -5 4', '[{"name":"nums","type":"ARRAY","line":1}]'),
    ('longest-substring-without-repeating-characters', 'abcabcbb', '[{"name":"s","type":"STRING","line":1}]'),
    ('product-of-array-except-self', '1 2 3 4', '[{"name":"nums","type":"ARRAY","line":1}]'),
    ('container-with-most-water', '1 8 6 2 5 4 8 3 7', '[{"name":"heights","type":"ARRAY","line":1}]'),
    ('spiral-matrix', '3 3\n1 2 3\n4 5 6\n7 8 9', '[{"name":"rows","type":"INTEGER","line":1},{"name":"cols","type":"INTEGER","line":1},{"name":"grid","type":"MATRIX","line":2}]'),
    ('number-of-islands', '3 3\n1 1 0\n0 1 0\n0 0 1', '[{"name":"rows","type":"INTEGER","line":1},{"name":"cols","type":"INTEGER","line":1},{"name":"grid","type":"MATRIX","line":2}]'),
    ('trapping-rain-water', '1 8 6 2 5 4 8 3 7', '[{"name":"heights","type":"ARRAY","line":1}]')
)
UPDATE public.problems p
SET input_metadata = d.metadata, updated_at = CURRENT_TIMESTAMP
FROM definitions d
WHERE p.slug = d.slug AND p.input_metadata IS NULL
  AND replace((SELECT t.input FROM public.test_cases t
               WHERE t.problem_id = p.id AND t.is_sample
               ORDER BY t.order_index, t.id LIMIT 1), chr(13), '') = replace(d.example, chr(92) || 'n', chr(10))
RETURNING p.slug;
COMMIT;
