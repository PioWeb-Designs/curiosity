export type BlogPost = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  body: string[];
};

// Newest first. To add a post, copy one entry and put it at the top.
// A paragraph starting with "## " becomes a heading.
export const blogPosts: BlogPost[] = [
  {
    slug: "welcome-to-curiosity",
    title: "Welcome to Curiosity",
    date: "21 December 2026",
    summary: "Why I built a home for curious minds, and what you can do here.",
    body: [
      "Hi, I am Emmanuel Dan Ikor, and I built Curiosity.",
      "I wanted a place where asking a question is welcome, where a small home experiment counts as real work, and where people from different countries can learn from each other.",
      "## What you can do here",
      "Share a quick discovery or ask a question. Publish a full experiment report with your method, results and lessons. Follow people whose work you enjoy, join communities, save posts to read later, and message other members.",
      "## What comes next",
      "Curiosity is new, and it will grow with the people who use it. If something is broken or missing, tell me. Your feedback decides what I build next.",
      "Welcome, and stay curious.",
    ],
  },
  {
    slug: "how-to-write-a-great-experiment-report",
    title: "How to write a great experiment report",
    date: "21 December 2026",
    summary: "A simple way to make your experiment easy for others to learn from.",
    body: [
      "A good report lets someone else understand what you did and even repeat it. Here is a simple way to do that on Curiosity.",
      "## Start with the question",
      "Say what you wanted to find out and what you expected to happen. One or two sentences is enough.",
      "## List your materials",
      "Write down everything you used, including amounts. If another person cannot find or measure it, they cannot repeat your experiment.",
      "## Describe the method step by step",
      "Explain what you did in the order you did it. Short steps are easier to follow than long paragraphs.",
      "## Be honest about the results",
      "Report what actually happened, even if it was not what you expected. Surprises and failures teach people a lot.",
      "## Add a photo",
      "A clear picture of your setup or your result makes your report much easier to understand.",
      "## Stay safe",
      "Be careful with anything involving heat, chemicals, electricity or living things. If an experiment could hurt someone, say so clearly and take proper precautions.",
    ],
  },
  {
    slug: "install-curiosity-on-your-phone",
    title: "Install Curiosity on your phone",
    date: "21 December 2026",
    summary: "Add Curiosity to your home screen in a few taps, with no app store needed.",
    body: [
      "Curiosity can be installed straight from your browser, so you get its own icon and a full screen without any app store.",
      "## On Android",
      "Open Curiosity in Chrome. Tap the Install app button on the home page, or open the browser menu and choose Install app or Add to Home screen.",
      "## On iPhone",
      "Open Curiosity in Safari. Tap the Share button, then choose Add to Home Screen.",
      "## On a computer",
      "In Chrome or Edge, click the install icon at the right end of the address bar, or the Install app button on the home page.",
    ],
  },
];