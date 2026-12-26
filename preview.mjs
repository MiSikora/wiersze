import { copyFileSync, watch } from "node:fs";
import { createServer } from "node:http";
import serve from "serve-handler";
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
  server.on("listening", () => console.log("http://127.0.0.1:4173/wiersze/"));
}
