"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Fields = { full_name: string; username: string; bio: string };
const input = "w-full rounded-lg border bg-white px-3 py-2 text-sm";

export default function EditProfile({ initial }: { initial: Fields }) {
  const [form, setForm] = useState(initial);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return setMessage("Please log in again.");

    const { error } = await supabase.from("profiles").update(form).eq("id", user.id);
    if (error) {
      return setMessage(error.code === "23505" ? "That username is taken." : error.message);
    }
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
    <form onSubmit={save} className="mb-4 space-y-2">
      <input required aria-label="Full name" className={input} value={form.full_name}
        onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
      <input required aria-label="Username" pattern="[a-z0-9_]{3,40}" title="3 to 40 lowercase letters, numbers or _"
        className={input} value={form.username}
        onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })} />
      <textarea aria-label="Bio" maxLength={160} placeholder="Short bio" className={input} value={form.bio}
        onChange={(e) => setForm({ ...form, bio: e.target.value })} />
      {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
      <div className="flex gap-2">
        <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Save</button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
      </div>
    </form>
  );
}