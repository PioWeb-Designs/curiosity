import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-6 py-12">
      <Link href="/" className="text-sm font-semibold text-blue-600">Back to Curiosity</Link>
      <h1 className="text-3xl font-extrabold">Privacy Policy</h1>
      <p className="text-sm text-slate-500">Last updated: December 2026</p>
      <p>Curiosity is operated by Emmanuel Dan Ikor.</p>
      <h2 className="pt-2 text-xl font-bold">What we collect</h2>
      <p>Your name, email address, username and bio, and the posts, photos, comments, likes, saves, reports and messages you create while using Curiosity.</p>
      <h2 className="pt-2 text-xl font-bold">How we use it</h2>
      <p>To run your account, show your posts to the people you choose, deliver messages and notifications, and keep the community safe. We do not sell your data.</p>
      <h2 className="pt-2 text-xl font-bold">Who can see what</h2>
      <p>Public posts, photos and your profile can be seen by anyone. Photos can be opened by anyone who has the direct link, even if the post is set to Only me. Messages are visible only to the sender and the recipient.</p>
      <h2 className="pt-2 text-xl font-bold">Services we use</h2>
      <p>We use Supabase to store data and Vercel to host the website. They process data on our behalf.</p>
      <h2 className="pt-2 text-xl font-bold">Your choices</h2>
      <p>You can edit your profile and delete your posts at any time. To delete your account and data, email ikordanielemmanuel@gmail.com.</p>
      <h2 className="pt-2 text-xl font-bold">Contact</h2>
      <p>Email ikordanielemmanuel@gmail.com with any privacy question.</p>
    </main>
  );
}
