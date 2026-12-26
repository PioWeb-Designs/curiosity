"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Atom, Bell, Bookmark, Home, MessagesSquare, MoreHorizontal, Plus, Search, Settings, Sparkles, User, Users, X,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Item = { href: string; label: string; Icon: LucideIcon };

const links: Item[] = [
  { href: "/feed", label: "Home", Icon: Home },
  { href: "/explore", label: "Explore", Icon: Search },
  { href: "/communities", label: "Communities", Icon: Users },
  { href: "/messages", label: "Messages", Icon: MessagesSquare },
  { href: "/notifications", label: "Notifications", Icon: Bell },
  { href: "/saved", label: "Saved", Icon: Bookmark },
  { href: "/profile", label: "My Profile", Icon: User },
  { href: "/ask", label: "Ask AI", Icon: Sparkles },
  { href: "/settings", label: "Settings", Icon: Settings },
];

const mobileMain = ["/feed", "/explore", "/messages", "/notifications"];
const mainItems = mobileMain.map((href) => links.find((l) => l.href === href) as Item);
const moreItems = links.filter((l) => !mobileMain.includes(l.href));

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
      {count > 9 ? "9+" : count}
    </span>
  );
}

export default function Sidebar() {
  const path = usePathname();
  const [unread, setUnread] = useState({ notifications: 0, messages: 0 });
  const [alert, setAlert] = useState<"notifications" | "messages" | null>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    setMore(false);
  }, [path]);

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

  const counts: Record<string, number> = {
    "/notifications": unread.notifications,
    "/messages": unread.messages,
  };
  const label = (item: Item) =>
    counts[item.href] > 0 ? `${item.label}, ${counts[item.href]} unread` : item.label;
  const moreActive = moreItems.some((l) => l.href === path);

  return (
    <>
      {/* Computer: left sidebar */}
      <aside className="hidden md:sticky md:top-0 md:block md:h-screen md:w-56 md:border-r md:bg-white md:p-4">
        <Link href="/feed" className="mb-6 flex items-center gap-2 text-2xl font-extrabold">
          <Atom className="text-blue-600" /> Curiosity
        </Link>
        <nav className="flex flex-col gap-1">
          {links.map((item) => (
            <Link key={item.href} href={item.href} aria-label={label(item)}
              className={`flex items-center gap-3 rounded-lg p-2.5 text-sm font-semibold ${path === item.href ? "bg-blue-50 text-blue-600" : "hover:bg-slate-50"}`}>
              <span className="relative">
                <item.Icon size={20} />
                <Badge count={counts[item.href] ?? 0} />
              </span>
              {item.label}
            </Link>
          ))}
          <Link href="/create" aria-label="Create"
            className="mt-4 flex items-center justify-center gap-2 rounded-full bg-blue-600 p-2.5 font-semibold text-white">
            <Plus size={20} /> Create
          </Link>
        </nav>
      </aside>

      {/* Phone: bottom bar with five items */}
      <div className="md:hidden">
        {more && (
          <div className="fixed inset-x-0 bottom-0 z-20" onClick={() => setMore(false)}>
            <div className="absolute inset-0 bg-black/30" />
            <div className="absolute inset-x-0 bottom-16 mx-3 mb-[env(safe-area-inset-bottom,0px)] rounded-2xl border bg-white p-3 shadow-lg"
              onClick={(e) => e.stopPropagation()}>
              <div className="mb-2 flex items-center justify-between px-1">
                <p className="font-bold">More</p>
                <button onClick={() => setMore(false)} aria-label="Close menu"><X size={20} /></button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {moreItems.map((item) => (
                  <Link key={item.href} href={item.href}
                    className={`flex flex-col items-center gap-1 rounded-xl p-3 text-xs font-semibold ${path === item.href ? "bg-blue-50 text-blue-600" : "hover:bg-slate-50"}`}>
                    <item.Icon size={22} /> {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t bg-white px-1 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))]">
          {mainItems.slice(0, 2).map((item) => (
            <Link key={item.href} href={item.href} aria-label={label(item)}
              className={`flex min-w-14 flex-col items-center gap-0.5 rounded-lg p-1 text-[11px] font-semibold ${path === item.href ? "text-blue-600" : "text-slate-600"}`}>
              <span className="relative"><item.Icon size={22} /><Badge count={counts[item.href] ?? 0} /></span>
              {item.label}
            </Link>
          ))}
          <Link href="/create" aria-label="Create a post"
            className="-mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg">
            <Plus size={28} />
          </Link>
          {mainItems.slice(2).map((item) => (
            <Link key={item.href} href={item.href} aria-label={label(item)}
              className={`flex min-w-14 flex-col items-center gap-0.5 rounded-lg p-1 text-[11px] font-semibold ${path === item.href ? "text-blue-600" : "text-slate-600"}`}>
              <span className="relative"><item.Icon size={22} /><Badge count={counts[item.href] ?? 0} /></span>
              {item.label}
            </Link>
          ))}
          <button onClick={() => setMore(!more)} aria-label="More" aria-expanded={more}
            className={`flex min-w-14 flex-col items-center gap-0.5 rounded-lg p-1 text-[11px] font-semibold ${moreActive || more ? "text-blue-600" : "text-slate-600"}`}>
            <MoreHorizontal size={22} />
            More
          </button>
        </nav>
      </div>

      {alert && (
        <Link href={`/${alert}`} onClick={() => setAlert(null)} role="status"
          className="fixed right-4 top-4 z-50 flex items-center gap-3 rounded-xl border bg-white p-4 text-sm font-semibold text-slate-900 shadow-lg">
          {alert === "messages" ? <MessagesSquare size={20} className="text-blue-600" /> : <Bell size={20} className="text-blue-600" />}
          You have a new {alert === "messages" ? "message" : "notification"}
        </Link>
      )}
    </>
  );
}