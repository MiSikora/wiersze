# Tomik

A static collection of Polish poems at [mehow.io/poetry](https://mehow.io/poetry/).

## Poems

Each UTF-8 manuscript in `poems/<slug>.md` gets a permanent URL at `/poetry/<slug>/`. Use lowercase ASCII letters, digits and single hyphens between words. `wszystkie` is reserved for the table of contents.

```markdown
---
title: "Tytuł"
date: 2026-03-08
---

Pierwszy wers
Drugi wers

Następna strofa
```

The homepage shows the most recently written poem. Ties go to the last slug in alphabetical order.

The renderer preserves line breaks, indentation and blank lines between stanzas. It supports inline Markdown and escapes raw HTML. Prettier skips `poems/`.

## Development

```sh
npm ci
npm run preview
```

The [local preview](http://127.0.0.1:4173/poetry/) rebuilds on startup.

## Licenses

- Code and technical documentation — [Apache License 2.0](LICENSE-CODE.md)
- Poems and the 404 haiku — [CC BY-NC-ND 4.0](LICENSE-CONTENT.md)
- Source Serif 4 — [SIL Open Font License 1.1](https://github.com/adobe-fonts/source-serif/blob/release/LICENSE.md)
