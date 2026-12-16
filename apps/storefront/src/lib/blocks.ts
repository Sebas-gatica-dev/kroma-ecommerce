import { sanitizeDescription } from '@/lib/catalog/normalize';

export type GutenbergBlock = { blockName: string | null; attrs?: Record<string, unknown>; innerBlocks?: GutenbergBlock[]; innerHTML?: string };

const SAFE_LEVELS = new Set([2, 3, 4]);

function text(value: unknown): string {
  return typeof value === 'string' ? sanitizeDescription(value) : '';
}

function safeUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2048) return null;
  if (value.startsWith('/') || value.startsWith('./') || value.startsWith('../') || /^(https?:|mailto:)/i.test(value)) return value;
  return null;
}

export function renderBlockContract(block: GutenbergBlock): unknown {
  switch (block.blockName) {
    case 'core/paragraph':
      return { type: 'paragraph', content: text(block.attrs?.content) };
    case 'core/heading': {
      const level = typeof block.attrs?.level === 'number' && SAFE_LEVELS.has(block.attrs.level) ? block.attrs.level : 2;
      return { type: 'heading', level, content: text(block.attrs?.content) };
    }
    case 'core/list':
      return { type: 'list', ordered: block.attrs?.ordered === true, items: (block.innerBlocks || []).filter(item => item.blockName === 'core/list-item').map(item => ({ content: text(item.attrs?.content) })) };
    case 'core/image': {
      const url = safeUrl(block.attrs?.src);
      return url ? { type: 'image', src: url, alt: typeof block.attrs?.alt === 'string' ? block.attrs.alt.slice(0, 500) : '', href: safeUrl(block.attrs?.href) } : null;
    }
    case 'core/quote':
      return { type: 'quote', content: text(block.attrs?.value), citation: typeof block.attrs?.citation === 'string' ? block.attrs.citation.slice(0, 500) : '' };
    case 'core/separator':
      return { type: 'separator' };
    case 'core/button':
    case 'core/buttons': {
      const url = safeUrl(block.attrs?.url);
      return { type: 'button', text: text(block.attrs?.text), url, target: block.attrs?.linkTarget === '_blank' ? '_blank' : '_self' };
    }
    case 'core/columns':
    case 'core/column':
    case 'core/group':
      return { type: 'container', children: (block.innerBlocks || []).map(renderBlockContract).filter(Boolean) };
    case 'core/spacer':
      return { type: 'spacer', height: Math.min(300, Math.max(0, typeof block.attrs?.height === 'number' ? block.attrs.height : 0)) };
    default:
      return null;
  }
}
