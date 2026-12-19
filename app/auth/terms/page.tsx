import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-6 py-12">
      <Link href="/" className="text-sm font-semibold text-blue-600">Back to Curiosity</Link>
      <h1 className="text-3xl font-extrabold">Terms of Service</h1>
      <p className="text-sm text-slate-500">Last updated: December 2026</p>
      <p>Curiosity is operated by Emmanuel Dan Ikor.</p>
      <h2 className="pt-2 text-xl font-bold">1. Who can use Curiosity</h2>
      <p>You must be 18 years or older to create an account. You are responsible for your account and your password.</p>
      <h2 className="pt-2 text-xl font-bold">2. Your content</h2>
      <p>You own what you post. By posting, you allow Curiosity to display it to the people you choose, such as the public or only yourself. Only post content you have the right to share.</p>
      <h2 className="pt-2 text-xl font-bold">3. What is not allowed</h2>
      <p>Do not post spam, harassment, hate, threats, nudity, graphic violence, illegal content, or false information meant to harm others. Do not impersonate people or misuse the service.</p>
      <h2 className="pt-2 text-xl font-bold">4. Reports and removal</h2>
      <p>Users can report posts. We may remove content or suspend accounts that break these terms.</p>
      <h2 className="pt-2 text-xl font-bold">5. Deleting your content</h2>
      <p>You can delete your own posts at any time.</p>
      <h2 className="pt-2 text-xl font-bold">6. No guarantees</h2>
      <p>Curiosity is provided as is. Experiments and advice shared by members are not professional advice, and you try them at your own risk.</p>
      <h2 className="pt-2 text-xl font-bold">7. Contact</h2>
      <p>Questions? Email ikordanielemmanuel@gmail.com.</p>
    </main>
  );
}
