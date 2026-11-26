/**
 * Utilitário seguro de sanitização de HTML para pré-visualizações de e-mail,
 * documentos importados (.docx / .gdoc / .html) e conteúdo dinâmico do GIPP.
 * Remove scripts, iframes, objetos incorporados, manipuladores inline (on*)
 * e URLs com esquemas perigosos (javascript:, vbscript:, data:text/html).
 */

const BLOCKED_TAGS = new Set([
  'script',
  'iframe',
  'object',
  'embed',
  'applet',
  'meta',
  'link',
  'base',
  'form',
  'input',
  'textarea',
  'button',
  'select',
  'noscript',
]);

const URL_ATTRIBUTES = new Set(['href', 'src', 'action', 'formaction', 'xlink:href', 'poster', 'background']);

export function isSafeDynamicUrl(rawUrl: string): boolean {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('#') || trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('../')) {
    return true;
  }
  const normalized = trimmed.replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();
  if (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:text/html') ||
    normalized.startsWith('data:application/')
  ) {
    return false;
  }
  if (normalized.startsWith('data:image/')) {
    return !normalized.startsWith('data:image/svg');
  }
  return (
    normalized.startsWith('http://') ||
    normalized.startsWith('https://') ||
    normalized.startsWith('mailto:') ||
    normalized.startsWith('tel:')
  );
}

export function sanitizeHtml(dirtyHtml: string): string {
  if (!dirtyHtml || typeof dirtyHtml !== 'string') return '';

  // Fallback seguro fora do navegador (ex: testes / SSR)
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return dirtyHtml
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '');
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(dirtyHtml, 'text/html');

    const sanitizeNode = (node: Node) => {
      const children = Array.from(node.childNodes);
      for (const child of children) {
        if (child.nodeType === Node.ELEMENT_NODE) {
          const el = child as Element;
          const tag = el.tagName.toLowerCase();

          if (BLOCKED_TAGS.has(tag)) {
            el.remove();
            continue;
          }

          // Remove atributos perigosos (on*, srcdoc, URLs javascript:, expressões CSS)
          const attrs = Array.from(el.attributes);
          for (const attr of attrs) {
            const name = attr.name.toLowerCase();
            const val = attr.value || '';

            if (name.startsWith('on') || name === 'srcdoc') {
              el.removeAttribute(attr.name);
              continue;
            }

            if (URL_ATTRIBUTES.has(name) && !isSafeDynamicUrl(val)) {
              el.removeAttribute(attr.name);
              continue;
            }

            if (name === 'style') {
              const lowerStyle = val.toLowerCase();
              if (
                lowerStyle.includes('expression(') ||
                lowerStyle.includes('javascript:') ||
                lowerStyle.includes('vbscript:') ||
                lowerStyle.includes('@import')
              ) {
                el.removeAttribute(attr.name);
              }
            }
          }

          // Garante rel seguro em links externos
          if (tag === 'a' && el.getAttribute('target') === '_blank') {
            el.setAttribute('rel', 'noopener noreferrer');
          }

          sanitizeNode(el);
        } else if (child.nodeType === Node.COMMENT_NODE) {
          child.remove();
        }
      }
    };

    sanitizeNode(doc.body);
    return doc.body.innerHTML;
  } catch {
    return '';
  }
}
