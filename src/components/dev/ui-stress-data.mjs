// Plausible values within draftInputSchema and templateSnapshotSchema limits.
export const DATA_STATES = ["demo", "worst", "empty", "one", "1000"];
export const LONG_EMAIL = "bartholomew.fitzgerald@northwind-industries-holdings.example.com";
const names = [
  "Northwind customer research — international enterprise onboarding and accessibility study",
  "Benachrichtigungseinstellungen",
  "نور الهدى عبد الرحمن — استبيان تجربة العملاء",
  "👩🏽‍💻 Product feedback for the next release",
  "J",
  "王秀英的产品反馈",
];

export function stressProjects(state) {
  const count = state === "empty" ? 0 : state === "one" ? 1 : state === "1000" ? 1000 : 6;
  return Array.from({ length: count }, (_, i) => ({
    id: `ui-stress-${i}`,
    name: state === "demo" || state === "one" ? `Project ${i + 1}` : names[i % names.length],
    description:
      state === "worst" && i === 1 ? LONG_EMAIL : i % 2 ? "" : "Customer feedback and early access",
    kind: i % 2 ? "FORM" : "WAITLIST",
    status: ["DRAFT", "PUBLISHED", "PAUSED"][i % 3],
    updatedAt: new Date("2026-12-13T00:00:00Z"),
    _count: {
      impressions: state === "one" ? 1 : state === "worst" ? 1234567 : 80,
      signUps: state === "one" ? 1 : state === "worst" ? 123456 : 12,
    },
  }));
}

export function stressSnapshot(original, state, dark = false) {
  const snapshot = structuredClone(original);
  if (dark)
    Object.assign(snapshot.brand, {
      pageBackground: "#101c18",
      surfaceColor: "#192d24",
      textColor: "#f3faf5",
      mutedColor: "#bbd2c3",
      buttonColor: "#c4ff36",
      buttonTextColor: "#13220c",
      inputBackground: "#192d24",
      inputBorder: "#83a893",
      inputTextColor: "#f3faf5",
    });
  if (state === "demo") return snapshot;
  const fields = snapshot.form.customFields;
  if (state === "empty") snapshot.form.customFields = [];
  else if (state === "one") snapshot.form.customFields = fields.slice(0, 1);
  else {
    fields[0].label =
      "Which of our international enterprise onboarding, research and accessibility services would you like to discuss with your team?";
    fields[0].description = LONG_EMAIL;
    const choice = fields.find((field) => field.options.length);
    if (choice)
      choice.options = [
        "Benachrichtigungseinstellungen",
        "Senior Product Design Engineer, Platform Infrastructure",
        "نور الهدى عبد الرحمن",
        "👩🏽‍💻 Product",
        "Jo",
      ];
    if (state === "1000")
      snapshot.form.customFields = Array.from({ length: 60 }, (_, i) => ({
        ...fields[i % fields.length],
        id: `stress-question-${i}`,
        label: `${i + 1}. ${fields[i % fields.length].label}`,
      }));
    snapshot.form.logicRules = [];
    snapshot.form.welcomeTitle =
      "Help us improve international enterprise onboarding and customer research";
    snapshot.form.welcomeButtonText = "Start the customer research application";
  }
  return snapshot;
}

export function stressInsights(state) {
  const empty = state === "empty";
  const worst = state === "worst" || state === "1000";
  const total = empty ? 0 : state === "one" ? 1 : worst ? 1234567 : 36;
  const answers = Math.min(total, 2500);
  const labels = worst
    ? [
        "Benachrichtigungseinstellungen",
        "Which international enterprise onboarding services would your team like to discuss?",
        LONG_EMAIL,
      ]
    : ["Your role", "Your team", "Anything else?"];
  return {
    funnel: {
      views: total * 2,
      started: total,
      completed: total,
      partial: 0,
      qualified: total,
      disqualified: 0,
    },
    tags: empty
      ? []
      : [
          {
            tag: worst ? "customer-feedback-enterprise-onboarding" : "interested",
            count: answers,
          },
        ],
    questions: empty
      ? []
      : labels.slice(0, state === "one" ? 1 : 3).map((label, i) => ({
          id: `q-${i}`,
          label,
          responseCount: answers,
          ...(i === 0
            ? {
                options: [
                  {
                    label: worst
                      ? "Senior Product Design Engineer, Platform Infrastructure"
                      : "Founder",
                    count: answers,
                    percent: 100,
                  },
                  { label: "Jo", count: 0, percent: 0 },
                ],
              }
            : {}),
        })),
    progress: {
      waitListId: "ui-stress",
      versions: empty
        ? []
        : [
            {
              revision: 1,
              starts: total,
              completed: total,
              drafts: 0,
              pages: labels.map((label, i) => ({
                id: `p-${i}`,
                label,
                reached: total,
                completed: total,
                exits: 0,
              })),
            },
          ],
      collected: total,
      visible: total,
      locked: 0,
      plan: "PRO",
    },
  };
}
