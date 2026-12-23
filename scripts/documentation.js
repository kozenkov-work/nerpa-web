import { fileURLToPath } from "node:url";
import { compile } from "sass-embedded";
import { indexUrl, readDocumentation } from "./documentation/articles.js";
import { renderPage } from "./documentation/renderPage.js";

const stylesheet = fileURLToPath(new URL("../src/styles/documentation.scss", import.meta.url));

export default function documentation() {
  return {
    name: "nerpa-documentation",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = request.url.split("?")[0];
        if (pathname !== "/docs" && !pathname.startsWith("/docs/")) return next();

        const { sections, articles } = readDocumentation();
        const url = pathname === "/docs" || pathname === "/docs/" ? indexUrl : pathname;
        const article = articles.find((item) => item.url === url);
        if (!article) return next();

        response.setHeader("Content-Type", "text/html; charset=utf-8");
        response.end(renderPage(article, sections, compile(stylesheet).css));
      });
    },
    generateBundle() {
      const { sections, articles } = readDocumentation();

      const css = compile(stylesheet).css;
      for (const article of articles) {
        this.emitFile({
          type: "asset",
          fileName: decodeURIComponent(article.url.slice(1)),
          source: renderPage(article, sections, css),
        });
      }
    },
  };
}
