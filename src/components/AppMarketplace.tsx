import { useRef, useState } from "react";
import { Blocks, Plus, Search, Upload } from "lucide-react";
import type { Plan } from "../types";

export type AppListing = { id: string; name: string; description: string };
const storageKey = "calyx-marketplace-drafts-v1";

export function readMarketplaceDrafts(): AppListing[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(data) ? data.filter((item): item is AppListing =>
      typeof item?.id === "string" && typeof item?.name === "string" && typeof item?.description === "string"
    ) : [];
  } catch { return []; }
}

export function AppMarketplace({ listings, drafts, onDrafts, plan, connectedNames, onMention, onSettings, onPlans }: {
  listings: AppListing[];
  drafts: AppListing[];
  onDrafts: (drafts: AppListing[]) => void;
  plan: Plan;
  connectedNames: string[];
  onMention: (name: string) => void;
  onSettings: () => void;
  onPlans: () => void;
}) {
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const canUpload = plan === "work" || plan === "unlimited";
  const visible = [...listings, ...drafts].filter(item =>
    `${item.name} ${item.description}`.toLowerCase().includes(query.trim().toLowerCase())
  );
  const upload = async (file?: File) => {
    if (!file || !canUpload) return;
    try {
      if (file.size > 16384) throw new Error("Listing files must be smaller than 16 KB.");
      const data = JSON.parse(await file.text());
      const name = String(data.name || "").trim();
      const description = String(data.description || "").trim();
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      if (!id || name.length > 60 || !description || description.length > 240)
        throw new Error("Use a name up to 60 characters and a description up to 240 characters.");
      if ([...listings, ...drafts].some(item => item.id === id)) throw new Error("That app name already exists.");
      const next = [...drafts, { id, name, description }];
      localStorage.setItem(storageKey, JSON.stringify(next));
      onDrafts(next);
      setNotice("Listing saved as a local draft.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not read the listing.");
    } finally { if (input.current) input.current.value = ""; }
  };
  const removeDraft = (id: string) => {
    const next = drafts.filter(item => item.id !== id);
    localStorage.setItem(storageKey, JSON.stringify(next));
    onDrafts(next);
  };
  return (
    <section className="page marketplace-page">
      <div className="marketplace-heading">
        <div><p className="eyebrow accent">Calyx apps</p><h1>App marketplace</h1>
          <p className="lede">Explore apps and mention them in your conversations.</p></div>
        <button className="primary" onClick={onSettings}><Blocks size={16} /> Connected apps</button>
      </div>
      <div className="marketplace-controls">
        <label><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search apps" /></label>
        {canUpload ? <>
          <input hidden ref={input} type="file" accept=".json,application/json" onChange={e => void upload(e.target.files?.[0])} />
          <button onClick={() => input.current?.click()}><Upload size={16} /> Upload listing</button>
        </> : <button onClick={onPlans}><Plus size={16} /> Unlock uploads</button>}
      </div>
      {notice && <p role="status">{notice}</p>}
      <div className="marketplace-grid">
        {visible.map(item => {
          const draft = drafts.some(d => d.id === item.id);
          const connected = connectedNames.some(name => name.toLowerCase() === item.name.toLowerCase());
          return <article key={item.id} className="marketplace-card">
            <div className="marketplace-icon"><Blocks size={20} /></div>
            <h2>{item.name}</h2><p>{item.description}</p>
            <small>{draft ? "Local draft" : connected ? "Connected" : "Available listing"}</small>
            <div><button onClick={() => onMention(item.id)}>Use @{item.id}</button>
              {draft && canUpload && <button onClick={() => removeDraft(item.id)}>Remove draft</button>}</div>
          </article>;
        })}
        {!visible.length && <p>No apps found.</p>}
      </div>
      {canUpload && <p className="marketplace-note">Upload a JSON listing with a name and description. Drafts stay on this device and don’t connect an app.</p>}
    </section>
  );
}
