# Tomik

Polish poems at [mehow.io/wiersze](https://mehow.io/wiersze/).

## Preview

Use Node.js 24 or later.

```sh
npm ci
npm run preview
```

Open the [local preview](http://127.0.0.1:4173/wiersze/). Refresh after editing a poem.

## Poems

Create `poems/<slug>.md` using lowercase ASCII letters, digits and single hyphens. The slug becomes part of the URL. `wszystkie` is reserved for the index.

```markdown
---
title: "Last Tram"
date: 2026-03-08
---

The last tram leaves.
A paper cup rolls

all the way to my stop.
```

Add `draft: true` above the closing `---` to keep a poem off the site. Drafts pushed to GitHub are still public.

To publish, remove `draft: true` and push to `trunk`. The newest poem by date appears on the homepage.

## Licenses

- Code and technical documentation — [Apache License 2.0](LICENSE-CODE.md)
- Poems and the 404 haiku — [CC BY-NC-ND 4.0](LICENSE-CONTENT.md)
- Source Serif 4 — [SIL Open Font License 1.1](https://github.com/adobe-fonts/source-serif/blob/release/LICENSE.md)
