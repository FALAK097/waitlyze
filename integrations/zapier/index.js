const authentication = require("./lib/authentication");
const createSignup = require("./creates/create-signup");
const { createWaitlistsTrigger } = require("./triggers/waitlists");
const { createEventTrigger } = require("./triggers/event");

const App = {
  version: require("./package.json").version,
  platformVersion: require("zapier-platform-core").version,
  authentication,
  beforeRequest: [],
  afterResponse: [],
  triggers: {
    waitlists: createWaitlistsTrigger(),
    new_signup: createEventTrigger({
      key: "new_signup",
      label: "New Signup",
      eventType: "signup.created",
      sampleId: "sample-signup-created",
    }),
    verified_signup: createEventTrigger({
      key: "verified_signup",
      label: "Signup Verified",
      eventType: "signup.verified",
      sampleId: "sample-signup-verified",
    }),
    completed_referral: createEventTrigger({
      key: "completed_referral",
      label: "Completed Referral",
      eventType: "referral.completed",
      sampleId: "sample-referral-completed",
    }),
    milestone_reached: createEventTrigger({
      key: "milestone_reached",
      label: "Milestone Reached",
      eventType: "milestone.reached",
      sampleId: "sample-milestone-reached",
    }),
  },
  creates: {
    create_signup: createSignup,
  },
};

module.exports = App;
