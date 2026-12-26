"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PhotoPicker from "@/components/PhotoPicker";
import ReportEditor from "@/components/ReportEditor";
import CommunityPicker from "@/components/CommunityPicker";
import { createClient } from "@/lib/supabase/client";

const tabs = ["Quick Curiosity", "Experiment Report"];
const field = "rounded-lg border bg-white p-2 text-sm";

export default function CreatePage() {
  const router = useRouter();
  const [tab, setTab] = useState(tabs[0]);
  const [body, setBody] = useState("");
  const [type, setType] = useState("Discovery");
  const [visibility, setVisibility] = useState("public");

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      supabase.from("profiles").select("default_visibility").eq("id", data.user.id).maybeSingle()
        .then(({ data: row }) => { if (row?.default_visibility) setVisibility(row.default_visibility); });
    });
  }, []);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [topic, setTopic] = useState("");
  const [communityId, setCommunityId] = useState("");
  const [loading, setLoading] = useState(false);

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

    const { error } = await supabase
      .from("posts")
      .insert({ type, topic: topic || null, community_id: communityId || null, body: body.trim(), visibility, image_path });
    if (error) return fail(error.message);
    router.push("/feed");
    setBody("");
    setFile(null);
    setLoading(false);
  }

  return (
    <div className={`mx-auto rounded-2xl border bg-white p-5 ${tab === tabs[0] ? "max-w-xl" : "max-w-4xl"}`}>
      <h1 className="text-xl font-bold">Create on Curiosity</h1>
      <div className="mt-4 grid grid-cols-2 rounded-lg bg-slate-100 p-1">
        {tabs.map((name) => (
          <button key={name} onClick={() => { setTab(name); setFile(null); }}
            className={`rounded-md py-2 text-sm font-semibold ${tab === name ? "bg-white text-blue-600 shadow" : ""}`}>
            {name}
          </button>
        ))}
      </div>

      {tab === tabs[0] ? (
        <>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000}
            aria-label="Your post" placeholder="Share a discovery, ask a question or describe an experiment..."
            className="mt-4 h-32 w-full resize-none rounded-lg border bg-white p-3" />
          <PhotoPicker file={file} onChange={setFile} video />
          {message && <p role="alert" className="mt-2 text-sm text-red-600">{message}</p>}
          <div className="mt-3 flex flex-wrap justify-end gap-3">
            <select aria-label="Post type" className={field} value={type} onChange={(e) => setType(e.target.value)}>
              <option>Discovery</option>
              <option>Question</option>
              <option>Experiment</option>
            </select>
            <CommunityPicker value={communityId} onChange={setCommunityId} />
            <select aria-label="Topic" className="rounded-lg border bg-white p-2 text-sm" value={topic} onChange={(e) => setTopic(e.target.value)}><option value="">No topic</option><option>Science</option><option>Technology</option><option>Nature</option><option>Engineering</option><option>Creativity</option><option>Health</option></select>
            <select aria-label="Who can see this" className={field} value={visibility} onChange={(e) => setVisibility(e.target.value)}>
              <option value="public">Public</option>
              <option value="private">Only me</option>
            </select>
            <button onClick={publish} disabled={loading || !body.trim()}
              className="rounded-lg bg-blue-600 px-6 py-2 font-semibold text-white disabled:opacity-50">
              {loading ? "Posting..." : "Post"}
            </button>
          </div>
        </>
      ) : (
        <ReportEditor />
      )}
    </div>
  );
}