"use client";

import { useState } from "react";
import PhotoPicker from "@/components/PhotoPicker";
import { createClient } from "@/lib/supabase/client";

type Fields = {
  full_name: string;
  username: string;
  bio: string;
  avatar_path: string | null;
  cover_path: string | null;
};
const input = "w-full rounded-lg border bg-white px-3 py-2 text-sm";

export default function EditProfile({ initial }: { initial: Fields }) {
  const [form, setForm] = useState({ full_name: initial.full_name, username: initial.username, bio: initial.bio });
  const [avatar, setAvatar] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  function fail(text: string) {
    setMessage(text);
    setSaving(false);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return fail("Please log in again.");
    const userId = user.id;

    const patch: Record<string, string | null> = { ...form };
    const old: string[] = [];

    async function upload(file: File, kind: string, previous: string | null) {
      const path = `${userId}/${kind}-${crypto.randomUUID()}.${file.type.split("/")[1]}`;
      const { error } = await supabase.storage.from("profile-images").upload(path, file);
      if (error) throw error;
      if (previous) old.push(previous);
      return path;
    }

    try {
      if (avatar) patch.avatar_path = await upload(avatar, "avatar", initial.avatar_path);
      if (cover) patch.cover_path = await upload(cover, "cover", initial.cover_path);
    } catch (err) {
      return fail(err instanceof Error ? err.message : "The upload failed.");
    }

    const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
    if (error) return fail(error.code === "23505" ? "That username is taken." : error.message);
    if (old.length) await supabase.storage.from("profile-images").remove(old);
    window.location.reload();
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="mb-3 block rounded-lg border px-4 py-2 text-sm font-semibold">
        Edit Profile
      </button>
    );
  }

  return (
    <form onSubmit={save} className="mb-4 space-y-3">
      <input required aria-label="Full name" className={input} value={form.full_name}
        onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
      <input required aria-label="Username" pattern="[a-z0-9_]{3,40}" title="3 to 40 lowercase letters, numbers or _"
        className={input} value={form.username}
        onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })} />
      <textarea aria-label="Bio" maxLength={160} placeholder="Short bio" className={input} value={form.bio}
        onChange={(e) => setForm({ ...form, bio: e.target.value })} />
      <div>
        <p className="text-sm font-semibold">Profile photo</p>
        <PhotoPicker file={avatar} onChange={setAvatar} />
      </div>
      <div>
        <p className="text-sm font-semibold">Cover photo</p>
        <PhotoPicker file={cover} onChange={setCover} />
      </div>
      {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
      <div className="flex gap-2">
        <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {saving ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
      </div>
    </form>
  );
}