import LiveFeed from "@/components/LiveFeed";

const tabs = ["For You", "Following", "Trending", "Latest"];
const interests = ["Science", "Technology", "Nature", "Engineering", "Creativity", "Health"];
const box = "rounded-xl border bg-white p-4";

export default function FeedPage() {
  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_280px]">
      <section className="space-y-4">
        <input placeholder="Search Curiosity..." className="w-full rounded-full border bg-white px-4 py-2" />
        <div className="flex gap-6 text-sm font-semibold">
          {tabs.map((tab, i) => (
            <button key={tab} className={i === 0 ? "border-b-2 border-blue-600 pb-1 text-blue-600" : "pb-1"}>
              {tab}
            </button>
          ))}
        </div>
        <LiveFeed />
      </section>

      <aside className="space-y-4">
        <div className={box}>
          <h3 className="mb-3 font-bold">Your Interests</h3>
          <div className="flex flex-wrap gap-2">
            {interests.map((item) => (
              <span key={item} className="rounded-full bg-blue-50 px-3 py-1 text-xs">{item}</span>
            ))}
          </div>
        </div>
        <div className={box}>
          <h3 className="font-bold">🏆 Curiosity Challenge</h3>
          <p className="text-sm">Grow something without soil.</p>
        </div>
        <div className={box}>
          <h3 className="font-bold">Suggested Communities</h3>
          <p className="text-sm">Electronics & Engineering · 92K members</p>
        </div>
      </aside>
    </div>
  );
}