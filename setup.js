const fs = require("fs");
const path = require("path");

const pages = ["feed", "explore", "create", "post/[id]", "profile",
  "communities", "messages", "notifications", "saved", "settings"];

const files = [
  "app/auth/sign-up/page.tsx",
  "app/(main)/layout.tsx",
  ...pages.map((p) => `app/(main)/${p}/page.tsx`),
  "components/Sidebar.tsx",
  "components/PostCard.tsx",
  "lib/sample-data.ts",
];

for (const file of files) {
  if (fs.existsSync(file)) continue; // never overwrites your work
  fs.mkdirSync(path.dirname(file), { recursive: true });

  let code = "export default function Placeholder() {\n  return <p>Coming soon</p>;\n}\n";
  if (file.endsWith("layout.tsx"))
    code = "export default function Layout({ children }: { children: React.ReactNode }) {\n  return <>{children}</>;\n}\n";
  if (file.endsWith(".ts")) code = "export const posts = [];\n";

  fs.writeFileSync(file, code);
  console.log("Created", file);
}