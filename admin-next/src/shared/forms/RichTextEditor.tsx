"use client";

import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Code2,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  Underline,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { notify } from "@/shared/notify/notifier";
import { uploadImage } from "@/shared/upload/uploadApi";
import { cn } from "@/shared/utils/cn";
import { toEditorHtml } from "@/shared/utils/htmlText";
import { PlaceholderSelect } from "./PlaceholderSelect";

export interface InsertToken {
  label: string;
  value: string;
}

/** The empty editor is `<p></p>`; the forms keep that as an empty string so "required" works. */
const toValue = (html: string) => (html === "<p></p>" ? "" : html);

function ToolButton({
  label,
  icon: Icon,
  active,
  disabled,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      // keep the focus (and the selection) in the editor when a button is pressed
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "grid size-8 place-items-center rounded hover:bg-surface-muted disabled:opacity-40",
        active && "bg-primary/15 text-primary",
      )}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const fileInput = useRef<HTMLInputElement>(null);

  function link() {
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt(
      "Link address (leave empty to remove the link)",
      previous ?? "https://",
    );
    if (url === null) return;
    const chain = editor.chain().focus().extendMarkRange("link");
    if (url.trim() === "") chain.unsetLink().run();
    else chain.setLink({ href: url.trim() }).run();
  }

  async function addImage(file: File) {
    try {
      const picture = await uploadImage(file);
      editor.chain().focus().setImage({ src: picture.url, alt: file.name }).run();
    } catch (error) {
      notify.toast.error(error);
    }
  }

  const heading = editor.isActive("heading", { level: 1 })
    ? "1"
    : editor.isActive("heading", { level: 2 })
      ? "2"
      : editor.isActive("heading", { level: 3 })
        ? "3"
        : "0";

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-border bg-surface-muted p-1.5">
      <select
        aria-label="Text style"
        value={heading}
        onChange={(e) => {
          const level = Number(e.target.value) as 0 | 1 | 2 | 3;
          if (level === 0) editor.chain().focus().setParagraph().run();
          else editor.chain().focus().setHeading({ level }).run();
        }}
        className="h-8 rounded border border-input bg-surface px-2 text-sm"
      >
        <option value="0">Paragraph</option>
        <option value="1">Heading 1</option>
        <option value="2">Heading 2</option>
        <option value="3">Heading 3</option>
      </select>
      <ToolButton
        label="Bold"
        icon={Bold}
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      />
      <ToolButton
        label="Italic"
        icon={Italic}
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      />
      <ToolButton
        label="Underline"
        icon={Underline}
        active={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      />
      <ToolButton
        label="Strikethrough"
        icon={Strikethrough}
        active={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      />
      <ToolButton label="Link" icon={Link2} active={editor.isActive("link")} onClick={link} />
      <ToolButton
        label="Bulleted list"
        icon={List}
        active={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      />
      <ToolButton
        label="Numbered list"
        icon={ListOrdered}
        active={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      />
      <ToolButton
        label="Quote"
        icon={Quote}
        active={editor.isActive("blockquote")}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      />
      <ToolButton
        label="Code block"
        icon={Code2}
        active={editor.isActive("codeBlock")}
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
      />
      <ToolButton
        label="Divider"
        icon={Minus}
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
      />
      <ToolButton
        label="Insert table"
        icon={Table2}
        onClick={() =>
          editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
        }
      />
      <ToolButton
        label="Insert image"
        icon={ImagePlus}
        onClick={() => fileInput.current?.click()}
      />
      <input
        ref={fileInput}
        type="file"
        accept="image/png,image/jpeg"
        hidden
        aria-label="Image file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void addImage(file);
        }}
      />
      <ToolButton
        label="Undo"
        icon={Undo2}
        disabled={!editor.can().undo()}
        onClick={() => editor.chain().focus().undo().run()}
      />
      <ToolButton
        label="Redo"
        icon={Redo2}
        disabled={!editor.can().redo()}
        onClick={() => editor.chain().focus().redo().run()}
      />
    </div>
  );
}

/**
 * The rich text box of the CMS pages and the mail templates (Angular used CKEditor 5): headings, bold, italic,
 * underline, links, lists, quotes, tables and pictures, with an optional list of fields to insert ([first_name]).
 * It holds HTML; the server cleans it again before it is saved.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder,
  tokens,
  invalid,
  label,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  tokens?: InsertToken[];
  invalid?: boolean;
  /** The accessible name of the writing area. */
  label: string;
}) {
  const editor = useEditor({
    immediatelyRender: false, // the server draws no editor, so nothing can differ when the page wakes up
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, autolink: true } }),
      Image,
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: placeholder ?? "" }),
    ],
    content: toEditorHtml(value),
    editorProps: {
      attributes: {
        "aria-label": label,
        role: "textbox",
        "aria-multiline": "true",
        class: "rich-text min-h-48 p-3 outline-none",
      },
    },
    onUpdate: ({ editor: current }) => onChange(toValue(current.getHTML())),
  });

  // The form can change the text from outside (a template is picked, the form is reset).
  useEffect(() => {
    if (editor && toValue(editor.getHTML()) !== value)
      editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

  if (!editor) return <div className="min-h-48 rounded-md border border-input" />;
  return (
    <div>
      {/* Angular put the fields in a "Placeholder Field" select above the editor, shown even when the list is empty */}
      {tokens && (
        <PlaceholderSelect
          options={tokens}
          onPick={(text) => editor.chain().focus().insertContent(text).run()}
        />
      )}
      <div
        className={cn(
          "overflow-hidden rounded-md border bg-surface focus-within:outline-2 focus-within:outline-ring",
          invalid ? "border-danger" : "border-input",
        )}
      >
        <Toolbar editor={editor} />
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
