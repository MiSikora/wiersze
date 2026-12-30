import { hash } from "node:crypto";
import {
  appendFileSync,
  copyFileSync,
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, extname, join } from "node:path";
import { parse } from "yaml";
import { previewCard, columnWidth } from "./card.mjs";
import MarkdownIt from "markdown-it";

const markdown = new MarkdownIt().disable("image");
const escapeHtml = markdown.utils.escapeHtml;
const fullDate = new Intl.DateTimeFormat("pl", {
  dateStyle: "long",
  timeZone: "UTC",
});

const shortDate = new Intl.DateTimeFormat("pl", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

function renderVerse(body) {
  const stanzas = [];
  let blankLines = 0;
  for (const line of body.split("\n")) {
    if (!line.trim()) {
      blankLines++;
      continue;
    }
    if (!stanzas.length || blankLines) {
      const extra = stanzas.length ? blankLines - 1 : 0;
      stanzas.push({ lines: [], extra });
      blankLines = 0;
    }
    stanzas.at(-1).lines.push(`<span>${markdown.renderInline(line)}</span>`);
  }

  return stanzas
    .map(({ lines, extra }) => {
      const gap = extra ? ` style="--extra: ${extra}"` : "";
      return `<p${gap}>${lines.join("<br>")}</p>`;
    })
    .join("\n");
}

function isCompositionDate(date) {
  if (typeof date !== "string" || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }
  return new Date(date).toJSON()?.slice(0, 10) === date;
}

function readPoem(file, includeDrafts) {
  const slug = basename(file, ".md");
  try {
    if (slug === "wszystkie") throw Error("Reserved slug for the poem index");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw Error("Invalid slug");
    const source = new TextDecoder("utf-8", { fatal: true })
      .decode(readFileSync(file))
      .replace(/\r\n?/g, "\n");
    const frontMatter = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source);
    if (!frontMatter) throw Error("Missing front matter");

    const { title, date, draft = false } = parse(frontMatter[1]) ?? {};
    if (typeof draft !== "boolean") throw Error("draft must be true or false");
    if (draft && !includeDrafts) return null;
    if (typeof title !== "string" || !title.trim())
      throw Error("Missing title");
    if (!isCompositionDate(date))
      throw Error("Invalid date, expected YYYY-MM-DD");

    const body = source.slice(frontMatter[0].length);
    const html = renderVerse(body);
    const lines = body
      .trimEnd()
      .split("\n")
      .map((line) =>
        markdown
          .parseInline(line, {})[0]
          .children.map((token) => token.content)
          .join("")
          .trimEnd(),
      );
    const excerpt = lines
      .join("\n")
      .trim()
      .split("\n\n", 1)[0]
      .split("\n")
      .slice(0, 4)
      .map((line) => line.trim());
    return {
      slug,
      draft,
      title: title.trim(),
      date,
      url: `/wiersze/${slug}/`,
      html,
      lines,
      excerpt,
    };
  } catch (error) {
    throw Error(`${file}: ${error.message}`, { cause: error });
  }
}

function previewTags(poem) {
  const url = `https://mehow.io${poem.url}`;
  const title = escapeHtml(poem.title);
  const description = escapeHtml(poem.excerpt.join(" "));
  return `<meta name="description" content="${description}">
<meta property="og:type" content="article">
<meta property="og:locale" content="pl_PL">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${url}preview.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${title} — ${description}">
<meta name="twitter:card" content="summary_large_image">`;
}

