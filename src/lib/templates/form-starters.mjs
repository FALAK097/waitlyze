// Shared starter data keeps the gallery and builder catalog in sync.
const field = (id, label, type = "text", options = {}) => ({ id, label, type, ...options });
export const FORM_STARTERS = [
  {
    id: "form-customer-feedback",
    name: "Customer feedback",
    category: "Forms · Feedback",
    description: "Learn what worked and what to improve.",
    mode: "classic",
    anonymous: true,
    bestFor: ["Customer feedback", "Post-purchase surveys", "Service reviews"],
    questions: [
      field("experience", "How was your experience?", "rating", { required: true, min: 1, max: 5 }),
      field("topic", "What would you like to tell us about?", "select", {
        options: ["Product", "Support", "Getting started", "Something else"],
      }),
      field("feedback", "What could we do better?", "textarea"),
    ],
  },
  {
    id: "form-feature-request",
    name: "Feature request",
    category: "Forms · Product",
    description: "Understand the problem behind a feature idea.",
    mode: "classic",
    anonymous: false,
    bestFor: ["Product teams", "Feature requests", "Customer discovery"],
    questions: [
      field("problem", "What are you trying to do?", "textarea", { required: true }),
      field("idea", "What would make it easier?", "textarea", { required: true }),
      field("impact", "How often does this come up?", "select", {
        options: ["Every day", "Every week", "Occasionally"],
      }),
    ],
  },
  {
    id: "form-bug-report",
    name: "Bug report",
    category: "Forms · Support",
    description: "Collect the steps and details needed to investigate a problem.",
    mode: "classic",
    anonymous: false,
    bestFor: ["Bug reports", "Website support", "Internal issue intake"],
    questions: [
      field("summary", "What went wrong?", "text", { required: true }),
      field("page", "Which page were you on?", "url"),
      field("steps", "How can we reproduce it?", "textarea", { required: true }),
      field("expected", "What did you expect to happen?", "textarea"),
      field("actual", "What happened instead?", "textarea", { required: true }),
    ],
  },
  {
    id: "form-client-intake",
    name: "Client intake",
    category: "Forms · Services",
    description: "Gather the essentials before your first client conversation.",
    mode: "multistep",
    anonymous: false,
    bestFor: ["Agencies", "Consultants", "Project briefs"],
    questions: [
      field("name", "Your name", "text", { required: true, step: 1 }),
      field("company", "Company or project", "text", { step: 1 }),
      field("goals", "What would you like help with?", "textarea", { required: true, step: 2 }),
      field("budget", "Do you have a budget in mind?", "select", {
        step: 2,
        options: [
          "Under $1,000",
          "$1,000–$5,000",
          "$5,000–$10,000",
          "Over $10,000",
          "Let's discuss",
        ],
      }),
      field("start", "Preferred start date", "date", { step: 2, dateLimit: "future" }),
    ],
  },
  {
    id: "form-volunteer-application",
    name: "Volunteer application",
    category: "Forms · Community",
    description: "Match volunteers with the work they want to do.",
    mode: "multistep",
    anonymous: false,
    bestFor: ["Nonprofits", "Community projects", "Volunteer recruitment"],
    questions: [
      field("name", "Your name", "text", { required: true, step: 1 }),
      field("interests", "Where would you like to help?", "multiselect", {
        required: true,
        step: 1,
        options: ["Events", "Community outreach", "Design and content", "Operations"],
      }),
      field("availability", "When are you usually available?", "multiselect", {
        step: 2,
        options: ["Weekday mornings", "Weekday afternoons", "Weekday evenings", "Weekends"],
      }),
      field("experience", "Anything else we should know?", "textarea", { step: 2 }),
    ],
  },
  {
    id: "form-research-survey",
    name: "Research survey",
    category: "Forms · Research",
    description: "Learn how people work and where they get stuck.",
    mode: "conversational",
    anonymous: true,
    bestFor: ["User research", "Workflow discovery", "Product interviews"],
    questions: [
      field("role", "What best describes your role?", "select", {
        required: true,
        options: ["Founder", "Product", "Design", "Engineering", "Marketing", "Something else"],
      }),
      field("workflow", "How do you handle this today?", "textarea", { required: true }),
      field("challenge", "What is the hardest part?", "textarea", { required: true }),
      field("improvement", "What would a better experience look like?", "textarea"),
    ],
  },
  {
    id: "form-beta-feedback",
    name: "Beta tester feedback",
    seoTitle: "Free Beta Tester Feedback Form Template",
    category: "Forms · Product",
    description:
      "Find out what testers tried, where they got stuck and whether they want a follow-up.",
    mode: "classic",
    anonymous: false,
    bestFor: ["Private betas", "Usability testing", "First-session feedback"],
    questions: [
      field("task", "What did you try to do today?", "textarea", { required: true }),
      field("outcome", "How far did you get?", "select", {
        required: true,
        options: ["Finished on my own", "Finished with help", "Could not finish"],
      }),
      field("blocker", "Which step, if any, slowed you down?", "textarea"),
      field("follow-up", "May we email you about this session?", "select", {
        required: true,
        options: ["Yes", "No"],
      }),
    ],
  },
  {
    id: "form-product-market-fit",
    name: "Product-market fit survey",
    seoTitle: "Free Product-Market Fit Survey Template",
    category: "Forms · Research",
    description: "Ask active users what they would miss and what they would use instead.",
    mode: "conversational",
    anonymous: true,
    bestFor: ["Active user research", "Product positioning", "Customer interviews"],
    questions: [
      field("loss", "How would you feel if you could no longer use this product?", "select", {
        required: true,
        options: [
          "Very disappointed",
          "Somewhat disappointed",
          "Not disappointed",
          "I no longer use it",
        ],
      }),
      field("job", "What do you use it for most often?", "textarea", { required: true }),
      field("benefit", "What would you miss most?", "textarea"),
      field("alternative", "What would you use instead?", "textarea"),
    ],
  },
];
