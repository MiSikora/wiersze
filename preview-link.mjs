import { execFile } from "node:child_process";
import { stdin, stdout } from "node:process";
import { styleText } from "node:util";

export function previewLink(url) {
  if (!stdin.isTTY || !stdout.isTTY || process.env.TERM === "dumb") {
    console.log(url);
    return () => {};
  }

  const normal = styleText(["blue", "underline"], url);
  const active = styleText("underline", url);
  let hovered = false;
  function link() {
    const label = hovered ? active : normal;
    return `\x1b]8;;${url}\x07${label}\x1b]8;;\x07`;
  }
  let row, resizeTimer;
  function show() {
    row = undefined;
    hovered = false;
    console.log(link());
    // Ask for the cursor position after the newline, including any scrolling.
    stdout.write("\x1b[6n");
  }

  function open() {
    const command = process.platform === "darwin" ? "open" : "xdg-open";
    execFile(command, [url], (error) => {
      if (error) {
        console.error("Could not open the browser.");
        show();
      }
    });
  }

  let pending = "";
  stdin.setRawMode(true);
  stdin.on("data", (chunk) => {
    pending += chunk.toString();
    if (pending.includes("\x03")) process.exit(130);
    if (pending.includes("\x04")) process.exit(0);
    // Cursor replies and SGR mouse events may span multiple reads.
    const events = /\x1b\[(?:(\d+);\d+R|<(0|35);(\d+);(\d+)M)/g;
    for (const [, cursor, event, x, y] of pending.matchAll(events)) {
      if (cursor) {
        row = Number(cursor) - Math.ceil(url.length / stdout.columns);
      } else if (row > 0) {
        const offset = (Number(y) - row) * stdout.columns + Number(x) - 1;
        const inside = offset >= 0 && offset < url.length;
        if (inside !== hovered) {
          hovered = inside;
          // Repaint only the link and restore the cursor below it.
          stdout.write(`\x1b7\x1b[${row};1H${link()}\x1b8`);
        }
        if (event === "0" && inside) open();
      }
    }
    pending = pending.match(/\x1b(?:\[<?[\d;]*)?$/)?.[0] ?? "";
  });

  stdout.on("resize", () => {
    row = undefined;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(show, 150);
  });
  process.on("exit", () => {
    stdout.write("\x1b[?1003l\x1b[?1006l");
    stdin.setRawMode(false);
  });
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
    process.once(signal, () => process.exit());
  }
  stdout.write("\x1b[?1003h\x1b[?1006h");
  show();
  return show;
}
