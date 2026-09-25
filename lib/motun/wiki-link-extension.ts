import { Extension } from "@tiptap/core";
import Suggestion, { type SuggestionProps, type SuggestionKeyDownProps } from "@tiptap/suggestion";
import { ReactRenderer } from "@tiptap/react";
import WikiLinkList, { type WikiLinkListRef } from "@/components/motun/wiki-link-list";

export type LinkableEntry = { id: string; title: string; board_id: string; boardTitle: string };

type EntryJoinRow = {
  id: string;
  title: string;
  board_id: string;
  boards: { title: string } | { title: string }[] | null;
};

export function toLinkableEntries(rows: EntryJoinRow[]): LinkableEntry[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    board_id: r.board_id,
    boardTitle: (Array.isArray(r.boards) ? r.boards[0]?.title : r.boards?.title) ?? "",
  }));
}

export function createWikiLinkExtension(currentBoardId: string, entries: LinkableEntry[]) {
  return Extension.create({
    name: "wikiLink",

    addOptions() {
      return {
        suggestion: {
          char: "[[",
          allowSpaces: true,
          items: ({ query }: { query: string }) => {
            const q = query.toLowerCase();
            return entries
              .filter((e) => e.title.toLowerCase().includes(q))
              .sort((a, b) => {
                const aCurrent = a.board_id === currentBoardId ? 0 : 1;
                const bCurrent = b.board_id === currentBoardId ? 0 : 1;
                return aCurrent - bCurrent;
              })
              .slice(0, 20);
          },
          render: () => {
            let component: ReactRenderer<WikiLinkListRef>;
            let unmount: (() => void) | undefined;

            return {
              onStart: (props: SuggestionProps<LinkableEntry>) => {
                component = new ReactRenderer(WikiLinkList, {
                  props,
                  editor: props.editor,
                });
                unmount = props.mount(component.element as HTMLElement);
              },
              onUpdate(props: SuggestionProps<LinkableEntry>) {
                component.updateProps(props);
              },
              onKeyDown(props: SuggestionKeyDownProps) {
                if (props.event.key === "Escape") {
                  unmount?.();
                  return true;
                }
                return component.ref?.onKeyDown(props) ?? false;
              },
              onExit() {
                unmount?.();
                component.destroy();
              },
            };
          },
          command: ({
            editor,
            range,
            props,
          }: {
            editor: import("@tiptap/core").Editor;
            range: { from: number; to: number };
            props: LinkableEntry;
          }) => {
            editor
              .chain()
              .focus()
              .insertContentAt(range, [
                {
                  type: "text",
                  marks: [
                    {
                      type: "link",
                      attrs: { href: `/motun/boards/${props.board_id}/entries/${props.id}` },
                    },
                  ],
                  text: props.title,
                },
                { type: "text", text: " " },
              ])
              .run();
          },
        },
      };
    },

    addProseMirrorPlugins() {
      return [Suggestion({ editor: this.editor, ...this.options.suggestion })];
    },
  });
}