function page(assets, title, url, content, metadata = "") {
  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
${url ? `<link rel="canonical" href="https://mehow.io${url}">` : '<meta name="robots" content="noindex">'}
${metadata}
<link rel="icon" type="image/svg+xml" sizes="any" href="/wiersze/favicon.svg">
<link rel="stylesheet" href="/wiersze/${assets.style}">
</head>
<body>
${content}
</body>
</html>\n`;
}

function poemDate({ date, draft }, format) {
  const label = format.format(new Date(date));
  return `<time datetime="${date}">${draft ? "szkic · " : ""}${label}</time>`;
}

function reader(assets, poem, home = false) {
  if (!poem)
    return page(
      assets,
      "Wiersze",
      "/wiersze/",
      "<main><h1>Wiersze</h1>Nie ma jeszcze wierszy.</main>",
    );
  const title = escapeHtml(poem.title);
  return page(
    assets,
    poem.title,
    poem.url,
    `<main>
<h1>${home ? `<a href="${poem.url}">${title}</a>` : title}</h1>
${poem.html}
${poemDate(poem, fullDate)}
</main>
${navigation(assets, "Jeszcze jeden")}`,
    previewTags(poem),
  );
}

function navigation(assets, label) {
  return `<nav aria-label="Wiersze">
  <a href="/wiersze/wszystkie/">Spis treści</a>
  <button hidden>${label}</button>
</nav>
<script type="module" src="/wiersze/${assets.reader}"></script>`;
}

function missingPoem(assets) {
  return page(
    assets,
    "404",
    null,
    `<main>
<h1>404</h1>
${renderVerse("Nie ma tu wiersza.\nA przecież właśnie czytasz\njego trzeci wers.")}
</main>
${navigation(assets, "Jakiś inny")}`,
  );
}

function contents(assets, newestFirst) {
  const years = Map.groupBy(newestFirst, (poem) => poem.date.slice(0, 4));
  const sections = [];
  for (const [year, poems] of years) {
    const links = poems.map(
      (poem) =>
        `<a href="${poem.url}"><span>${escapeHtml(poem.title)}</span>${poemDate(poem, shortDate)}</a>`,
    );
    sections.push(`<section><h2>${year}</h2>${links.join("\n")}</section>`);
  }
  return page(
    assets,
    "Spis treści",
    "/wiersze/wszystkie/",
    `<main class="index">
<h1>Spis treści</h1>
${sections.join("\n")}
</main>
<nav aria-label="Wiersze">
  <a href="/wiersze/">Do tomiku</a>
</nav>
<script type="module" src="/wiersze/${assets.reader}"></script>`,
  );
}

function bundleFonts(output) {
  // Ship Latin and Polish glyphs with the stylesheet to avoid two layout shifts.
  const stylesheet = join(output, "style.css");
  let css = readFileSync(stylesheet, "utf8");
  const fonts = join(
    import.meta.dirname,
    "node_modules/@fontsource/source-serif-4",
  );
  for (const subset of ["latin", "latin-ext"]) {
    for (const style of ["normal", "italic"]) {
      const file = `source-serif-4-${subset}-400-${style}.woff2`;
      const source = join(fonts, "files", file);
      const name = `${subset}-${style}.woff2`;
      copyFileSync(source, join(output, name));
      css = css.replace(
        `/wiersze/${name}`,
        `data:font/woff2;base64,${readFileSync(source, "base64")}`,
      );
    }
  }
  writeFileSync(stylesheet, css);
  copyFileSync(join(fonts, "LICENSE"), join(output, "font-LICENSE.txt"));
}

function versionAssets(output) {
  // Retain original filenames for cached pages. Hash the final, browser-facing bytes.
  function asset(file, imports = []) {
    let text = readFileSync(join(output, file), "utf8");
    for (const [source, target] of imports) {
      text = text.replaceAll(`"./${source}"`, `"./${target}"`);
    }
    const ext = extname(file);
    const id = hash("sha256", text).slice(0, 16);
    const name = `${file.slice(0, -ext.length)}.${id}${ext}`;
    writeFileSync(join(output, name), text);
    return name;
  }

  const style = asset("style.css");
  const urls = asset("urls.js");
  const reader = asset("reader.js", [["urls.js", urls]]);
  return { style, reader };
}

export function build(
  source = "poems",
  output = "dist/wiersze",
  { includeDrafts = false } = {},
) {
  const poems = readdirSync(source)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => readPoem(join(source, name), includeDrafts))
    .filter(Boolean)
    .sort((a, b) => a.date.localeCompare(b.date));

  rmSync(output, { recursive: true, force: true });
  cpSync(join(import.meta.dirname, "public"), output, { recursive: true });
  bundleFonts(output);
  const width = columnWidth(poems.flatMap((poem) => poem.lines));
  appendFileSync(
    join(output, "style.css"),
    `:root { --verse-width: ${width}rem; }\n`,
  );
  const urls = poems.map((poem) => poem.url);
  writeFileSync(
    join(output, "urls.js"),
    `export default ${JSON.stringify(urls)}\n`,
  );
  const assets = versionAssets(output);
  for (const license of ["LICENSE-CODE.md", "LICENSE-CONTENT.md"]) {
    copyFileSync(join(import.meta.dirname, license), join(output, license));
  }

  function writePage(slug, html) {
    const directory = join(output, slug);
    mkdirSync(directory);
    writeFileSync(join(directory, "index.html"), html);
  }

  for (const poem of poems) {
    writePage(poem.slug, reader(assets, poem));
    const date = fullDate.format(new Date(poem.date));
    writeFileSync(
      join(output, poem.slug, "preview.png"),
      previewCard(poem.title, poem.excerpt, date),
    );
  }
  writeFileSync(join(output, "index.html"), reader(assets, poems.at(-1), true));
  writeFileSync(join(output, "404.html"), missingPoem(assets));
  writePage("wszystkie", contents(assets, poems.toReversed()));
}

if (import.meta.main) build();
