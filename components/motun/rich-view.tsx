import { sanitizeContent } from "@/lib/motun/sanitize";

export default function RichView({ html }: { html: string }) {
  const safe = sanitizeContent(html);

  if (!safe.trim()) {
    return <p className="text-sm text-gray-400 dark:text-white/30">(boş)</p>;
  }

  return (
    <div
      className="prose prose-sm sm:prose-base dark:prose-invert max-w-none"
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}
