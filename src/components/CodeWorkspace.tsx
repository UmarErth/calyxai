import { useRef, useState } from "react";
import { Code2, Download, FolderOpen, MessageSquare } from "lucide-react";

type Draft = { id: string; name: string; text: string };

export function CodeWorkspace({ onDiscuss }: { onDiscuss: (prompt: string) => void }) {
  const [files, setFiles] = useState<Draft[]>(() => [{
    id: "initial",
    name: "workspace.ts",
    text: localStorage.getItem("calyx-work-draft") || "",
  }]);
  const [activeId, setActiveId] = useState("initial");
  const [notice, setNotice] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const active = files.find(file => file.id === activeId) || files[0];
  const update = (patch: Partial<Draft>) => {
    setFiles(current => current.map(file => file.id === active.id ? { ...file, ...patch } : file));
    if (active.id === "initial" && patch.text !== undefined) {
      try { localStorage.setItem("calyx-work-draft", patch.text); }
      catch { setNotice("Device storage is full. Export your draft to keep it."); }
    }
  };
  const openFiles = async (selection: FileList | null) => {
    if (!selection) return;
    const selected = Array.from(selection);
    if (selected.some(file => file.size > 1024 * 1024)) {
      setNotice("Choose text files smaller than 1 MB each.");
      return;
    }
    try {
      const imported = await Promise.all(selected.map(async file => ({
        id: crypto.randomUUID(), name: file.name, text: await file.text(),
      })));
      if (!imported.length) return;
      setFiles(current => [...current, ...imported]);
      setActiveId(imported[0].id);
      setNotice("Imported files stay in this workspace until you export them.");
    } catch { setNotice("Could not read the selected files."); }
    finally { if (input.current) input.current.value = ""; }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([active.text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = active.name.replace(/[^a-zA-Z0-9._-]/g, "_") || "workspace.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <section className="work-editor code-workspace">
      <div className="task-top"><span><Code2 size={16} /> Code workspace</span><span>Desktop</span></div>
      <input ref={input} type="file" multiple hidden onChange={event => void openFiles(event.target.files)} />
      <button className="open-code-files" onClick={() => input.current?.click()}><FolderOpen size={16} /> Open text files</button>
      <div className="code-file-tabs" aria-label="Open files">
        {files.map(file => <button key={file.id} aria-pressed={file.id === active.id}
          onClick={() => setActiveId(file.id)}>{file.name}</button>)}
      </div>
      <label>File name<input value={active.name} onChange={event => update({ name: event.target.value })} /></label>
      <label>Code<textarea spellCheck={false} value={active.text} onChange={event => update({ text: event.target.value })} placeholder="Write or paste code here…" /></label>
      <div className="work-editor-actions">
        <button onClick={download} disabled={!active.text}><Download size={15} /> Export file</button>
        <button disabled={!active.text} onClick={() => onDiscuss(`Help me review this code from ${active.name}:\n\n\`\`\`\n${active.text}\n\`\`\``)}><MessageSquare size={15} /> Discuss in chat</button>
      </div>
      <small>{active.text.split("\n").length} lines · Export edits to save a file. Imported files are held in this session.</small>
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
