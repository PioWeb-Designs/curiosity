"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { publicImage } from "@/components/Avatar";
import { createClient } from "@/lib/supabase/client";

type Person = { id: string; full_name: string | null; username: string; avatar_path: string | null };
type Reaction = { user_id: string; emoji: string };
type Message = {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
  reply_to: string | null;
  sender: Person;
  recipient: Person;
  message_reactions: Reaction[];
};

const emojis = ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F62E}", "\u{1F622}", "\u{1F64F}"];

function Face({ person, size = "h-12 w-12" }: { person: Person; size?: string }) {
  const url = publicImage(person.avatar_path);
  const name = person.full_name || person.username;
  if (url) return <img src={url} alt="" className={`${size} shrink-0 rounded-full object-cover`} />;
  return (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700`}>
      {name[0].toUpperCase()}
    </span>
  );
}

function shortTime(iso: string) {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

function MessagesContent() {
  const to = useSearchParams().get("to");
  const [me, setMe] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [active, setActive] = useState<Person | null>(null);
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(true);
  const [selected, setSelected] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [confirming, setConfirming] = useState("");
  const [notice, setNotice] = useState("");
  const [contacts, setContacts] = useState<Person[]>([]);

  useEffect(() => {
    if (!to || !me) return;
    createClient()
      .from("profiles")
      .select("id, full_name, username, avatar_path")
      .eq("username", to)
      .maybeSingle()
      .then(({ data }) => {
        if (data && data.id !== me) open(data);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, me]);

  const load = useCallback(async () => {
    const { data, error } = await createClient()
      .from("messages")
      .select(`id, sender_id, recipient_id, body, created_at, read_at, reply_to,
        sender:profiles!messages_sender_id_fkey(id, full_name, username, avatar_path),
        recipient:profiles!messages_recipient_id_fkey(id, full_name, username, avatar_path),
        message_reactions(user_id, emoji)`)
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
      supabase
        .from("follows")
        .select("person:profiles!follows_followee_id_fkey(id, full_name, username, avatar_path)")
        .eq("follower_id", user.id)
        .then(({ data }) =>
          setContacts(((data ?? []) as unknown as { person: Person }[]).map((r) => r.person))
        );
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
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "messages" }, () => load())
        .on("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, () => load())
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
      .select("id, full_name, username, avatar_path")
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
      .insert({ recipient_id: active.id, body: text.trim(), reply_to: replyTo?.id ?? null });
    if (error) {
      return setError(error.code === "42501" ? "This person is not accepting messages from you." : error.message);
    }
    setText("");
    setError("");
    setReplyTo(null);
    load();
  }

  async function react(m: Message, emoji: string) {
    const table = createClient().from("message_reactions");
    const mine = m.message_reactions.find((r) => r.user_id === me);
    const { error } = !mine
      ? await table.insert({ message_id: m.id, emoji })
      : mine.emoji === emoji
        ? await table.delete().eq("message_id", m.id).eq("user_id", me)
        : await table.update({ emoji }).eq("message_id", m.id).eq("user_id", me);
    if (error) return setError(error.message);
    setSelected("");
    load();
  }

  async function copy(m: Message) {
    try {
      await navigator.clipboard.writeText(m.body);
      setNotice("Copied.");
    } catch {
      setNotice("Could not copy.");
    }
    setSelected("");
  }

  async function remove(m: Message) {
    const { error } = await createClient().from("messages").delete().eq("id", m.id);
    if (error) return setError(error.message);
    setConfirming("");
    setSelected("");
    load();
  }

  const other = (m: Message) => (m.sender_id === me ? m.recipient : m.sender);

  const chats = new Map<string, { person: Person; last: string; time: string; unread: number }>();
  [...messages].reverse().forEach((m) => {
    const person = other(m);
    if (!chats.has(person.id)) {
      chats.set(person.id, { person, last: (m.sender_id === me ? "You: " : "") + m.body, time: m.created_at, unread: 0 });
    }
  });
  messages.forEach((m) => {
    if (m.recipient_id === me && !m.read_at) {
      const chat = chats.get(m.sender_id);
      if (chat) chat.unread += 1;
    }
  });
  const thread = active ? messages.filter((m) => other(m).id === active.id) : [];

  function open(person: Person) {
    setActive(person);
    setQuery("");
    setPeople([]);
    setText("");
    setSelected("");
    setReplyTo(null);
    setError("");
    setNotice("");
  }

  function row(person: Person, detail: string, time?: string, unread = 0) {
    return (
      <button key={person.id} onClick={() => open(person)}
        className={`flex w-full items-center gap-3 px-4 py-3 text-left ${active?.id === person.id ? "bg-blue-50" : "hover:bg-slate-50"}`}>
        <Face person={person} />
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-sm ${unread ? "font-extrabold" : "font-semibold"}`}>
            {person.full_name || "New member"}
          </span>
          <span className={`block truncate text-xs ${unread ? "font-semibold text-slate-900" : "text-slate-500"}`}>{detail}</span>
        </span>
        {time && <span className="text-[11px] text-slate-500">{shortTime(time)}</span>}
        {unread > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[11px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
    );
  }

  const status = (error || notice) && (
    <p role={error ? "alert" : "status"} className={`px-4 py-1 text-sm ${error ? "text-red-600" : "text-blue-700"}`}>
      {error || notice}
    </p>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <div className="overflow-hidden rounded-xl border bg-white md:grid md:h-[80vh] md:grid-cols-[320px_1fr]">
        {/* Chat list */}
        <aside className={`${active ? "hidden md:block" : "block"} overflow-y-auto border-slate-200 md:min-h-0 md:border-r`}>
          <div className="p-4">
            <h1 className="mb-3 text-2xl font-extrabold">Messages</h1>
            <input value={query} onChange={(e) => findPeople(e.target.value)} aria-label="Find a person"
              placeholder="Search people" className="w-full rounded-full border bg-slate-50 px-4 py-2 text-sm" />
          </div>
          {!active && status}

          {query ? (
            people.map((p) => row(p, `@${p.username}`))
          ) : (
            <>
              {contacts.length > 0 && (
                <div className="flex gap-4 overflow-x-auto px-4 pb-3">
                  {contacts.map((c) => (
                    <button key={c.id} onClick={() => open(c)} className="flex w-16 shrink-0 flex-col items-center gap-1">
                      <Face person={c} size="h-14 w-14" />
                      <span className="w-full truncate text-center text-xs">{(c.full_name || c.username).split(" ")[0]}</span>
                    </button>
                  ))}
                </div>
              )}
              {[...chats.values()].map((c) => row(c.person, c.last, c.time, c.unread))}
              {chats.size === 0 && (
                <p className="px-4 py-6 text-sm text-slate-500">No chats yet. Search for someone to say hello.</p>
              )}
            </>
          )}
        </aside>

        {/* Conversation: full screen on phones */}
        <section className={`${active ? "fixed inset-0 z-40 flex flex-col bg-white md:static md:z-auto" : "hidden md:flex"} min-w-0 flex-col md:min-h-0`}>
          {active ? (
            <>
              <header className="flex items-center gap-3 border-b px-3 py-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] md:pt-3">
                <button onClick={() => setActive(null)} aria-label="Back to chats" className="rounded-full p-2 hover:bg-slate-100 md:hidden">
                  <ArrowLeft size={22} />
                </button>
                <Link href={`/u/${active.username}`} className="flex min-w-0 items-center gap-3">
                  <Face person={active} size="h-10 w-10" />
                  <span className="truncate font-bold">{active.full_name || active.username}</span>
                </Link>
              </header>

              <div className="flex flex-1 flex-col-reverse overflow-y-auto p-4">
                <div className="space-y-3">
                  {thread.map((m) => {
                    const mine = m.sender_id === me;
                    const quoted = m.reply_to ? messages.find((x) => x.id === m.reply_to) : undefined;
                    const counts = new Map<string, number>();
                    m.message_reactions.forEach((r) => counts.set(r.emoji, (counts.get(r.emoji) ?? 0) + 1));
                    return (
                      <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                        <button type="button" aria-expanded={selected === m.id}
                          onClick={() => { setSelected(selected === m.id ? "" : m.id); setConfirming(""); setNotice(""); }}
                          className={`w-fit max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-left text-sm ${mine ? "bg-blue-600 text-white" : "bg-slate-100"}`}>
                          {quoted && (
                            <span className="mb-1 block border-l-2 border-current pl-2 text-xs opacity-80">
                              {quoted.body.slice(0, 80)}
                            </span>
                          )}
                          {m.body}
                        </button>

                        {counts.size > 0 && (
                          <span className="mt-1 flex gap-1 text-xs">
                            {[...counts.entries()].map(([emoji, n]) => (
                              <span key={emoji} className="rounded-full border bg-white px-2 py-0.5">{emoji} {n}</span>
                            ))}
                          </span>
                        )}

                        {selected === m.id && (
                          <div className="mt-1 flex max-w-full flex-wrap items-center gap-1 rounded-xl border bg-white p-1 text-sm shadow">
                            {emojis.map((emoji) => (
                              <button key={emoji} onClick={() => react(m, emoji)} aria-label={`React ${emoji}`}
                                className="rounded px-1.5 py-1 hover:bg-slate-100">{emoji}</button>
                            ))}
                            <button onClick={() => { setReplyTo(m); setSelected(""); }} className="rounded px-2 py-1 font-semibold hover:bg-slate-100">Reply</button>
                            <button onClick={() => copy(m)} className="rounded px-2 py-1 font-semibold hover:bg-slate-100">Copy</button>
                            {mine && (confirming === m.id ? (
                              <button onClick={() => remove(m)} className="rounded px-2 py-1 font-semibold text-red-600">Yes, delete</button>
                            ) : (
                              <button onClick={() => setConfirming(m.id)} className="rounded px-2 py-1 font-semibold text-red-600">Delete</button>
                            ))}
                          </div>
                        )}

                        {mine && (
                          <p className="mt-1 text-right text-[11px] text-slate-500">
                            {m.read_at ? "\u2713\u2713 Seen" : "\u2713 Sent"}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {status}
              {replyTo && (
                <div className="flex items-center justify-between gap-2 border-t bg-slate-50 px-4 py-2 text-xs">
                  <span className="min-w-0 truncate">Replying to: {replyTo.body}</span>
                  <button onClick={() => setReplyTo(null)} aria-label="Cancel reply" className="font-semibold">Cancel</button>
                </div>
              )}
              <form onSubmit={send} className="flex gap-2 border-t p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
                <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000}
                  aria-label="Message" placeholder="Message"
                  className="min-w-0 flex-1 rounded-full border bg-slate-50 px-4 py-2 text-sm" />
                <button className="rounded-full bg-blue-600 px-5 text-sm font-semibold text-white">Send</button>
              </form>
            </>
          ) : (
            <p className="m-auto p-6 text-slate-500">Select a chat or search for someone to start.</p>
          )}
        </section>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <MessagesContent />
    </Suspense>
  );
}