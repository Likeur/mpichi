import { createMarkdownProcessor } from '@astrojs/markdown-remark';

/**
 * Rend le Markdown des traductions (`src/i18n/*`) avec le même moteur que
 * `<Content />`. Réservé au contenu du dépôt : le HTML n’est pas assaini.
 */
const processor = createMarkdownProcessor({ syntaxHighlight: false });

export async function renderMarkdown(source: string): Promise<string> {
  const { code } = await (await processor).render(source);
  return code;
}

/** Remplace les liens et le gras par leur texte, pour les données structurées. */
export function stripInlineMarkdown(source: string): string {
  return source.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1');
}

/** Rend une ligne courte (étape de recette) sans paragraphe englobant. */
export async function renderInlineMarkdown(source: string): Promise<string> {
  const html = await renderMarkdown(source);
  return html.trim().replace(/^<p>([\s\S]*)<\/p>$/, '$1');
}

export function hasInlineMarkdown(source: string): boolean {
  return stripInlineMarkdown(source) !== source;
}
