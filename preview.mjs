import { copyFileSync } from "node:fs";
import { createServer } from "node:http";
import serve from "serve-handler";
import { build } from "./build.mjs";

export function preview(source, root, port = 0) {
  const site = root + "/wiersze";
  build(source, site, { includeDrafts: true });
  // serve-handler looks for error pages at the server root.
  copyFileSync(site + "/404.html", root + "/404.html");
  return createServer((request, response) =>
    serve(request, response, {
      public: root,
      trailingSlash: true,
      directoryListing: false,
    }),
  ).listen(port, "127.0.0.1");
}

if (import.meta.main) {
  const server = preview("poems", ".preview", 4173);
  server.on("listening", () => console.log("http://127.0.0.1:4173/wiersze/"));
}
