"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PhotoPicker from "@/components/PhotoPicker";
import CommunityPicker from "@/components/CommunityPicker";
import { createClient } from "@/lib/supabase/client";

const sections = [
  "Background & Motivation", "Question / Hypothesis", "Materials & Resources",
  "Methodology", "Experiment Process", "Observations", "Results",
  "Conclusion & Lessons", "References & Attachments",
];

export default function ReportEditor() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [selected, setSelected] = useState(sections.slice(0, 5));
  const [active, setActive] = useState("Methodology");
  const [content, setContent] = useState<Record<string, string>>({});
  const [file, setFile] = useState<File | null>(null);
  const [visibility, setVisibility] = useState("public");

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      supabase.from("profiles").select("default_visibility").eq("id", data.user.id).maybeSingle()
        .then(({ data: row }) => { if (row?.default_visibility) setVisibility(row.default_visibility); });
    });
  }, []);
  const [message, setMessage] = useState("");
  const [topic, setTopic] = useState("");
  const [communityId, setCommunityId] = useState("");
  const [loading, setLoading] = useState(false);

  const filled = sections
    .filter((name) => selected.includes(name) && content[name]?.trim())
    .map((name) => ({ name, text: content[name].trim() }));

  function toggle(name: string) {
    if (selected.includes(name)) {
      setSelected(selected.filter((s) => s !== name));
    } else {
      setSelected([...selected, name]);
      setActive(name);
    }
  }

  function fail(text: string) {
    setMessage(text);
    setLoading(false);
  }

  async function publish() {
    setLoading(true);
    setMessage("");
    const supabase = createClient();
    let image_path: string | null = null;

    if (file) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return fail("Please log in again.");
      image_path = `${user.id}/${crypto.randomUUID()}.${file.type.split("/")[1]}`;
      const { error } = await supabase.storage.from("post-images").upload(image_path, file);
      if (error) return fail(error.message);
    }

    const { error } = await supabase.from("posts").insert({
      type: "Experiment",
      topic: topic || null,
      community_id: communityId || null,
      title: title.trim(),
      body: filled[0].text.slice(0, 5000),
      sections: filled,
      visibility,
      image_path,
    });
    if (error) return fail(error.message);
    router.push("/feed");
    setTitle("");
    setContent({});
    setFile(null);
    setLoading(false);
  }

  return (
    <div className="mt-4 space-y-4">
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} aria-label="Title"
        placeholder="Title, e.g. Building a low-cost water filter" className="w-full rounded-lg border bg-white p-3" />

      <div className="grid gap-4 md:grid-cols-[240px_1fr]">
        <ul className="space-y-1 rounded-lg border p-2 text-sm">
          {sections.map((name) => (
            <li key={name} className={`flex items-center gap-2 rounded p-1.5 ${active === name ? "bg-blue-50" : ""}`}>
              <input type="checkbox" aria-label={`Include ${name}`} checked={selected.includes(name)} onChange={() => toggle(name)} />
              <button type="button" onClick={() => setActive(name)} className="text-left">{name}</button>
            </li>
          ))}
        </ul>

        <div>
          <h2 className="mb-2 font-bold">{active}</h2>
          {selected.includes(active) ? (
            <textarea value={content[active] ?? ""} maxLength={5000} aria-label={active}
              onChange={(e) => setContent({ ...content, [active]: e.target.value })}
              placeholder={`Write your ${active.toLowerCase()}...`}
              className="h-64 w-full rounded-lg border bg-white p-3" />
          ) : (
            <p className="text-sm text-slate-500">Tick this section to include it.</p>
          )}
          <PhotoPicker file={file} onChange={setFile} video />
        </div>
      </div>

      {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
      {(!title.trim() || filled.length === 0) && (
        <p className="text-right text-sm text-slate-500">
          To publish, {!title.trim() && "add a title"}
          {!title.trim() && filled.length === 0 && " and "}
          {filled.length === 0 && "write in at least one ticked section"}.
        </p>
      )}
      <div className="flex justify-end gap-3">
        <CommunityPicker value={communityId} onChange={setCommunityId} />
            <select aria-label="Topic" className="rounded-lg border bg-white p-2 text-sm" value={topic} onChange={(e) => setTopic(e.target.value)}><option value="">No topic</option><option>Science</option><option>Technology</option><option>Nature</option><option>Engineering</option><option>Creativity</option><option>Health</option></select>
            <select aria-label="Who can see this" value={visibility} onChange={(e) => setVisibility(e.target.value)}
          className="rounded-lg border bg-white p-2 text-sm">
          <option value="public">Public</option>
          <option value="private">Only me</option>
        </select>
        <button onClick={publish} disabled={loading || !title.trim() || filled.length === 0}
          className="rounded-lg bg-blue-600 px-6 py-2 font-semibold text-white disabled:opacity-50">
          {loading ? "Publishing..." : "Publish"}
        </button>
      </div>
    </div>
  );
}