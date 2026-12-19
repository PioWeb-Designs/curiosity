"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Prefs = {
  default_visibility: string;
  who_can_message: string;
  notify_likes: boolean;
  notify_comments: boolean;
};

const items = [
  { id: "account", title: "My Account", text: "Email and password", ready: true },
  { id: "profile", title: "My Profile", text: "Name, photo and bio", ready: true },
  { id: "privacy", title: "Privacy & Visibility", text: "Who can see your posts", ready: true },
  { id: "security", title: "Security (2FA)", text: "Protect your account", ready: false },
  { id: "notifications", title: "Notifications", text: "Choose what alerts you get", ready: true },
  { id: "messaging", title: "Messaging", text: "Who can message you", ready: true },
  { id: "preferences", title: "Preferences", text: "Language and appearance", ready: false },
  { id: "manage", title: "Account Management", text: "Log out or delete your account", ready: true },
];

const input = "w-full rounded-lg border bg-white px-3 py-2 text-sm";

export default function SettingsPage() {
  const router = useRouter();
  const [open, setOpen] = useState("");
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      setEmail(user.email ?? "");
      const { data } = await supabase
        .from("profiles")
        .select("default_visibility, who_can_message, notify_likes, notify_comments")
        .eq("id", user.id)
        .maybeSingle();
      if (data) setPrefs(data);
    }
    load();
  }, []);

  async function save(patch: Partial<Prefs>) {
    if (!prefs || !userId) return;
    const { error } = await createClient().from("profiles").update(patch).eq("id", userId);
    if (error) return setMessage(error.message);
    setPrefs({ ...prefs, ...patch });
    setMessage("Saved.");
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) return setMessage("The two passwords do not match.");
    const { error } = await createClient().auth.updateUser({ password });
    if (error) return setMessage(error.message);
    setPassword("");
    setConfirm("");
    setMessage("Password changed.");
  }

  async function logOut() {
    await createClient().auth.signOut();
    router.push("/");
  }

  function panel(id: string) {
    if (id === "account") {
      return (
        <form onSubmit={changePassword} className="space-y-2">
          <p className="text-sm">Email: <b className="break-all">{email || "Not signed in"}</b></p>
          <input type="password" required minLength={8} aria-label="New password" placeholder="New password (8+ characters)"
            className={input} value={password} onChange={(e) => setPassword(e.target.value)} />
          <input type="password" required minLength={8} aria-label="Confirm new password" placeholder="Confirm new password"
            className={input} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Change password</button>
        </form>
      );
    }
    if (id === "profile") {
      return (
        <p className="text-sm">
          Edit your name, username and bio on your{" "}
          <Link href="/profile" className="font-semibold text-blue-600 underline">profile page</Link>.
        </p>
      );
    }
    if (id === "manage") {
      return (
        <div className="space-y-3 text-sm">
          <button onClick={logOut} className="rounded-lg border px-4 py-2 font-semibold">Log out</button>
          <p>
            To delete your account and all your data, email{" "}
            <a className="font-semibold text-blue-600 underline"
              href="mailto:ikordanielemmanuel@gmail.com?subject=Delete my Curiosity account">
              ikordanielemmanuel@gmail.com
            </a>{" "}
            from your account email address.
          </p>
        </div>
      );
    }
    if (!prefs) return <p className="text-sm text-slate-500">Loading...</p>;
    if (id === "privacy") {
      return (
        <label className="block text-sm">
          Who can see my new posts by default
          <select className={`${input} mt-1`} value={prefs.default_visibility}
            onChange={(e) => save({ default_visibility: e.target.value })}>
            <option value="public">Public</option>
            <option value="private">Only me</option>
          </select>
        </label>
      );
    }
    if (id === "notifications") {
      return (
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={prefs.notify_likes} onChange={(e) => save({ notify_likes: e.target.checked })} />
            Tell me when someone likes my post
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={prefs.notify_comments} onChange={(e) => save({ notify_comments: e.target.checked })} />
            Tell me when someone comments on my post
          </label>
        </div>
      );
    }
    return (
      <label className="block text-sm">
        Who can send me messages
        <select className={`${input} mt-1`} value={prefs.who_can_message}
          onChange={(e) => save({ who_can_message: e.target.value })}>
          <option value="everyone">Everyone</option>
          <option value="following">Only people I follow</option>
          <option value="nobody">Nobody</option>
        </select>
      </label>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Settings</h1>
      {message && <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm">{message}</p>}
      <ul className="divide-y rounded-xl border bg-white">
        {items.map((item) => (
          <li key={item.id} className="p-4">
            <button
              disabled={!item.ready}
              aria-expanded={open === item.id}
              onClick={() => { setOpen(open === item.id ? "" : item.id); setMessage(""); }}
              className="flex w-full items-center justify-between text-left disabled:opacity-60"
            >
              <span>
                <span className="block font-semibold">{item.title}</span>
                <span className="block text-sm text-slate-500">{item.text}</span>
              </span>
              {!item.ready && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">Soon</span>}
            </button>
            {open === item.id && <div className="mt-3">{panel(item.id)}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}
