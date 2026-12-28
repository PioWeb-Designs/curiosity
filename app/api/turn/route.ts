import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type IceServer = { urls: string | string[]; username?: string; credential?: string };

// Browsers block port 53, so we leave those addresses out.
const usable = (url: string) => !/:53(\?|$)/.test(url);

function clean(list: IceServer[]) {
  return list
    .map((server) => ({
      ...server,
      urls: (Array.isArray(server.urls) ? server.urls : [server.urls]).filter(usable),
    }))
    .filter((server) => server.urls.length > 0);
}

async function fromMetered(): Promise<IceServer[] | null> {
  const domain = (process.env.METERED_DOMAIN ?? "").replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const apiKey = process.env.METERED_API_KEY;
  if (!apiKey || !/^[a-z0-9-]+\.metered\.live$/i.test(domain)) return null;
  const res = await fetch(`https://${domain}/api/v1/turn/credentials?apiKey=${encodeURIComponent(apiKey)}`, {
    cache: "no-store",
  });
  if (!res.ok) return null;
  const list = await res.json();
  return Array.isArray(list) ? clean(list as IceServer[]) : null;
}

async function fromCloudflare(): Promise<IceServer[] | null> {
  const keyId = process.env.TURN_KEY_ID;
  const token = process.env.TURN_KEY_API_TOKEN;
  if (!keyId || !token) return null;
  const res = await fetch(
    `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(keyId)}/credentials/generate-ice-servers`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ttl: 3600 }),
      cache: "no-store",
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  const list = (Array.isArray(data.iceServers) ? data.iceServers : [data.iceServers]) as IceServer[];
  return clean(list);
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });

  const stun: IceServer[] = [{ urls: "stun:stun.cloudflare.com:3478" }];

  for (const source of [fromMetered, fromCloudflare]) {
    try {
      const servers = await source();
      if (servers && servers.length > 0) return NextResponse.json({ iceServers: servers, relay: true });
    } catch {
      // try the next option
    }
  }
  return NextResponse.json({ iceServers: stun, relay: false });
}