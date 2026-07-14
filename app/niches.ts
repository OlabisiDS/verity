export interface NicheExample {
  goal: string;
  produces: string;
}

export interface Niche {
  id: string;
  name: string;
  tagline: string;
  emblem: string;
  /** Name of the Lucide icon to render inside the emblem, looked up in app/nicheIcons.tsx. */
  icon: string;
  desc: string;
  examples: NicheExample[];
}

export const NICHES: Niche[] = [
  {
    id: "crypto",
    name: "DeFi & crypto",
    tagline: "Wallets, protocols, token gates",
    emblem: "linear-gradient(135deg,#4f46e5,#8b7bf0)",
    icon: "Wallet",
    desc: "Research pulls the token and protocol specifics, Design maps the user flow, Code drafts the integration, QA stress-tests wallet-disconnect and chain-fallback edge cases, Marketing writes the launch copy.",
    examples: [
      { goal: "Build a portfolio tracker for multiple wallets", produces: "Dashboard spec, wallet-connect code, QA risk review" },
      { goal: "Launch a landing page for a staking protocol", produces: "Landing page code, APY messaging, launch copy" },
      { goal: "Set up a token-gated Discord community", produces: "Role-gate spec, bot config outline, onboarding guide" },
    ],
  },
  {
    id: "ecommerce",
    name: "E-commerce & retail",
    tagline: "Launches, funnels, checkout flows",
    emblem: "linear-gradient(135deg,#16a34a,#4f46e5)",
    icon: "ShoppingCart",
    desc: "Research maps the audience and conversion goal, Design structures the funnel, Code drafts the page, QA checks the checkout logic, Marketing writes copy that matches what actually shipped.",
    examples: [
      { goal: "Launch a landing page for a new product drop", produces: "Page code, hero copy, QA conversion review" },
      { goal: "Set up an abandoned-cart recovery flow", produces: "Flow spec, email copy, QA edge-case review" },
      { goal: "Build a size-recommendation quiz for shoppers", produces: "Quiz logic, UI spec, QA accuracy review" },
    ],
  },
  {
    id: "community",
    name: "Community & social",
    tagline: "Referrals, moderation, onboarding",
    emblem: "linear-gradient(135deg,#d97706,#4f46e5)",
    icon: "Users",
    desc: "Research defines the audience and incentive structure, Design maps the member journey, Code drafts the mechanics, QA catches coordination gaps, Marketing writes the invite copy.",
    examples: [
      { goal: "Set up a referral program that rewards invites", produces: "Reward logic spec, tracking outline, QA abuse review" },
      { goal: "Launch a members-only newsletter signup", produces: "Signup flow code, copy, QA deliverability check" },
      { goal: "Build a moderation bot for a Discord server", produces: "Bot rule spec, command outline, QA edge-case review" },
    ],
  },
  {
    id: "marketing",
    name: "Content & marketing",
    tagline: "Campaigns, calendars, copy tests",
    emblem: "linear-gradient(135deg,#ec4899,#8b7bf0)",
    icon: "Megaphone",
    desc: "Research maps the audience and channel mix, Design structures the campaign, Code drafts any supporting tooling, QA checks for inconsistent claims, Marketing produces the final copy.",
    examples: [
      { goal: "Write a launch announcement campaign", produces: "Campaign outline, copy drafts, QA consistency check" },
      { goal: "Build an SEO content calendar tool", produces: "Calendar tool spec, code, QA workflow review" },
      { goal: "Set up an A/B test for a landing page headline", produces: "Test plan, variant copy, QA validity review" },
    ],
  },
  {
    id: "productivity",
    name: "Productivity tools",
    tagline: "Internal tools, bots, automations",
    emblem: "linear-gradient(135deg,#2f6fed,#16a34a)",
    icon: "Zap",
    desc: "Research maps the workflow being automated, Design structures the tool, Code drafts the implementation, QA checks for missed edge cases, Marketing writes the internal rollout copy.",
    examples: [
      { goal: "Build a Chrome extension that blocks distracting sites", produces: "Extension code, UI spec, QA behavior review" },
      { goal: "Set up a daily standup summary bot", produces: "Bot logic, integration spec, QA reliability review" },
      { goal: "Build a meeting-notes-to-tasks converter", produces: "Parser logic, code, QA accuracy review" },
    ],
  },
  {
    id: "devtools",
    name: "Developer tools",
    tagline: "CLIs, integrations, internal APIs",
    emblem: "linear-gradient(135deg,#14181f,#4f46e5)",
    icon: "Terminal",
    desc: "Research maps the developer workflow, Design structures the interface, Code drafts the implementation, QA checks for broken edge cases, Marketing writes the changelog or announcement.",
    examples: [
      { goal: "Build a CLI tool for deploying to staging", produces: "CLI spec, code, QA edge-case review" },
      { goal: "Set up a webhook relay for two internal services", produces: "Relay spec, code, QA failure-mode review" },
      { goal: "Build a changelog generator from commit history", produces: "Parser logic, code, QA accuracy review" },
    ],
  },
  {
    id: "health",
    name: "Health & wellness",
    tagline: "Trackers, reminders, plans",
    emblem: "linear-gradient(135deg,#16a34a,#d97706)",
    icon: "HeartPulse",
    desc: "Research maps the user's actual routine and constraints, Design structures the experience carefully, Code drafts the implementation, QA checks for misleading claims, Marketing writes responsible copy.",
    examples: [
      { goal: "Build a habit tracker with weekly summaries", produces: "Tracker logic, UI spec, QA data-accuracy review" },
      { goal: "Set up a medication reminder flow", produces: "Reminder spec, code, QA reliability review" },
      { goal: "Build a simple meal-planning tool", produces: "Planning logic, code, QA usefulness review" },
    ],
  },
  {
    id: "education",
    name: "Education & learning",
    tagline: "Courses, quizzes, progress tools",
    emblem: "linear-gradient(135deg,#8b7bf0,#d97706)",
    icon: "GraduationCap",
    desc: "Research maps the learning goal and audience level, Design structures the material, Code drafts the tooling, QA checks for gaps or errors, Marketing writes the course description.",
    examples: [
      { goal: "Build a quiz tool with instant feedback", produces: "Quiz logic, UI spec, QA accuracy review" },
      { goal: "Set up a course progress tracker", produces: "Tracker spec, code, QA data review" },
      { goal: "Build a flashcard app with spaced repetition", produces: "Scheduling logic, code, QA correctness review" },
    ],
  },
  {
    id: "finance",
    name: "Personal finance",
    tagline: "Budgets, trackers, calculators",
    emblem: "linear-gradient(135deg,#16a34a,#2f6fed)",
    icon: "PiggyBank",
    desc: "Research maps the financial goal and constraints, Design structures the tool, Code drafts the calculations, QA checks the math carefully, Marketing writes the plain-language explanation.",
    examples: [
      { goal: "Build a simple budgeting tool with categories", produces: "Budget logic, UI spec, QA calculation review" },
      { goal: "Set up a savings-goal progress tracker", produces: "Tracker spec, code, QA accuracy review" },
      { goal: "Build a loan repayment calculator", produces: "Calculation logic, code, QA math review" },
    ],
  },
  {
    id: "events",
    name: "Events & hospitality",
    tagline: "RSVPs, bookings, check-ins",
    emblem: "linear-gradient(135deg,#d97706,#ec4899)",
    icon: "CalendarCheck",
    desc: "Research maps the event flow and constraints, Design structures the booking experience, Code drafts the implementation, QA checks capacity and edge cases, Marketing writes the invite copy.",
    examples: [
      { goal: "Build an RSVP page with capacity limits", produces: "RSVP logic, UI spec, QA capacity review" },
      { goal: "Set up a simple event check-in flow", produces: "Check-in spec, code, QA reliability review" },
      { goal: "Build a booking calendar for a small venue", produces: "Booking logic, code, QA conflict review" },
    ],
  },
];
