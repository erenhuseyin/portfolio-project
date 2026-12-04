"use client";

import { useMemo, useRef, useState } from "react";
import { useEditor, useEditorState, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyleKit } from "@tiptap/extension-text-style";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Underline from "@tiptap/extension-underline";
import { createWikiLinkExtension, type LinkableEntry } from "@/lib/motun/wiki-link-extension";
import { uploadImage } from "@/app/motun/uploads/actions";

const COLORS = [
  { name: "Kırmızı", hex: "#ef4444" },
  { name: "Turuncu", hex: "#f97316" },
  { name: "Amber", hex: "#f59e0b" },
  { name: "Sarı", hex: "#eab308" },
  { name: "Yeşil", hex: "#22c55e" },
  { name: "Zümrüt", hex: "#10b981" },
  { name: "Camgöbeği", hex: "#06b6d4" },
  { name: "Mavi", hex: "#3b82f6" },
  { name: "Mor", hex: "#8b5cf6" },
  { name: "Pembe", hex: "#ec4899" },
  { name: "Gri", hex: "#6b7280" },
  { name: "Siyah", hex: "#111827" },
  { name: "Beyaz", hex: "#ffffff" },
];

// Yapıştırılan içerikteki yabancı stilleri temizler.
// Chrome, bir sayfadan kopyalayınca metne `background-color`, `color`, `font-size`,
// `font-family`, `line-height` gibi inline stiller ekler; bunlar koyu editörde
// highlight, soluk metin veya "gövde seçili olmasına rağmen küçük yazı" olarak
// görünür ve editörde bunları geri alacak bir kontrol yok. Editör sadece yazı
// rengini (kendi paletiyle) yönetiyor, o yüzden yapıştırırken düz metni +
// yapısal biçimlendirmeyi (başlık/liste/kalın/italik) bırakıp gerisini atıyoruz.
const STRIPPED_STYLE_PROPS = [
  "background",
  "background-color",
  "background-image",
  "color",
  "-webkit-text-fill-color",
  "font-size",
  "font-family",
  "font",
  "line-height",
  "letter-spacing",
  "text-shadow",
];

function cleanPastedHTML(html: string): string {
  if (typeof window === "undefined") return html;
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll<HTMLElement>("[style]").forEach((el) => {
    STRIPPED_STYLE_PROPS.forEach((prop) => el.style.removeProperty(prop));
    if (!el.getAttribute("style")?.trim()) el.removeAttribute("style");
  });
  doc.querySelectorAll("[bgcolor]").forEach((el) => el.removeAttribute("bgcolor"));
  doc.querySelectorAll("[color]").forEach((el) => el.removeAttribute("color"));
  doc.querySelectorAll("font[size], font[face]").forEach((el) => {
    el.removeAttribute("size");
    el.removeAttribute("face");
  });
  return doc.body.innerHTML;
}

