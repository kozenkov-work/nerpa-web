import { homePaths } from "../../src/shared/components/ui/Icon/homePaths.js";
import { escape } from "./markdown.js";

const homeIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  ${homePaths.map((path) => `<path d="${path}"/>`).join("")}
</svg>`;

function renderNavigation(entries, currentUrl) {
  return `<ul>${entries.map(({ title, url, children }) => {
    if (children) return `<li class="docs-section"><span>${escape(title)}</span>${renderNavigation(children, currentUrl)}</li>`;
    const current = url === currentUrl ? ' aria-current="page"' : "";
    return `<li><a href="${escape(url)}"${current}>${escape(title)}</a></li>`;
  }).join("")}</ul>`;
}

export function renderPage(article, sections, css) {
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
