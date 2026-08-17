/**
 * Force rel="noopener noreferrer" + target="_blank" on every off-site link in MDX,
 * so a future content file cannot forget it. Hand-rolled instead of pulling in
 * rehype-external-links: 20 lines against 3 extra packages.
 */
export function rehypeSafeExternalLinks() {
  return (tree) => walk(tree);
}

function walk(node) {
  if (node.type === 'element' && node.tagName === 'a') {
    const href = node.properties?.href;
    if (typeof href === 'string' && /^https?:\/\//i.test(href)) {
      node.properties.rel = ['noopener', 'noreferrer'];
      node.properties.target = '_blank';
    }
  }
  for (const child of node.children ?? []) walk(child);
}
