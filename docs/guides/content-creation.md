# Content Creation Guide

A simple guide for creating blog content for Community Rule.

## Preview and submit an article

1. Follow the [contributor guide](../../CONTRIBUTING.md) for setup and branch workflow.
2. Copy the [article template](../../content/blog/_template.md) to
   `content/blog/your-article-slug.md`. Use a lowercase, hyphenated slug.
3. Fill in the frontmatter and write the article. Follow the
   [asset guide](static-assets.md) for file names and locations.
4. Run `npm run dev` and open `http://localhost:3000/blog/your-article-slug`.
   Check the title, artwork and related articles before submitting for review.

## Required Frontmatter

```yaml
---
title: "Your Article Title Here"
description: "A brief, compelling description of what this article covers"
author: "Author Name"
date: "2025-01-15"
related: ["slug-of-related-article-1", "slug-of-related-article-2"]
thumbnail:
  vertical: "your-article-slug-vertical.svg"
  horizontal: "your-article-slug-horizontal.svg"
banner:
  horizontal: "your-article-slug-section.svg" # md+ breakpoint banner (Figma Section, 1920×672)
background:
  color: "#F4F3F1" # Page background color (hex)
---
```

### Field Guidelines

- **title**: Clear, descriptive title (50-60 characters for SEO)
- **description**: Compelling summary (150-160 characters for SEO)
- **author**: Author name or organization
- **date**: Publication date in YYYY-MM-DD format
- **related**: Array of article slugs (use filename without .md)
- **thumbnail**: Custom images for article thumbnails (optional)
- **banner.horizontal**: Section banner for md+ breakpoints (optional; defaults to `{slug}-section.svg`)
- **background.color**: Fallback page color when there is no `{slug}-section.svg`. If that banner exists, the page uses its 1920×672 rect fill so the body cannot drift from the hero.

### Related Articles

The slug is different from the title - it's lowercase with hyphens instead of spaces:

- Title: "Resolving Active Conflicts" → Slug: `resolving-active-conflicts`
- Title: "Operational Security for Mutual Aid" → Slug: `operational-security-mutual-aid`
- Title: "Making Decisions Without Hierarchy" → Slug: `making-decisions-without-hierarchy`

## Content Formatting

- Write in paragraph form, separated by blank lines
- Use **bold** for emphasis on important points
- Use _italics_ for subtle emphasis
- Use ## headings to break up sections within your content
- Keep paragraphs focused and readable
- Write in a conversational, accessible tone

## Thumbnail Images

Each article uses SVGs in `public/content/blog/`. For a new article, duplicate an existing set and rename the files to match your slug:

1. **Pick a template set** from `public/content/blog/` (e.g. `sample-article-*.svg`)
2. **Copy and rename** for your slug:
   - `{slug}-vertical.svg` — 260px × 390px
   - `{slug}-horizontal.svg` — 320px × 225.5px (minimum width)
   - `{slug}-section.svg` — optional md+ banner (1920×672)
   - `{slug}-ornament-right.png` / `{slug}-ornament-left.png` — body gutter shapes
   - `{slug}-tag.svg` — tag mark for content cards
3. **Customize** the copied SVGs for your article
4. **Add to frontmatter**:
   ```yaml
   thumbnail:
     vertical: "your-article-slug-vertical.svg"
     horizontal: "your-article-slug-horizontal.svg"
   banner:
     horizontal: "your-article-slug-section.svg"
   ```

If you omit custom SVGs, the site shows the `sample-article-*` set until you add your own.

## Background Color

The article page background is the fill of the 1920×672 rect in
`public/content/blog/{slug}-section.svg` (the md+ ContentBanner). That keeps
the body the same color as the hero without a second hex to maintain.

`background.color` in frontmatter is only used when that section SVG is
missing:

```yaml
background:
  color: "#F4F3F1" # Fallback when there is no {slug}-section.svg
```

## Anthology Zines

A CommunityRule Anthology zine has a page of its own instead of a Markdown body.
[lib/zines.ts](../../lib/zines.ts) lists all ten. Anyone can read this
repository, so nothing of a zine goes in before its words are final.

Structure Before Crisis works the same way but is not part of the Anthology. Its
name stands where the others have a number and the lists at the end of the ten
leave it out.

To add one:

1. Put the PDF in `public/zines/`, if there is one with the final words. When a
   PDF is replaced, keep its file name: printed and shared links point to it.
2. Add the page as `app/(marketing)/blog/{slug}/page.tsx`, inside `ZinePage`. It
   loads the zine's typefaces itself, so no other page downloads them.
3. Put the zine's pictures and its cover (`{number}-card.svg`, 368×460) in
   `public/content/blog/zines/`.
4. Add `content/blog/{slug}.md` with frontmatter only: the zine's title,
   description and colors, and three other zines under `related`. Leave out
   `thumbnail` and add the card:

   ```yaml
   card:
     cover: "zines/001-card.svg"
     coverAlt: "What the cover shows"
     color: "#FFE800" # the cover's own background; it also lies behind the words
     lightWords: true # only on a dark cover
     minutes: 12 # reading time
   ```

5. Run `npm run generate:og-images` for the share picture. Check that
   the generated `public/content/blog/{slug}-og.png` is staged.
6. Add the zine, the file name of its PDF and the number of pages to
   `lib/zines.ts`. Add it to `ZINES_TO_PRINT` there once the PDF is in place:
   only then does the page show the print links. The ten of the Anthology wait
   for new PDFs.
7. Add its slug, title and line to `articleOrder`, `articleTitles` and
   `articleSummaries` in `messages/en/pages/learn.json`. Learn and the site map
   read them.

[The zine test](../../tests/unit/zines.test.ts) fails when these do not agree.

## File Naming

Use descriptive, URL-friendly filenames:

- ✅ `getting-started-with-organizing.md`
- ✅ `digital-security-best-practices.md`
- ❌ `My Article Title.md`
- ❌ `article1.md`

## Getting Help

- Check the template file for examples
- Ask questions in community channels
- Contact the content team for support

---
