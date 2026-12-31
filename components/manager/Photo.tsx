"use client";
import { useRef, useState } from "react";
import { uploadPhoto } from "./upload";

/** A button that uploads one or many photos. */
export function PhotoButton({ label, many = false, onDone }: { label: string; many?: boolean; onDone: (urls: string[], names: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function run(files: File[]) {
    setError("");
    const urls: string[] = [];
    const names: string[] = [];
    try {
      for (const [i, file] of files.entries()) {
        setBusy(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : "Uploading…");
        urls.push(await uploadPhoto(file));
        names.push(file.name);
      }
    } catch (e) {
      setError((e as Error).message);
    }
    if (urls.length) onDone(urls, names); // keep the ones that worked
    setBusy("");
  }
  return (
    <span className="m-upload">
      <button type="button" className="m-btn" disabled={!!busy} onClick={() => input.current?.click()}>{busy || label}</button>
      <input ref={input} type="file" accept="image/*" multiple={many} hidden onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) run(f); }} />
      {error && <small className="error" role="alert">{error}</small>}
    </span>
  );
}

export function Photo({ label, value, onChange }: { label: string; value: string; onChange: (url: string) => void }) {
  return (
    <div className="m-photo">
      <span>{label}</span>
      <div>{value ? <img src={value} alt="" /> : <i>No photo</i>}</div>
      <PhotoButton label={value ? "Replace" : "Upload"} onDone={([url]) => onChange(url)} />
      {value && <button type="button" className="text-btn" onClick={() => onChange("")}>Remove</button>}
    </div>
  );
}
