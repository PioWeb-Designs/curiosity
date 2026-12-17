"use client";

import { useEffect, useState } from "react";
import { ImagePlus, X } from "lucide-react";

type Props = { file: File | null; onChange: (file: File | null) => void };
const types = ["image/jpeg", "image/png", "image/webp"];

export default function PhotoPicker({ file, onChange }: Props) {
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function choose(next?: File) {
    if (!next) return;
    if (!types.includes(next.type)) return setError("Use a JPG, PNG or WebP photo.");
    if (next.size > 5 * 1024 * 1024) return setError("The photo must be 5 MB or smaller.");
    setError("");
    onChange(next);
  }

  return (
    <div className="mt-3">
      {file && preview ? (
        <div className="relative overflow-hidden rounded-xl border bg-slate-100">
          <img src={preview} alt="Preview of your photo" className="max-h-96 w-full object-contain" />
          <button type="button" onClick={() => onChange(null)} aria-label="Remove photo"
            className="absolute right-2 top-2 rounded-full bg-black/70 p-2 text-white">
            <X size={18} />
          </button>
        </div>
      ) : (
        <label
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]); }}
          className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed p-8 text-center focus-within:border-blue-600 hover:bg-slate-50 ${
            dragging ? "border-blue-600 bg-blue-50" : "border-slate-200"
          }`}
        >
          <span className="rounded-full bg-blue-50 p-3 text-blue-600"><ImagePlus size={26} /></span>
          <span className="font-semibold">Add photo</span>
          <span className="text-xs text-slate-500">or drag and drop · JPG, PNG, WebP up to 5 MB</span>
          <input type="file" accept={types.join(",")} className="sr-only"
            onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}