export default function RichEditor({
  content,
  onChange,
  boardId,
  linkableEntries = [],
}: {
  content: string;
  onChange: (html: string) => void;
  boardId?: string;
  linkableEntries?: LinkableEntry[];
}) {
  const extensions = useMemo(() => {
    const base = [
      StarterKit.configure({ link: false }),
      // Editörde yalnızca yazı rengi kullanılıyor; diğer text-style özellikleri
      // (arka plan, font boyutu/ailesi, satır yüksekliği) kapalı ki yapıştırılan
      // içerik bunları editöre taşıyamasın.
      TextStyleKit.configure({
        backgroundColor: false,
        fontSize: false,
        fontFamily: false,
        lineHeight: false,
      }),
      Link.configure({ openOnClick: false, HTMLAttributes: { target: null, rel: null } }),
      Image,
      Underline,
    ];
    if (boardId) base.push(createWikiLinkExtension(boardId, linkableEntries));
    return base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardId]);

  const editor = useEditor({
    extensions,
    content,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "prose prose-sm dark:prose-invert max-w-none min-h-[140px] rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30",
      },
      transformPastedHTML: cleanPastedHTML,
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  if (!editor) return null;

  return (
    <div>
      <div className="flex flex-col xl:flex-row xl:items-start gap-3">
        <div className="sticky top-2 z-20 xl:top-6 xl:w-44 xl:shrink-0 flex flex-col gap-3">
          <Toolbar editor={editor} boardId={boardId} />
          <button
            type="submit"
            className="hidden xl:flex xl:w-full items-center justify-center rounded-lg bg-gray-900 dark:bg-white/10 text-white px-4 py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
          >
            Kaydet
          </button>
        </div>
        <div className="flex-1 min-w-0">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}

function Toolbar({ editor, boardId }: { editor: Editor; boardId?: string }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [linkMenuOpen, setLinkMenuOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      isTitle: editor.isActive("heading", { level: 1 }),
      isHeading: editor.isActive("heading", { level: 2 }),
      isSubheading: editor.isActive("heading", { level: 3 }),
      isParagraph: editor.isActive("paragraph"),
      isOrderedList: editor.isActive("orderedList"),
      isBulletList: editor.isActive("bulletList"),
      isCodeBlock: editor.isActive("codeBlock"),
      isBold: editor.isActive("bold"),
      isItalic: editor.isActive("italic"),
      isUnderline: editor.isActive("underline"),
      isStrike: editor.isActive("strike"),
      isLink: editor.isActive("link"),
      text: editor.getText(),
    }),
  });

  const blocks = [
    { label: "Başlık", active: state.isTitle, onClick: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { label: "Heading", active: state.isHeading, onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "Alt Başlık", active: state.isSubheading, onClick: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    { label: "Gövde", active: state.isParagraph, onClick: () => editor.chain().focus().setParagraph().run() },
    { label: "Numaralı", active: state.isOrderedList, onClick: () => editor.chain().focus().toggleOrderedList().run() },
    { label: "Madde", active: state.isBulletList, onClick: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Tireli", active: false, onClick: () => editor.chain().focus().insertContent("— ").run() },
    { label: "Tek Stil", active: state.isCodeBlock, onClick: () => editor.chain().focus().toggleCodeBlock().run() },
  ];
  const activeBlock = blocks.find((b) => b.active) ?? blocks[3];

  const marks = [
    { label: "B", title: "Kalın", active: state.isBold, className: "font-bold", onClick: () => editor.chain().focus().toggleBold().run() },
    { label: "I", title: "İtalik", active: state.isItalic, className: "italic", onClick: () => editor.chain().focus().toggleItalic().run() },
    { label: "U", title: "Altı çizili", active: state.isUnderline, className: "underline", onClick: () => editor.chain().focus().toggleUnderline().run() },
    { label: "S", title: "Üstü çizili", active: state.isStrike, className: "line-through", onClick: () => editor.chain().focus().toggleStrike().run() },
  ];

  function openLinkMenu() {
    setLinkUrl(editor.getAttributes("link").href ?? "");
    setLinkMenuOpen((v) => !v);
  }

  function applyLink() {
    const url = linkUrl.trim();
    if (!url) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    }
    setLinkMenuOpen(false);
  }

  function removeLink() {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkMenuOpen(false);
  }

  const wordCount = state.text.trim() ? state.text.trim().split(/\s+/).length : 0;
  const charCount = state.text.length;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append("file", file);
    const result = await uploadImage(formData);
    setUploading(false);

    if (result.error || !result.url) {
      setUploadError(result.error ?? "Yükleme başarısız.");
      return;
    }

    editor.chain().focus().setImage({ src: result.url }).run();
  }

  return (
    <div className="mb-2 xl:mb-0 bg-gray-50 dark:bg-gray-900 pb-2 border-b border-gray-200 dark:border-white/10 xl:bg-white xl:dark:bg-gray-900 xl:pb-0 xl:border xl:border-gray-200 xl:dark:border-white/10 xl:rounded-lg xl:p-2 xl:shadow-sm">
      <div className="flex flex-wrap xl:flex-col items-center xl:items-stretch gap-2">
        <div className="flex flex-wrap xl:flex-col gap-1">
          <div className="relative">
            <button
              type="button"
              title={activeBlock.label}
              onClick={() => setStyleMenuOpen((v) => !v)}
              className="flex items-center justify-center gap-1.5 rounded-md border border-gray-300 dark:border-white/10 px-2 py-1 text-xs text-gray-600 dark:text-white/60 hover:border-gray-500 dark:hover:border-white/30 hover:text-gray-900 dark:hover:text-white transition xl:w-full"
            >
              <span className="text-sm font-semibold leading-none">Aa</span>
            </button>
            {styleMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setStyleMenuOpen(false)} />
                <div className="absolute left-0 xl:left-auto xl:right-0 top-full mt-1 z-40 w-44 rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 shadow-lg overflow-hidden">
                  <div className="flex items-center justify-center gap-1 border-b border-gray-200 dark:border-white/10 px-2 py-2">
                    {marks.map((m) => (
                      <button
                        key={m.label}
                        type="button"
                        title={m.title}
                        onClick={m.onClick}
                        className={`flex h-7 w-7 items-center justify-center rounded-md text-sm transition ${m.className} ${
                          m.active
                            ? "bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-white"
                            : "text-gray-600 dark:text-white/60 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <div className="py-1">
                    {blocks.map((b) => (
                      <button
                        key={b.label}
                        type="button"
                        onClick={() => {
                          b.onClick();
                          setStyleMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm transition ${
                          b.active
                            ? "bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-white"
                            : "text-gray-600 dark:text-white/60 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white"
                        }`}
                      >
                        <span className="w-4 shrink-0">{b.active ? "✓" : ""}</span>
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-md border border-gray-300 dark:border-white/10 px-2 py-1 text-xs text-gray-600 dark:text-white/60 hover:border-gray-500 dark:hover:border-white/30 hover:text-gray-900 dark:hover:text-white transition disabled:opacity-50"
          >
            {uploading ? "Yükleniyor..." : "🖼️ Resim"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="relative">
            <button
              type="button"
              title="Link ekle"
              onClick={openLinkMenu}
              className={`rounded-md border px-2 py-1 text-xs transition ${
                state.isLink
                  ? "border-gray-500 dark:border-white/40 text-gray-900 dark:text-white bg-gray-100 dark:bg-white/10"
                  : "border-gray-300 dark:border-white/10 text-gray-600 dark:text-white/60 hover:border-gray-500 dark:hover:border-white/30 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              🔗 Link
            </button>
            {linkMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setLinkMenuOpen(false)} />
                <div className="absolute left-0 xl:left-auto xl:right-0 top-full mt-1 z-40 w-56 rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 p-2 shadow-lg">
                  <input
                    type="url"
                    autoFocus
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        applyLink();
                      } else if (e.key === "Escape") {
                        e.preventDefault();
                        setLinkMenuOpen(false);
                      }
                    }}
                    placeholder="https://..."
                    className="w-full rounded-md border border-gray-300 dark:border-white/10 bg-transparent px-2 py-1 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
                  />
                  <div className="mt-2 flex items-center justify-between gap-2">
                    {state.isLink ? (
                      <button
                        type="button"
                        onClick={removeLink}
                        className="text-xs text-red-500 hover:text-red-600 transition"
                      >
                        Kaldır
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={applyLink}
                      className="rounded-md bg-gray-900 dark:bg-white/10 text-white px-3 py-1 text-xs font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
                    >
                      Uygula
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-1 pl-2 xl:pl-0 border-l xl:border-l-0 xl:border-t xl:pt-2 border-gray-200 dark:border-white/10">
          {COLORS.map((c) => (
            <button
              key={c.hex}
              type="button"
              title={c.name}
              onClick={() => editor.chain().focus().setColor(c.hex).run()}
              style={{ backgroundColor: c.hex }}
              className="h-7 w-7 md:h-5 md:w-5 rounded-full border border-gray-300 dark:border-white/20 hover:scale-110 transition"
            />
          ))}
        </div>
      </div>
      <p className="mt-2 text-[11px] text-gray-400 dark:text-white/30">
        {wordCount} kelime · {charCount} karakter
      </p>
      {boardId && (
        <p className="mt-1 text-[11px] text-gray-400 dark:text-white/30">
          Başka bir nota bağlantı vermek için <code>[[</code> yaz.
        </p>
      )}
      {uploadError && <p className="mt-1 text-xs text-red-500">{uploadError}</p>}
    </div>
  );
}
