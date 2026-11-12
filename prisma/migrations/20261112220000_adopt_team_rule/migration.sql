-- The team's adopted Rule replaces the September draft at GET /api/rules.
-- Document bodies land when `prisma db seed` / `node prisma/seed.bundle.cjs` runs.
UPDATE "PublishedRule"
SET
  title = 'CommunityRule Creative Team',
  summary = 'We build and maintain CommunityRule for the communities that use it. It is free for every community that wants to write down how it decides.',
  visibility = 'public_and_featured'
WHERE title IN (
  'The CommunityRule Project',
  'CommunityRule Creative Team'
);
