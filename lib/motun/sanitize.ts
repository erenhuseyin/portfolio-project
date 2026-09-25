import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
  "p",
  "h1",
  "h2",
  "h3",
  "strong",
  "em",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "code",
  "pre",
  "blockquote",
  "br",
  "span",
  "a",
  "img",
];

const COLOR_VALUE_PATTERNS = [
  /^#[0-9a-fA-F]{3,8}$/,
  /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/,
];

export function sanitizeContent(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      span: ["style"],
      a: ["href", "target", "rel"],
      img: ["src", "alt"],
    },
    allowedSchemesByTag: {
      img: ["http", "https"],
    },
    allowedStyles: {
      span: { color: COLOR_VALUE_PATTERNS },
    },
  });
}

export function stripToText(html: string): string {
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();
}
