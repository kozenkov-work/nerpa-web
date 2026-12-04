import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import MarkdownIt from "markdown-it";
import { compile } from "sass-embedded";
import { homePaths } from "../src/shared/components/ui/Icon/homePaths.js";

const docsDirectory = fileURLToPath(new URL("../docs/", import.meta.url));
const stylesheet = fileURLToPath(new URL("../src/styles/documentation.scss", import.meta.url));
const markdown = new MarkdownIt();
const escape = markdown.utils.escapeHtml;
const sectionTitles = { projects: "Проекты", python: "Python" };
const sourceOrigin = "https://docs.invalid";
const homeIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  ${homePaths.map((path) => `<path d="${path}"/>`).join("")}
</svg>`;

const renderLink = markdown.renderer.rules.link_open ?? ((tokens, index, options, env, renderer) =>
  renderer.renderToken(tokens, index, options));
markdown.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
  const token = tokens[index];
  const href = token.attrGet("href");
  if (href && !/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(href)) {
    const target = new URL(href, new URL(env.sourceUrl, sourceOrigin));
    const page = env.pageUrls.get(target.pathname);
    if (target.origin === sourceOrigin && page) {
      token.attrSet("href", page + target.search + target.hash);
    }
  }
  return renderLink(tokens, index, options, env, renderer);
};

function addHeadingIds(tokens) {
  const usedIds = new Set();
  tokens.forEach((token, index) => {
    if (token.type !== "heading_open") return;
    const title = tokens[index + 1].children.map(({ content }) => content).join("");
    const slug = title.toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "").trim().replace(/\s+/g, "-");
    if (!slug) return;
    let id = slug;
    for (let suffix = 1; usedIds.has(id); suffix++) id = `${slug}-${suffix}`;
    usedIds.add(id);
    token.attrSet("id", id);
  });
}

function navigationOrder(entry) {
  if (entry.isDirectory()) return 2;
  return entry.name === "README.md" ? 0 : 1;
}

function readSection(parts = []) {
  const directory = path.join(docsDirectory, ...parts);
  const entries = readdirSync(directory, { withFileTypes: true })
    .sort((first, second) =>
      navigationOrder(first) - navigationOrder(second) || first.name.localeCompare(second.name));

  return entries.flatMap((entry) => {
    if (entry.isDirectory()) {
      const children = readSection([...parts, entry.name]);
      const title = Object.hasOwn(sectionTitles, entry.name) ? sectionTitles[entry.name] : entry.name;
      return children.length ? [{ title, children }] : [];
    }
    if (!entry.isFile() || !entry.name.endsWith(".md")) return [];

    const slug = path.basename(entry.name, ".md");
    const tokens = markdown.parse(readFileSync(path.join(directory, entry.name), "utf8"), {});
    const title = tokens[0]?.tag === "h1" ? tokens[1].content : slug;
    if (tokens[0]?.tag !== "h1") {
      tokens.unshift(...markdown.parse(`# ${slug}`, {}));
    }
    const url = "/docs/" + [...parts, slug === "README" ? "index" : slug].map(encodeURIComponent).join("/") + ".html";
    const sourceUrl = "/docs/" + [...parts, entry.name].map(encodeURIComponent).join("/");
    addHeadingIds(tokens);
    return [{ title, url, sourceUrl, tokens }];
  });
}

function renderNavigation(entries, currentUrl) {
  return `<ul>${entries.map(({ title, url, children }) => {
    if (children) return `<li class="docs-section"><span>${escape(title)}</span>${renderNavigation(children, currentUrl)}</li>`;
    const current = url === currentUrl ? ' aria-current="page"' : "";
    return `<li><a href="${escape(url)}"${current}>${escape(title)}</a></li>`;
  }).join("")}</ul>`;
}

function renderPage(article, sections, css) {
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(article.title)} [Нерпа]</title>
  <style>${css}</style>
</head>
<body>
  <header class="toolbar">
    <a href="/" aria-label="На главную" title="На главную">${homeIcon}</a>
    <a href="/docs/index.html">Оглавление</a>
  </header>
  <div class="docs-layout">
    <nav aria-labelledby="docs-sections">
      <h2 id="docs-sections">Разделы</h2>
      ${renderNavigation(sections, article.url)}
    </nav>
    <main tabindex="0">${article.content}</main>
  </div>
</body>
</html>`;
}

function listArticles(entries) {
  return entries.flatMap((entry) => entry.children ? listArticles(entry.children) : [entry]);
}

const indexUrl = "/docs/index.html";

function readDocumentation() {
  const sections = readSection();
  const articles = listArticles(sections);
  const pageUrls = new Map(articles.map(({ sourceUrl, url }) => [sourceUrl, url]));
  for (const article of articles) {
    article.content = markdown.renderer.render(article.tokens, markdown.options, {
      sourceUrl: article.sourceUrl,
      pageUrls,
    });
  }
  if (!articles.some(({ url }) => url === indexUrl)) {
    articles.unshift({
      title: "Документация",
      url: indexUrl,
      content: `<h1>Документация</h1>
        <ul class="docs-contents">${articles.map(({ title, url }) =>
          `<li><a href="${escape(url)}">${escape(title)}</a></li>`
        ).join("")}</ul>`,
    });
  }
  return { sections, articles };
}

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
