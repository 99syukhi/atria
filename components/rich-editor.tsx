"use client";

import { Highlight } from "@tiptap/extension-highlight";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { TextAlign } from "@tiptap/extension-text-align";
import { Color, FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  AlignCenter, AlignLeft, AlignRight, Baseline, Bold, Highlighter, Italic, List, ListChecks, ListOrdered, Quote,
  Redo2, Strikethrough, Table as TableIcon, Trash2, Underline, Undo2,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import "@fontsource-variable/caveat/wght.css";
import "@fontsource-variable/dancing-script/wght.css";
import "@fontsource-variable/fredoka/wght.css";
import "@fontsource-variable/lora/wght.css";
import "@fontsource-variable/pixelify-sans/wght.css";
import "@fontsource/patrick-hand/400.css";
import "@fontsource/special-elite/400.css";
import "@/app/rich.css";
import { FONTS, INKS, MARKS, SIZES } from "@/lib/looks";
import type { RichDoc } from "@/lib/types";

const cellColour = {
  addAttributes(this: { parent?: () => object }) {
    return {
      ...this.parent?.(),
      bg: {
        default: null,
        parseHTML: (el: HTMLElement) => el.getAttribute("data-bg"),
        renderHTML: (a: { bg?: string | null }) => (a.bg ? { "data-bg": a.bg } : {}),
      },
    };
  },
};

/** Notes from before the new editor are plain text. Turn each line into a paragraph. */
function toDoc(doc: RichDoc | null, text: string): JSONContent {
  // Atria had pictures for a short while. Skip any that are left.
  const content = (doc?.content as JSONContent[] | undefined)?.filter((n) => n.type !== "picture");
  if (content?.length) return { type: "doc", content };
  return { type: "doc", content: text.split("\n").map((line) => ({ type: "paragraph", content: line ? [{ type: "text", text: line }] : undefined })) };
}

type Props = {
  doc: RichDoc | null; text: string; label: string; placeholder: string;
  onChange: (doc: RichDoc, text: string) => void;
  onEditor: (editor: Editor | null) => void;
};

/** The writing area. Give it key={id} so each note gets its own. */
export function RichEditor({ doc, text, label, placeholder, onChange, onEditor }: Props) {
  const page = useRef<HTMLDivElement>(null);
  const latest = useRef({ onChange, onEditor });
  latest.current = { onChange, onEditor };
  const sent = useRef(doc);

  const editor: Editor | null = useEditor({
    immediatelyRender: false,
    content: toDoc(doc, text),
    extensions: [
      StarterKit.configure({ trailingNode: false, code: false, codeBlock: false, dropcursor: { width: 3, color: "var(--leaf)" }, link: { openOnClick: true, defaultProtocol: "https" } }),
      TextStyle, Color, FontFamily, FontSize,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TaskList, TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true, cellMinWidth: 48 }), TableRow, TableHeader.extend(cellColour), TableCell.extend(cellColour),
      Placeholder.configure({ placeholder }),
      CharacterCount.configure({ limit: 90000 }),
    ],
    editorProps: {
      attributes: { "aria-label": label, role: "textbox", "aria-multiline": "true" },
      // Without this, dropping a file here would make the browser leave Atria to open it.
      handleDrop: (_, e) => {
        if (!e.dataTransfer?.files.length) return false;
        e.preventDefault();
        return true;
      },
      // Text copied from websites keeps its structure but not its colours, which may be unreadable here.
      transformPastedHTML: (html) => (html.includes("data-pm-slice") ? html : html.replace(/\sstyle=("[^"]*"|'[^']*')/gi, "")),
    },
    onUpdate: ({ editor: ed }) => {
      sent.current = ed.getJSON() as RichDoc;
      latest.current.onChange(sent.current, ed.getText({ blockSeparator: "\n" }).slice(0, 100000));
    },
    onFocus: ({ editor: ed }) => latest.current.onEditor(ed),
  });

  // Show changes that came from another device.
  useEffect(() => {
    if (!editor || doc === sent.current) return;
    sent.current = doc;
    const next = editor.schema.nodeFromJSON(toDoc(doc, text));
    if (next.eq(editor.state.doc)) return;
    editor.view.dispatch(editor.state.tr.replaceWith(0, editor.state.doc.content.size, next.content).setMeta("addToHistory", false).setMeta("preventUpdate", true));
  }, [doc, text, editor]);

  useEffect(() => {
    if (!editor) return;
    latest.current.onEditor(editor);
    return () => latest.current.onEditor(null);
  }, [editor]);

  return (
    <div ref={page} className="rich" onMouseDown={(e) => {
      // Clicking the empty space under the text starts a new line there if needed.
      if (!editor || (e.target !== page.current && e.target !== editor.view.dom)) return;
      const last = editor.state.doc.lastChild;
      const end = editor.view.dom.lastElementChild?.getBoundingClientRect().bottom ?? 0;
      if (last?.type.name === "paragraph" || e.clientY < end) return;
      e.preventDefault();
      editor.chain().insertContentAt(editor.state.doc.content.size, { type: "paragraph" }).focus("end").run();
    }}>
      <EditorContent editor={editor} />
    </div>
  );
}

/* ---------- the buttons above the page ---------- */

type Tray = "ink" | "mark" | "table" | null;

export function Toolbar({ editor }: { editor: Editor | null }) {
  return <div className="toolbar" role="toolbar" aria-label="Formatting">{editor ? <Tools editor={editor} /> : <div className="tools" />}</div>;
}

function Tools({ editor }: { editor: Editor }) {
  const [tray, setTray] = useState<Tray>(null);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"), number: e.isActive("orderedList"), check: e.isActive("taskList"), quote: e.isActive("blockquote"),
      align: e.isActive({ textAlign: "center" }) ? "center" : e.isActive({ textAlign: "right" }) ? "right" : "left",
      font: (e.getAttributes("textStyle").fontFamily as string | undefined) ?? "", size: (e.getAttributes("textStyle").fontSize as string | undefined) ?? "",
      ink: (e.getAttributes("textStyle").color as string | undefined) ?? "", mark: (e.getAttributes("highlight").color as string | undefined) ?? "",
      table: e.isActive("table"),
      undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  const go = () => editor.chain().focus();
  const font = Object.entries(FONTS).find(([, f]) => s.font.includes(f.css))?.[0] ?? "";

  const b = (label: string, icon: ReactNode, run: () => void, on?: boolean, off?: boolean) => (
    <button type="button" className="tool" aria-label={label} title={label} aria-pressed={on} disabled={off} onMouseDown={(e) => e.preventDefault()} onClick={run}>{icon}</button>
  );
  const word = (label: string, run: () => void, on?: boolean) => (
    <button type="button" className="tool word" aria-pressed={on} onMouseDown={(e) => e.preventDefault()} onClick={run}>{label}</button>
  );
  const swatch = (label: string, css: string, run: () => void, on: boolean) => (
    <button key={label} type="button" className="swatch" aria-label={label} title={label} aria-pressed={on} style={{ background: css }} onMouseDown={(e) => e.preventDefault()} onClick={run} />
  );
  const toggle = (t: Tray) => setTray(tray === t ? null : t);

  const nextAlign = { left: "center", center: "right", right: "left" }[s.align]!;
  const AlignIcon = { left: AlignLeft, center: AlignCenter, right: AlignRight }[s.align]!;

  return (
    <>
      <div className="tools">
        <select aria-label="Font" value={font} onChange={(e) => (e.target.value ? go().setFontFamily(`"${FONTS[e.target.value].css}"`).run() : go().unsetFontFamily().run())}>
          <option value="">Font</option>
          {Object.entries(FONTS).map(([k, f]) => <option key={k} value={k} style={{ fontFamily: f.css }}>{f.label}</option>)}
        </select>
        <select aria-label="Text size" value={s.size} onChange={(e) => (e.target.value ? go().setFontSize(e.target.value).run() : go().unsetFontSize().run())}>
          {SIZES.map(([v, l]) => <option key={l} value={v}>{l}</option>)}
        </select>
        {b("Bold", <Bold />, () => go().toggleBold().run(), s.bold)}
        {b("Italic", <Italic />, () => go().toggleItalic().run(), s.italic)}
        {b("Underline", <Underline />, () => go().toggleUnderline().run(), s.underline)}
        {b("Strikethrough", <Strikethrough />, () => go().toggleStrike().run(), s.strike)}
        {b("Text colour", <Baseline style={{ color: s.ink || undefined }} />, () => toggle("ink"), tray === "ink")}
        {b("Highlight", <Highlighter />, () => toggle("mark"), tray === "mark")}
        {b("Bullet list", <List />, () => go().toggleBulletList().run(), s.bullet)}
        {b("Numbered list", <ListOrdered />, () => go().toggleOrderedList().run(), s.number)}
        {b("Checklist", <ListChecks />, () => go().toggleTaskList().run(), s.check)}
        {b("Quote", <Quote />, () => go().toggleBlockquote().run(), s.quote)}
        {b(`Align ${nextAlign}`, <AlignIcon />, () => go().setTextAlign(nextAlign).run())}
        {b("Table", <TableIcon />, () => toggle("table"), tray === "table")}
        {b("Undo", <Undo2 />, () => go().undo().run(), undefined, !s.undo)}
        {b("Redo", <Redo2 />, () => go().redo().run(), undefined, !s.redo)}
      </div>

      {tray === "ink" ? (
        <div className="tools tray">
          {word("Normal", () => go().unsetColor().run(), !s.ink)}
          {INKS.map((c) => swatch(`${c} text`, `var(--ink-${c})`, () => go().setColor(`var(--ink-${c})`).run(), s.ink === `var(--ink-${c})`))}
        </div>
      ) : tray === "mark" ? (
        <div className="tools tray">
          {word("None", () => go().unsetHighlight().run(), !s.mark)}
          {MARKS.map((c) => swatch(`${c} highlight`, `var(--mark-${c})`, () => go().setHighlight({ color: `var(--mark-${c})` }).run(), s.mark === `var(--mark-${c})`))}
        </div>
      ) : tray === "table" && !s.table ? (
        <SizePicker onPick={(rows, cols) => {
          go().insertTable({ rows, cols, withHeaderRow: true }).run();
          setTray(null);
          // Leave a line under the table to keep writing on.
          if (editor.state.doc.lastChild?.type.name === "table") editor.commands.insertContentAt(editor.state.doc.content.size, { type: "paragraph" }, { updateSelection: false });
        }} />
      ) : s.table ? (
        <div className="tools tray">
          {word("+ Row", () => go().addRowAfter().run())}
          {word("+ Column", () => go().addColumnAfter().run())}
          {word("− Row", () => go().deleteRow().run())}
          {word("− Column", () => go().deleteColumn().run())}
          {word("Title row", () => go().toggleHeaderRow().run())}
          {MARKS.map((c) => swatch(`${c} cell`, `var(--mark-${c})`, () => go().setCellAttribute("bg", c).run(), false))}
          {word("No colour", () => go().setCellAttribute("bg", null).run())}
          {b("Delete table", <Trash2 />, () => go().deleteTable().run())}
        </div>
      ) : null}
    </>
  );
}

function SizePicker({ onPick }: { onPick: (rows: number, cols: number) => void }) {
  const [hover, setHover] = useState([3, 3]);
  return (
    <div className="tray size-picker">
      <div onMouseLeave={() => setHover([3, 3])}>
        {Array.from({ length: 30 }, (_, i) => {
          const r = Math.floor(i / 6) + 1, c = (i % 6) + 1;
          return <button key={i} type="button" aria-label={`${r} rows, ${c} columns`} data-on={r <= hover[0] && c <= hover[1]} onMouseEnter={() => setHover([r, c])} onFocus={() => setHover([r, c])} onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(r, c)} />;
        })}
      </div>
      <span>{hover[0]} rows, {hover[1]} columns</span>
    </div>
  );
}
