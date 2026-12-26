"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Atom, Bell, Bookmark, Home, Mail, Plus, Search, Settings, Sparkles, User, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const links = [
  { href: "/feed", label: "Home", Icon: Home },
  { href: "/explore", label: "Explore", Icon: Search },
  { href: "/communities", label: "Communities", Icon: Users },
  { href: "/messages", label: "Messages", Icon: Mail },
  { href: "/notifications", label: "Notifications", Icon: Bell },
  { href: "/saved", label: "Saved", Icon: Bookmark },
  { href: "/profile", label: "My Profile", Icon: User },
  { href: "/ask", label: "Ask AI", Icon: Sparkles },
  { href: "/settings", label: "Settings", Icon: Settings },
];

export default function Sidebar() {
  const path = usePathname();
  const [unread, setUnread] = useState({ notifications: 0, messages: 0 });
  const [alert, setAlert] = useState<"notifications" | "messages" | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    async function start() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || stopped) return;
      const me = user.id;

      async function count() {
        const options = { count: "exact" as const, head: true };
        const [n, m] = await Promise.all([
          supabase.from("notifications").select("id", options).is("read_at", null),
          supabase.from("messages").select("id", options).eq("recipient_id", me).is("read_at", null),
        ]);
        if (!stopped) setUnread({ notifications: n.count ?? 0, messages: m.count ?? 0 });
      }

      function pop(kind: "notifications" | "messages") {
        count();
        if (window.location.pathname === `/${kind}`) return;
        setAlert(kind);
        clearTimeout(timer);
        timer = setTimeout(() => setAlert(null), 5000);
      }

      await count();
      if (stopped) return;

      const notes = { schema: "public", table: "notifications", filter: `user_id=eq.${me}` };
      const chats = { schema: "public", table: "messages", filter: `recipient_id=eq.${me}` };
      channel = supabase
        .channel(`alerts-${crypto.randomUUID()}`)
        .on("postgres_changes", { event: "INSERT", ...notes }, () => pop("notifications"))
        .on("postgres_changes", { event: "UPDATE", ...notes }, () => count())
        .on("postgres_changes", { event: "INSERT", ...chats }, () => pop("messages"))
        .on("postgres_changes", { event: "UPDATE", ...chats }, () => count())
        .subscribe();
    }

    start();
    return () => {
      stopped = true;
      clearTimeout(timer);
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  return (
    <aside className="fixed inset-x-0 bottom-0 z-10 border-t bg-white p-2 md:sticky md:top-0 md:h-screen md:w-56 md:border-r md:border-t-0 md:p-4">
      <Link href="/feed" className="mb-6 hidden items-center gap-2 text-2xl font-extrabold md:flex">
        <Atom className="text-blue-600" /> Curiosity
      </Link>
      <nav className="flex justify-between gap-1 overflow-x-auto md:flex-col">
        {links.map(({ href, label, Icon }) => {
          const total = href === "/notifications" ? unread.notifications : href === "/messages" ? unread.messages : 0;
          const badge = total > 0;
          return (
            <Link key={href} href={href}
              aria-label={badge ? `${label}, ${total} unread` : label}
              className={`flex items-center gap-3 rounded-lg p-2.5 text-sm font-semibold ${path === href ? "bg-blue-50 text-blue-600" : "hover:bg-slate-50"}`}>
              <span className="relative">
                <Icon size={20} />
                {badge && (
                  <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                    {total > 9 ? "9+" : total}
                  </span>
                )}
              </span>
              <span className="hidden md:inline">{label}</span>
            </Link>
          );
        })}
        <Link href="/create" aria-label="Create" className="flex items-center justify-center gap-2 rounded-full bg-blue-600 p-2.5 font-semibold text-white md:mt-4">
          <Plus size={20} /> <span className="hidden md:inline">Create</span>
        </Link>
      </nav>

      {alert && (
        <Link href={`/${alert}`} onClick={() => setAlert(null)} role="status"
          className="fixed right-4 top-4 z-50 flex items-center gap-3 rounded-xl border bg-white p-4 text-sm font-semibold text-slate-900 shadow-lg">
          {alert === "messages" ? <Mail size={20} className="text-blue-600" /> : <Bell size={20} className="text-blue-600" />}
          You have a new {alert === "messages" ? "message" : "notification"}
        </Link>
      )}
    </aside>
  );
}