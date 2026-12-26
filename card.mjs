import { createCanvas, GlobalFonts } from "@napi-rs/canvas";

for (const style of ["normal", "italic"]) {
  for (const subset of ["latin", "latin-ext"]) {
    const file = `source-serif-4-${subset}-400-${style}.woff2`;
    const path = `${import.meta.dirname}/node_modules/@fontsource/source-serif-4/files/${file}`;
    if (!GlobalFonts.registerFromPath(path, style + subset))
      throw Error(`Cannot load ${file}`);
  }
}

export function columnWidth(lines) {
  const ctx = createCanvas(1, 1).getContext("2d");
  ctx.font = "100px normallatin, normallatin-ext";
  let widest = 0;
  for (const line of lines)
    widest = Math.max(widest, ctx.measureText(line).width);
  return Math.ceil(widest / 100 + 0.25);
}

export function previewCard(title, lines, date) {
  const canvas = createCanvas(1200, 630);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  function fit(text, size, minimum) {
    for (; size >= minimum; size--) {
      ctx.font = `${size}px normallatin, normallatin-ext`;
      if (text.every((line) => ctx.measureText(line).width <= 1040)) break;
    }
  }

  function draw(line, y) {
    if (ctx.measureText(line).width > 1040) {
      const chars = Array.from(line);
      while (ctx.measureText(chars.join("") + "…").width > 1040) chars.pop();
      line = chars.join("").trimEnd() + "…";
    }
    ctx.fillText(line, 80, y);
  }

  ctx.fillStyle = "#231f1c";
  fit([title], 78, 52);
  draw(title, 144);
  ctx.fillStyle = "#953b1e";
  ctx.fillRect(80, 194, 104, 4);
  ctx.fillStyle = "#231f1c";
  fit(lines, 44, 34);
  lines.forEach((line, i) => draw(line, 288 + i * 58));
  ctx.fillStyle = "#716861";
  ctx.font = "italic 30px italiclatin, italiclatin-ext";
  draw(date, 556);
  return canvas.toBuffer("image/png");
}
