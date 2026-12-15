/** Same slug rule the content generator uses, so related-link ids line up with every card's anchor. */
export const slugify = (s: string): string =>
  s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const termAnchor = (id: string) => `term-${id}`;
export const articleAnchor = (id: string) => `article-${id}`;
