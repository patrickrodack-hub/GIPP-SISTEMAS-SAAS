const BLOCKED_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'meta',
  'link',
  'base',
  'svg',
  'math',
]);

const SAFE_URL_PROTOCOLS = /^(https?:|mailto:|tel:|data:image\/(png|jpeg|jpg|gif|webp);base64,|#|\/)/i;

export function sanitizeHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(rawHtml, 'text/html');

      const walk = (node: Element) => {
        const children = Array.from(node.children);
        for (const el of children) {
          const tag = el.tagName.toLowerCase();
          if (BLOCKED_TAGS.has(tag)) {
            el.remove();
            continue;
          }

          for (const attr of Array.from(el.attributes)) {
            const name = attr.name.toLowerCase();
            const value = attr.value.trim();

            if (name.startsWith('on') || name === 'srcdoc') {
              el.removeAttribute(attr.name);
              continue;
            }

            if (name === 'href' || name === 'src' || name === 'xlink:href' || name === 'action') {
              if (value && !SAFE_URL_PROTOCOLS.test(value)) {
                el.removeAttribute(attr.name);
              }
            }
          }

          walk(el);
        }
      };

      walk(doc.body);
      return doc.body.innerHTML;
    } catch {
      // Fallback below
    }
  }

  return rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<(object|embed|form|meta|link|base)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(['"])\s*javascript:[^'"]*\2/gi, '');
}
