import { useRef, useState } from "react";
import { Code2, Download, FolderOpen, MessageSquare, Plus, SquarePen } from "lucide-react";

type Draft = { id: string; name: string; text: string };
type Task = { id: string; title: string; prompt: string; files: Draft[]; activeFile: string };
const storageKey = "calyx-work-tasks-v1";
const makeTask = (): Task => {
  const file = { id: crypto.randomUUID(), name: "workspace.ts", text: "" };
  return { id: crypto.randomUUID(), title: "New task", prompt: "", files: [file], activeFile: file.id };
};

export function CodeWorkspace({ onDiscuss }: { onDiscuss: (prompt: string) => void }) {
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null") as Task[] | null;
      if (Array.isArray(saved) && saved.length && saved.every(t => t.id && t.files?.length)) return saved;
    } catch { /* Start a new workspace if saved data is unavailable. */ }
    const task = makeTask();
    task.files[0].text = localStorage.getItem("calyx-work-draft") || "";
    return [task];
  });
  const [taskId, setTaskId] = useState(tasks[0].id);
  const [notice, setNotice] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const task = tasks.find(item => item.id === taskId) || tasks[0];
  const file = task.files.find(item => item.id === task.activeFile) || task.files[0];
  const save = (next: Task[]) => {
    setTasks(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { setNotice("Storage is full. Export files before leaving this workspace."); }
  };
  const updateTask = (patch: Partial<Task>) =>
    save(tasks.map(item => item.id === task.id ? { ...item, ...patch } : item));
  const updateFile = (patch: Partial<Draft>) =>
    updateTask({ files: task.files.map(item => item.id === file.id ? { ...item, ...patch } : item) });
  const addTask = () => {
    const next = makeTask();
    save([next, ...tasks]);
    setTaskId(next.id);
    setNotice("");
  };
  const addFile = () => {
    const next = { id: crypto.randomUUID(), name: `untitled-${task.files.length + 1}.ts`, text: "" };
    updateTask({ files: [...task.files, next], activeFile: next.id });
  };
  const openFiles = async (selection: FileList | null) => {
    if (!selection?.length) return;
    const selected = Array.from(selection);
    if (selected.some(item => item.size > 1024 * 1024)) {
      setNotice("Choose text files smaller than 1 MB each.");
      if (input.current) input.current.value = "";
      return;
    }
    try {
      const imported = await Promise.all(selected.map(async item => ({
        id: crypto.randomUUID(), name: item.name, text: await item.text(),
      })));
      updateTask({ files: [...task.files, ...imported], activeFile: imported[0].id });
      setNotice("Files imported. Export edits to save a copy.");
    } catch { setNotice("Could not read the selected files."); }
    finally { if (input.current) input.current.value = ""; }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([file.text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name.replace(/[^a-zA-Z0-9._-]/g, "_") || "workspace.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const discuss = () => {
    const context = task.files.filter(item => item.text.trim()).map(item =>
      `File: ${item.name}\n\`\`\`\n${item.text}\n\`\`\``
    ).join("\n\n");
    onDiscuss(`Work task: ${task.prompt.trim() || task.title}\n\n${context}`);
  };
  return (
    <section className="work-studio" aria-label="Coding workspace">
      <aside className="studio-sidebar">
        <div className="studio-brand"><Code2 size={20} /> Work</div>
        <button className="studio-new" onClick={addTask}><Plus size={16} /> New task</button>
        <p className="studio-label">Tasks</p>
        <div className="studio-tasks">
          {tasks.map(item => <button key={item.id} aria-pressed={item.id === task.id}
            onClick={() => { setTaskId(item.id); setNotice(""); }}>
            <SquarePen size={15} /><span>{item.title}</span>
          </button>)}
        </div>
      </aside>
      <div className="studio-main">
        <header className="studio-header">
          <div><p className="studio-label">Coding workspace</p><h1>{task.title}</h1></div>
          <span className="studio-badge">Local draft</span>
        </header>
        <div className="studio-content">
          <section className="studio-task">
            <label>Task name<input value={task.title} onChange={event => updateTask({ title: event.target.value })} /></label>
            <label>What should Calyx help with?<textarea value={task.prompt}
              onChange={event => updateTask({ prompt: event.target.value })}
              placeholder="Describe the change, bug or feature…" rows={3} /></label>
            <button className="studio-primary" onClick={discuss} disabled={!task.prompt.trim()}>
              <MessageSquare size={16} /> Prepare in chat
            </button>
            <small>Review the task and file context in Chat before sending.</small>
          </section>
          <section className="studio-editor">
            <div className="studio-toolbar">
              <strong><Code2 size={16} /> Files</strong>
              <div>
                <input ref={input} type="file" multiple hidden onChange={event => void openFiles(event.target.files)} />
                <button onClick={() => input.current?.click()}><FolderOpen size={15} /> Open</button>
                <button onClick={addFile}><Plus size={15} /> Add</button>
              </div>
            </div>
            <div className="code-file-tabs" aria-label="Open files">
              {task.files.map(item => <button key={item.id} aria-pressed={item.id === file.id}
                onClick={() => updateTask({ activeFile: item.id })}>{item.name}</button>)}
            </div>
            <label className="studio-filename">File name<input value={file.name} onChange={event => updateFile({ name: event.target.value })} /></label>
            <label className="studio-code">Code<textarea spellCheck={false} value={file.text}
              onChange={event => updateFile({ text: event.target.value })} placeholder="Write or paste code here…" /></label>
            <div className="studio-footer"><small>{file.text.split("\n").length} lines</small>
              <button onClick={download} disabled={!file.text}><Download size={15} /> Export</button></div>
          </section>
          {notice && <p role="status">{notice}</p>}
        </div>
      </div>
    </section>
  );
}
