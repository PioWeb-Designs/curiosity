import Link from "next/link";
import { Atom, FlaskConical, GraduationCap, Lightbulb, Users } from "lucide-react";
import InstallButton from "@/components/InstallButton";

const nav = [
  ["Explore", "/explore"],
  ["Communities", "/communities"],
  ["About", "/auth/about"],
  ["Blog", "/auth/blog"],
];
const features = [
  { title: "Discover", Icon: Lightbulb },
  { title: "Experiment", Icon: FlaskConical },
  { title: "Collaborate", Icon: Users },
  { title: "Learn", Icon: GraduationCap },
];

export default function LandingPage() {
  return (
    <main
      className="min-h-screen bg-[#06102b] bg-cover bg-right text-white"
      style={{ backgroundImage: "linear-gradient(90deg, #06102b 25%, rgba(6,16,43,.55) 55%, transparent), url('/hero.jpg')" }}
    >
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5">
        <Link href="/" className="flex items-center gap-2 text-2xl font-extrabold">
          <Atom className="text-[#2f8bff]" size={32} /> Curiosity
        </Link>
        <nav className="hidden gap-8 text-sm md:flex">
          {nav.map(([label, href]) => (
            <Link key={label} href={href} className="hover:text-blue-300">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex gap-2 text-sm font-semibold">
          <Link href="/auth/login" className="rounded-full border border-white/40 px-4 py-2">Log In</Link>
          <Link href="/auth/sign-up" className="rounded-full bg-[#0866f2] px-4 py-2">Sign Up</Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h1 className="max-w-2xl text-5xl font-extrabold leading-tight md:text-7xl">
          A community for <span className="block text-[#a9c8ff]">curious minds</span>
        </h1>
        <p className="mt-5 max-w-md text-lg text-blue-100">
          Ask questions, run experiments, share discoveries and learn from people around the world.
        </p>

        <ul className="mt-10 flex max-w-xl divide-x divide-white/20">
          {features.map(({ title, Icon }) => (
            <li key={title} className="flex flex-1 flex-col items-center gap-2 text-xs font-semibold sm:text-sm">
              <Icon size={28} /> {title}
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap gap-3 font-semibold">
          <Link href="/auth/sign-up" className="rounded-full bg-[#0866f2] px-6 py-3">
            {"Join Curiosity \u2014 It\u2019s Free"}
          </Link>
          <Link href="/explore" className="rounded-full border border-white/50 px-6 py-3">
            Explore as a Visitor
          </Link>
          <InstallButton />
        </div>
      </section>
    </main>
  );
}