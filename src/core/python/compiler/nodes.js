const punctuation = new Set(["(", ")", ",", ":", "->", "Comment"]);

export function parts(node) {
  return node.children.filter((child) => !punctuation.has(child.kind));
}
