# Arman Mishra | Enkidu

A static Astro portfolio for security research, project case studies, and technical writeups. The production site is [armanmishra.in](https://www.armanmishra.in).

## Development

Use Node.js 24 LTS and Python 3.10 or newer. The reader is generated from the bundled ZIP. Only run the preparation script on a generated reader directory, as it replaces that directory.

```sh
npm ci
python3 scripts/prepare-manual.py
npm run dev
npm run check
npm run build
python3 scripts/check-site.py
```

Shared page metadata, navigation, and footer live in `src/components/`. Design tokens and responsive layouts live in `src/styles/global.css`. Project and profile details live in `src/data/`. Static PDFs and favicon files live in `public/`. Astro builds responsive WebP variants from the artwork under `src/assets/`.

Pages use native navigation. Reduced-motion preferences disable animations and the book intro. The build generates a content security policy for Astro pages.

## Publishing writeups

The [writeup repository](https://github.com/enkidudev/security-writeups) supplies production content. GitHub Actions syncs its files into `src/content/writeups/` before building. To preview locally, copy an article and its relative assets into that folder. Keep public articles and private assessment records separate.

Markdown and MDX articles share this frontmatter:

```yaml
---
title: "A technical writeup"
description: "The question investigated and the main result."
date: 2026-11-08
category: "Methodology"
difficulty: "Foundational"
tags:
  - Enumeration
published: false
slug: "a-technical-writeup"
---
```

Set `published: true` when the article is ready for public release. Use a unique lowercase, hyphenated slug and leave it stable after publishing. Without an explicit slug, the file path supplies it. Articles are ordered newest first, while `WR-001` IDs count from the oldest date. Backdating may change later IDs.

Use level-two and level-three headings for the table of contents. Standard Markdown supports tables, images, links, and references. MDX can also import Astro components such as `WriteupCallout.astro` using a relative path, or include a locally stored diagram with descriptive alternative text.

Expressive Code adds syntax highlighting and code copying. Use a `bash` fence for shell snippets and `ansi` for terminal output. Optional fence metadata includes `title="Example"`, `showLineNumbers`, `{2-4}` for highlights, `ins={2}` and `del={3}` for changes, and `collapse={8-18}` for long sections.

## Publishing blog posts

Put blog posts in `blog/` in [security-writeups](https://github.com/enkidudev/security-writeups). The existing rebuild workflow syncs that folder and publishes eligible posts under `/blog/`. For a local preview, put them in `src/content/writeups/blog/`.

Each Markdown file needs `title`, `description`, `date` (YYYY-MM-DD), `category` (`Exam Reviews` or `Security`), and a unique lowercase, hyphenated `slug`. Set `published: true` when a post is ready to appear on the site. Drafts stay off the site. Use a private local draft if its contents should also stay off the public source repository.

## Deployment

GitHub Pages uses the existing Actions workflow. Pushes to `main` and `writeups_updated` repository dispatch events rebuild the site. The source workflow can use a repository secret named `PORTFOLIO_DISPATCH_TOKEN` to send that event. If the writeup repository becomes private, configure a read-only `WRITEUPS_REPO_READ_TOKEN` in the portfolio repository.

Set the canonical origin in `astro.config.mjs`. Page metadata, sitemap, and robots.txt use this setting.

## Hosting and traffic measurement

GitHub Pages serves the static site. The build sets a per-page CSP and referrer policy in HTML. The optional Netlify profile in netlify.toml adds response headers at the host, including same-origin framing for the embedded manual. It has no effect on GitHub Pages. The profile expects the public writeups repository. Keep the existing BigRock records until the alternate host, domain verification and TLS have been reviewed.

Analytics is off by default. To use an existing GoatCounter account, configure the repository variable PUBLIC_GOATCOUNTER_CODE with the site code alone and rebuild. Clear the variable and rebuild to turn it off. This is a public identifier. Never use an API token here.

The production site sends a credential-free count request for the section only, with no query, fragment, article ID or referrer. Counts exclude the standalone reader, 404 pages, embedded views, Do Not Track and Global Privacy Control requests. The counter service receives normal network metadata, including the request IP. Use the resulting numbers as approximate section views.
