import MarkdownIt from "markdown-it";

export const markdown = new MarkdownIt();
export const escape = markdown.utils.escapeHtml;
const sourceOrigin = "https://docs.invalid";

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

export function addHeadingIds(tokens) {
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
