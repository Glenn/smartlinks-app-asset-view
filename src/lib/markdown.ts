// An asset type's description, as written in Core Assets: plain words or Markdown. Drawn as HTML, cleaned
// first: the words are the business's, so nothing that runs (scripts, handlers, forms, frames) gets through.
// A single line break is kept as a new line, as it was when this was plain text.
import { marked } from 'marked';
import DOMPurify from 'dompurify';

const ALLOWED_TAGS = ['p', 'br', 'strong', 'b', 'em', 'i', 's', 'del', 'u', 'code', 'pre', 'blockquote', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'a'];

let hooked = false;
const hookLinks = () => {
  if (hooked) return;
  hooked = true;
  // Links open in a new tab and only go to web or mail addresses.
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName !== 'A') return;
    const href = node.getAttribute('href') ?? '';
    if (!/^(https?:|mailto:)/i.test(href)) {
      node.removeAttribute('href');
      return;
    }
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  });
};

/** Markdown as safe HTML. */
export function markdownHtml(md: string): string {
  hookLinks();
  const raw = marked.parse(md, { async: false, breaks: true, gfm: true }) as string;
  return DOMPurify.sanitize(raw, { ALLOWED_TAGS, ALLOWED_ATTR: ['href', 'target', 'rel'] });
}
