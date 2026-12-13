/**
 * Waitlyze product tour chapters.
 *
 * One walkthrough covers projects, the builder, forms, sharing, responses,
 * insights, integrations and the workspace. The stage scenes are drawn with
 * product tokens in `tour-stage.jsx`, so the tour always matches the current
 * interface.
 */

export const TOUR_CHAPTERS = [
  {
    id: "overview",
    name: "Projects",
    slides: [
      {
        id: "projects",
        scene: "projects",
        lead: "Projects.",
        title: "Every launch and form in one place.",
        body: "Waitlists and forms share one project table, so you can compare visitors, responses and conversion without switching tools.",
        points: [
          "Filter by Draft, Published or Paused",
          "Start blank, pick a template or import",
          "Duplicates keep a private draft",
        ],
      },
    ],
  },
  {
    id: "builder",
    name: "Builder",
    slides: [
      {
        id: "page-builder",
        scene: "builder",
        lead: "Builder.",
        title: "Shape the page without touching code.",
        body: "Edit blocks, preview exactly what visitors see, and keep every change private until you publish.",
        points: [
          "Autosaved drafts with undo",
          "Desktop and mobile preview",
          "Publish, pause or roll back safely",
        ],
      },
    ],
  },
  {
    id: "forms",
    name: "Forms",
    slides: [
      {
        id: "questions",
        scene: "formBuilder",
        lead: "Forms.",
        title: "Ask the questions that matter.",
        body: "Mix text, choices, files, dates and hidden URL values, then add follow-up logic so people only see what applies to them.",
        points: [
          "Conditional questions and endings",
          "Private file uploads on Pro",
          "Save unfinished responses on Pro",
        ],
      },
    ],
  },
  {
    id: "share",
    name: "Share",
    slides: [
      {
        id: "share",
        scene: "share",
        lead: "Share.",
        title: "Publish once, share anywhere.",
        body: "Send a hosted link, embed the form inline, open it as a pop-up or connect your own domain.",
        points: [
          "Inline, modal, drawer and floating button embeds",
          "Custom domains with automatic SSL",
          "Share cards for email and social",
        ],
      },
    ],
  },
  {
    id: "responses",
    name: "Responses",
    slides: [
      {
        id: "responses",
        scene: "responses",
        lead: "Responses.",
        title: "Read every answer in one table.",
        body: "Search and filter submissions, review files, and export the rows you need without losing the ones you leave out.",
        points: [
          "Filter by status, answer or source",
          "Open each response for the detail view",
          "CSV export of the filtered rows",
        ],
      },
    ],
  },
  {
    id: "insights",
    name: "Insights",
    slides: [
      {
        id: "insights",
        scene: "insights",
        lead: "Insights.",
        title: "See where people stop.",
        body: "Track visits, starts, completion and drop-off per question so you can tighten the form that is losing answers.",
        points: [
          "Completion rate and answer breakdowns",
          "Question-level drop-off",
          "Visits compared with completed responses",
        ],
      },
    ],
  },
  {
    id: "integrations",
    name: "Integrations",
    slides: [
      {
        id: "integrations",
        scene: "integrations",
        lead: "Integrations.",
        title: "Send answers where work happens.",
        body: "Connect Google Sheets, Notion, Slack or Discord, then choose the trigger and the fields each destination receives.",
        points: [
          "Sheets and Notion delivery per project",
          "Team chat alerts for new responses",
          "Webhooks and scoped API keys",
        ],
      },
    ],
  },
  {
    id: "workspace",
    name: "Workspace",
    slides: [
      {
        id: "workspace",
        scene: "workspace",
        lead: "Workspace.",
        title: "Team, billing and audit in one place.",
        body: "Invite teammates with the right role, connect billing once for the workspace and review every sensitive change.",
        points: [
          "Owner, admin and member roles",
          "Team-wide billing and plan limits",
          "Audit log for API keys and settings",
        ],
      },
    ],
  },
];

export const TOUR_SLIDES = TOUR_CHAPTERS.flatMap((chapter, ci) =>
  chapter.slides.map((slide, si) => ({ ...slide, chapter, ci, si })),
);
