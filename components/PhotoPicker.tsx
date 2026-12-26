"use client";

import { useEffect, useState } from "react";
import { ImagePlus, X } from "lucide-react";

type Props = { file: File | null; onChange: (file: File | null) => void; video?: boolean };

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const videoTypes = ["video/mp4", "video/webm", "video/quicktime"];
const MAX_IMAGE = 5 * 1024 * 1024;
const MAX_VIDEO = 25 * 1024 * 1024;

export default function PhotoPicker({ file, onChange, video = false }: Props) {
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const accepted = video ? [...imageTypes, ...videoTypes] : imageTypes;

  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function choose(next?: File) {
    if (!next) return;
    if (!accepted.includes(next.type)) {
      return setError(video ? "Choose a photo or a short MP4, WebM or MOV video." : "Choose a JPG, PNG or WebP photo.");
    }
    const isVideo = videoTypes.includes(next.type);
    if (next.size > (isVideo ? MAX_VIDEO : MAX_IMAGE)) {
      return setError(isVideo ? "The video must be 25 MB or smaller." : "The photo must be 5 MB or smaller.");
    }
    setError("");
    onChange(next);
  }

  return (
    <div className="mt-3">
      {file && preview ? (
        <div className="relative overflow-hidden rounded-xl border bg-slate-100">
          {file.type.startsWith("video/") ? (
            <video src={preview} controls playsInline className="max-h-96 w-full bg-black" />
          ) : (
            <img src={preview} alt="Preview of your photo" className="max-h-96 w-full object-contain" />
          )}
          <button type="button" onClick={() => onChange(null)} aria-label="Remove"
            className="absolute right-2 top-2 rounded-full bg-black/70 p-2 text-white">
            <X size={18} />
          </button>
        </div>
      ) : (
        <label className="flex w-fit cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-slate-50 focus-within:ring-2 focus-within:ring-blue-600">
          <ImagePlus size={20} className="text-green-600" />
          {video ? "Photo/video" : "Add photo"}
          <input type="file" accept={accepted.join(",")} className="sr-only"
            onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}