const settings = [
  ["My Account", "Email, phone and password"],
  ["My Profile", "Name, photo and bio"],
  ["Privacy & Visibility", "Who can see your posts"],
  ["Security (2FA)", "Protect your account"],
  ["Notifications", "Choose what alerts you get"],
  ["Messaging", "Who can message you"],
  ["Preferences", "Language and appearance"],
  ["Account Management", "Deactivate or delete your account"],
];

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Settings</h1>
      <ul className="divide-y rounded-xl border bg-white">
        {settings.map(([title, text]) => (
          <li key={title} className="p-4">
            <p className="font-semibold">{title}</p>
            <p className="text-sm text-slate-500">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}