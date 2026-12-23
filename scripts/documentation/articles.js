import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { addHeadingIds, escape, markdown } from "./markdown.js";

const docsDirectory = fileURLToPath(new URL("../../docs/", import.meta.url));
const sectionTitles = { projects: "Проекты", python: "Python" };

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

function listArticles(entries) {
  return entries.flatMap((entry) => entry.children ? listArticles(entry.children) : [entry]);
}

export const indexUrl = "/docs/index.html";

export function readDocumentation() {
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
