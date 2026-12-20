import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-6 py-12">
      <Link href="/" className="text-sm font-semibold text-blue-600">Back to Curiosity</Link>
      <h1 className="text-3xl font-extrabold">About Curiosity</h1>
      <p>
        Curiosity is a community for curious minds. Ask questions, run experiments, share discoveries and
        learn from people around the world.
      </p>
      <h2 className="pt-2 text-xl font-bold">What you can do here</h2>
      <p>
        Post quick discoveries and questions, or publish a full experiment report with your method, results and
        lessons. Follow people, join communities, save posts you want to keep, and chat with other members.
      </p>
      <h2 className="pt-2 text-xl font-bold">Who runs it</h2>
      <p>Curiosity is built and operated by Emmanuel Dan Ikor.</p>
      <h2 className="pt-2 text-xl font-bold">Get in touch</h2>
      <p>
        Questions or ideas? Email{" "}
        <a className="font-semibold text-blue-600 underline" href="mailto:ikordanielemmanuel@gmail.com">
          ikordanielemmanuel@gmail.com
        </a>.
      </p>
      <p className="pt-4 text-sm text-slate-500">
        <Link href="/auth/terms" className="underline">Terms of Service</Link> |{" "}
        <Link href="/auth/privacy" className="underline">Privacy Policy</Link>
      </p>
    </main>
  );
}