import { NextResponse } from "next/server";

const BASE = "https://api.currentsapi.services/v1/latest-news";

type Article = {
  title?: string;
  description?: string;
  url?: string;
  image?: string;
  published?: string;
};

function safeUrl(value?: string) {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}

async function fetchNews(key: string, category: string) {
  const url = new URL(BASE);
  url.searchParams.set("language", "en");
  if (category) url.searchParams.set("category", category);
  const res = await fetch(url, {
    headers: { Authorization: key },
    next: { revalidate: 1800 },
  });
  if (!res.ok) throw new Error(`News service answered ${res.status}`);
  const data = await res.json();
  return (data.news ?? []) as Article[];
}

export async function GET(request: Request) {
  const key = process.env.NEWS_API_KEY;
  if (!key) return NextResponse.json({ error: "News is not set up yet." }, { status: 503 });

  const feed = new URL(request.url).searchParams.get("feed") === "trending" ? "trending" : "latest";
  const categories = feed === "trending" ? ["science", "technology", "health"] : [""];

  try {
    const lists = await Promise.all(categories.map((c) => fetchNews(key, c)));
    const seen = new Set<string>();
    const items = lists
      .flat()
      .map((a) => ({
        title: (a.title ?? "").trim(),
        description: (a.description ?? "").trim().slice(0, 220),
        url: safeUrl(a.url),
        image: safeUrl(a.image),
        published: a.published ?? "",
      }))
      .filter((a) => a.title && a.url && !seen.has(a.url) && seen.add(a.url))
      .sort((a, b) => b.published.localeCompare(a.published))
      .slice(0, 20)
      .map((a) => ({ ...a, source: new URL(a.url).hostname.replace(/^www\./, "") }));

    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ error: "Could not load the news right now." }, { status: 502 });
  }
}