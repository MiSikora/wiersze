import { copyFileSync, watch } from "node:fs";
import { createServer } from "node:http";
import serve from "serve-handler";
import { previewLink } from "./preview-link.mjs";
import { build } from "./build.mjs";

export function preview(source, root, port = 0) {
  const site = root + "/wiersze";
  function rebuild() {
    build(source, site, { includeDrafts: true });
    // serve-handler looks for error pages at the server root.
    copyFileSync(site + "/404.html", root + "/404.html");
  }

  rebuild();
  const server = createServer((request, response) =>
    serve(request, response, {
      public: root,
      redirects: [{ source: "/", destination: "/wiersze/", type: 302 }],
      trailingSlash: true,
      directoryListing: false,
    }),
  );

  let timer;
  const watcher = watch(source, (_, filename) => {
    if (filename && !filename.endsWith(".md")) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        rebuild();
      } catch (error) {
        console.error(error.message);
        server.emit("previewError");
      }
    }, 100);
  });
  server.on("close", () => {
    clearTimeout(timer);
    watcher.close();
  });
  return server.listen(port, "127.0.0.1");
}

if (import.meta.main) {
  const server = preview("poems", ".preview", 4173);
  server.on("listening", () => {
    const url = `http://127.0.0.1:${server.address().port}/wiersze/`;
    server.on("previewError", previewLink(url));
  });
}
