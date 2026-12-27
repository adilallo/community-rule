# Static assets (`public/`)

Convention for files served from `public/`. Path helpers live in
[`lib/assetUtils.ts`](../../lib/assetUtils.ts).

## Folder map

```
public/
  assets/
    icons/              # UI chrome (close) + FeatureGrid card glyphs
    logos/              # Brand + social lockups
      partners/         # Logo wall partner SVGs (kebab org slug)
    marketing/          # Hero, OG share images, feature panels, section numbers, avatars, banners, book cover
    case-study/         # CaseStudy card SVG artwork (canonical)
    shapes/             # Decorative ornaments (stats, quotes, unions, content shapes)
    vector/             # Use-case group marks
    template-mark/      # Governance template SVG marks
    share/              # Share modal channel glyphs
  content/
    blog/               # Article thumbnails, banners and share images
      zines/            # Zine covers and illustrations
  zines/                # Published PDF files
```

## Icon sources (two systems)

| Location | Used for | Resolution |
| --- | --- | --- |
| `public/assets/icons/` | Static chrome served by URL (`icon-close.svg`) and FeatureGrid card glyphs (`icon-git-branch.svg`, …) | `ASSETS.ICON_CLOSE`, `featureIconPath()` |
| `app/components/asset/icon/` | Bundled SVGs including [help](../../app/components/asset/icon/help.svg), imported by [Icon.tsx](../../app/components/asset/icon/Icon.tsx) | Module import |

Do not duplicate the same glyph in both places unless migrating between systems.

## Naming rules

- **Directories and filenames:** lowercase kebab-case only.
- **No** PascalCase folders (`Section/`, `Share/`) or Figma-export names
  at the assets root (`Feature_Support.png`, `Icon_Alert.svg`).
- **Prefer** `lib/assetUtils.ts` helpers (`partnerLogoPath`,
  `shareIconPath`, `featurePanelPath`, `ASSETS`, …) over hardcoded
  `/assets/...` strings in components.
- **Blog art** stays under `public/content/blog/` with
  `{slug}-vertical.svg`, `-horizontal.svg`, `-section.svg`, `-tag.svg`,
  `-og.png` (1200×630 share image), and `-ornament-right.png` /
  `-ornament-left.png` (body gutter shapes). An Anthology zine has its art in
  `zines/`, with its number in front, and only `-og.png` under its slug.
  The guide's card on Learn uses `guide-card-poster.webp`.
- **Favicon** reuses `assets/logos/community-rule.svg` (`ASSETS.LOGO` in
  `app/layout.tsx` metadata) plus generated root binaries for Safari/iOS:
  `public/favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`, and
  `apple-touch-icon.png`. Regenerate after logo changes with
  `npm run generate:favicons`. Do not place other static binaries under
  `app/` — keep `app/` for routes, layouts, and styles only
  (`globals.css`, `tailwind.css`).

## PNG files and `.gitignore`

[.gitignore](../../.gitignore) excludes PNGs by default, with exceptions
including article share images and ornaments. Use `git status` to check that
new assets are staged. Raster → SVG conversion is tracked in
[CR-25](https://linear.app/community-rule/issue/CR-25).

## PNG audit (handoff to CR-25)

| Path | Used by | Disposition |
| --- | --- | --- |
| `logos/partners/*.svg` (×6) | LogoWall | **Done** — SVG (kebab org slug, no `logo-` prefix) |
| `marketing/feature-*.svg` (×4) | Mini cards | Panel art (`support`, `exercises`, `guidance`, `tools`) |
| `icons/icon-{git-branch,arrow-left-right,door-open,message-square-share}.svg` | FeatureGrid | Card glyphs from Figma Section/Feature-Grid (18632:10668) |
| `marketing/section-number-*.svg` (×3) | SectionNumber | **Done** — SVG |
| `marketing/avatar-*.png` (×3) | Avatar / ASSETS | **Done** — PNG portraits (not SVG wrappers) |
| `marketing/hero-image.png` | HeroBanner | **Design review** — likely keep raster |
| `marketing/og-image.png` | Default `og:image` / `twitter:image` | **Done** — 1200×630 (`ASSETS.OG_IMAGE`) |
| `marketing/og-image-templates.png` | Templates `og:image` | **Done** — 1200×630 (`ASSETS.OG_IMAGE_TEMPLATES`) |
| `content/blog/*-og.png` | Article `og:image` | **Done** — 1200×630 from `{slug}-section.svg` or the zine cover (`contentBlogOgPath`) |
| `marketing/community-rules-cover.png` | About / Book | **Done** — Community Rules (2021) cover (`ASSETS.COMMUNITY_RULES_COVER`; gitignore exception) |
| `marketing/governance-booklet.pdf` | About / Book | **Done** — Community Rules (2021) PDF (`governanceBookletPath()`) |
| `marketing/press/*.webp` (×18) and `communityrule-images.zip` | Press | Six screenshots and three share images in two small sizes (`pressImagePath()`) and the full-size PNGs (`pressImagesZipPath()`) |
| `marketing/press/andy-dilallo.webp` | Press | Photo under Who we are |
| `logos/community-rule.svg` | Logo + favicon (`ASSETS.LOGO`) | **Done** — SVG |
| `share/*.svg` (×8) | Share modal | **Done** — SVG (`shareIconPath()`) |
| `logos/gitea.svg` | Footer / social | **Done** — SVG |

### Press pictures

All six screenshots and the three share images are exports of the frames in the
Figma section
[Press screenshots](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/?node-id=29117-595264),
not captures of the site: three times the size for a screenshot (3840×2400),
twice for a share image (2400×1260). When the words in one change, export it
again, replace it in the zip and in both `.webp` sizes, and check its `alt` in
`messages/en/pages/press.json`.

## Related docs

- [figma-component-registry.md](../figma-component-registry.md) — Figma Asset
  canvas ↔ `app/components/asset/` and `template-mark/` / `vector/`.
- [content-creation.md](./content-creation.md) — Blog SVG naming under
  `public/content/blog/`.
