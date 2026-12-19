"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Person = { id: string; full_name: string | null; username: string };
type Message = {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  read_at: string | null;
  sender: Person;
  recipient: Person;
};

export default function MessagesPage() {
  const [me, setMe] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [active, setActive] = useState<Person | null>(null);
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(true);

  const load = useCallback(async () => {
    const { data, error } = await createClient()
      .from("messages")
      .select(`id, sender_id, recipient_id, body, read_at,
        sender:profiles!messages_sender_id_fkey(id, full_name, username),
        recipient:profiles!messages_recipient_id_fkey(id, full_name, username)`)
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) return setError(error.message);
    setMessages((data as unknown as Message[]).reverse());
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let stopped = false;

    async function start() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return setError("Please log in to use messages.");
      if (stopped) return;
      setMe(user.id);
      await load();
      if (stopped) return;
      channel = supabase
        .channel(`chat-${crypto.randomUUID()}`)
        .on("postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `recipient_id=eq.${user.id}` },
          () => load())
        .on("postgres_changes",
          { event: "UPDATE", schema: "public", table: "messages", filter: `sender_id=eq.${user.id}` },
          () => load())
        .subscribe();
    }

    start();
    return () => {
      stopped = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [load]);

  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  // mark the open conversation as read
  useEffect(() => {
    if (!active || !visible) return;
    const unread = messages.some((m) => m.sender_id === active.id && m.recipient_id === me && !m.read_at);
    if (!unread) return;
    createClient()
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .eq("sender_id", active.id)
      .eq("recipient_id", me)
      .is("read_at", null)
      .then(({ error }) => {
        if (error) return setError(error.message);
        load();
      });
  }, [active, visible, messages, me, load]);

  async function findPeople(value: string) {
    setQuery(value);
    const term = value.replace(/[,()%*_"\\]/g, " ").trim();
    if (term.length < 2) return setPeople([]);
    const { data } = await createClient()
      .from("profiles")
      .select("id, full_name, username")
      .or(`username.ilike.%${term}%,full_name.ilike.%${term}%`)
      .neq("id", me)
      .limit(8);
    setPeople(data ?? []);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!active || !text.trim()) return;
    const { error } = await createClient()
      .from("messages")
      .insert({ recipient_id: active.id, body: text.trim() });
    if (error) return setError(error.code === "42501" ? "This person is not accepting messages from you." : error.message);
    setText("");
    setError("");
    load();
  }

  const other = (m: Message) => (m.sender_id === me ? m.recipient : m.sender);

  // newest conversation first
  const chats = new Map<string, { person: Person; last: string }>();
  [...messages].reverse().forEach((m) => {
    const person = other(m);
    if (!chats.has(person.id)) chats.set(person.id, { person, last: m.body });
  });
  const thread = active ? messages.filter((m) => other(m).id === active.id) : [];

  function open(person: Person) {
    setActive(person);
    setQuery("");
    setPeople([]);
    setText("");
  }

  function row(person: Person, detail: string) {
    return (
      <button key={person.id} onClick={() => open(person)}
        className={`block w-full px-4 py-3 text-left ${active?.id === person.id ? "bg-blue-50" : "hover:bg-slate-50"}`}>
        <p className="text-sm font-bold">{person.full_name || "New member"}</p>
        <p className="truncate text-xs text-slate-500">{detail}</p>
      </button>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-2">
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="grid overflow-hidden rounded-xl border bg-white md:h-[80vh] md:grid-cols-[280px_1fr]">
        <aside className="max-h-72 overflow-y-auto border-b md:max-h-none md:min-h-0 md:border-b-0 md:border-r">
          <div className="p-4">
            <h1 className="mb-3 text-xl font-bold">Messages</h1>
            <input value={query} onChange={(e) => findPeople(e.target.value)} aria-label="Find a person"
              placeholder="Find a person..." className="w-full rounded-full border bg-white px-4 py-2 text-sm" />
          </div>
          {query
            ? people.map((p) => row(p, `@${p.username}`))
            : [...chats.values()].map((c) => row(c.person, c.last))}
        </aside>

        <section className="flex h-[60vh] min-w-0 flex-col md:h-auto md:min-h-0">
          {active ? (
            <>
              <h2 className="border-b p-4 font-bold">{active.full_name || active.username}</h2>
              <div className="flex flex-1 flex-col-reverse overflow-y-auto p-4">
                <div className="space-y-3">
                  {thread.map((m) => (
                    <div key={m.id}>
                      <p className={`w-fit max-w-[75%] whitespace-pre-wrap break-words rounded-xl px-4 py-2 text-sm ${m.sender_id === me ? "ml-auto bg-blue-600 text-white" : "bg-slate-100"}`}>
                        {m.body}
                      </p>
                      {m.sender_id === me && (
                        <p className="mt-1 text-right text-[11px] text-slate-500">{m.read_at ? "✓✓ Seen" : "✓ Sent"}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <form onSubmit={send} className="flex gap-2 border-t p-3">
                <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000}
                  aria-label="Message" placeholder="Type a message..."
                  className="min-w-0 flex-1 rounded-full border bg-white px-4 py-2 text-sm" />
                <button className="rounded-full bg-blue-600 px-5 text-sm font-semibold text-white">Send</button>
              </form>
            </>
          ) : (
            <p className="m-auto p-6 text-slate-500">Find a person to start chatting.</p>
          )}
        </section>
      </div>
    </div>
  );
}