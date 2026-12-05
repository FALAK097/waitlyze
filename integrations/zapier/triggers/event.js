const { apiRequest, unwrap } = require("../lib/api");

function sampleEvent(eventType, id) {
  const base = {
    id,
    type: eventType,
    version: 1,
    occurredAt: "2026-01-01T12:00:00.000Z",
    waitlistId: "sample-waitlist-id",
  };
  if (eventType === "referral.completed") {
    return {
      ...base,
      data: {
        signupId: "sample-referrer-id",
        referredSignupId: "sample-referred-id",
        subscriber: {
          email: "founder@example.com",
          marketingConsent: false,
          referralCode: "SAMPLE123",
        },
      },
    };
  }
  if (eventType === "milestone.reached") {
    return { ...base, data: { count: 100, triggeringSignupId: "sample-signup-id" } };
  }
  return {
    ...base,
    data: {
      signupId: "sample-signup-id",
      subscriber: {
        email: "founder@example.com",
        name: "Sample Founder",
        phone: null,
        marketingConsent: false,
        referralCode: "SAMPLE123",
        points: 0,
        position: 1,
        utmSource: "sample",
      },
    },
  };
}

function createEventTrigger({ key, label, eventType, sampleId }) {
  const sample = sampleEvent(eventType, sampleId);
  return {
    key,
    noun: "Event",
    display: {
      label,
      description: `Triggers when Waitlyze reports ${label.toLowerCase()} for a waitlist.`,
    },
    operation: {
      type: "hook",
      cleanInputData: false,
      inputFields: [
        {
          key: "waitlist_id",
          label: "Waitlist ID",
          type: "string",
          required: true,
          dynamic: "waitlists.id.name",
          helpText: "Choose a published waitlist in your connected workspace.",
        },
      ],
      perform: (_z, bundle) => {
        const event = bundle.cleanedRequest?.content || bundle.cleanedRequest;
        if (
          !event ||
          event.type !== eventType ||
          event.waitlistId !== bundle.inputData.waitlist_id
        ) {
          return [];
        }
        return [event];
      },
      performList: () => [sample],
      performSubscribe: (z, bundle) => {
        const waitlistId = encodeURIComponent(bundle.inputData.waitlist_id);
        return apiRequest(z, bundle, {
          path: `/api/v1/waitlists/${waitlistId}/webhooks`,
          method: "POST",
          body: {
            name: `Zapier: ${label}`,
            url: bundle.targetUrl,
            events: [eventType],
            includeSubscriberData: eventType !== "milestone.reached",
          },
        })
          .then(unwrap)
          .then((subscription) => ({
            id: subscription.id,
            waitlistId: bundle.inputData.waitlist_id,
          }));
      },
      performUnsubscribe: (z, bundle) => {
        const waitlistId = encodeURIComponent(bundle.subscribeData.waitlistId);
        const subscriptionId = encodeURIComponent(bundle.subscribeData.id);
        return apiRequest(z, bundle, {
          path: `/api/v1/waitlists/${waitlistId}/webhooks/${subscriptionId}`,
          method: "DELETE",
        }).then(unwrap);
      },
      sample,
      outputFields: [
        { key: "id", label: "Event ID" },
        { key: "type", label: "Event type" },
        { key: "occurredAt", label: "Occurred at" },
        { key: "waitlistId", label: "Waitlist ID" },
        { key: "data__signupId", label: "Signup ID" },
        { key: "data__referredSignupId", label: "Referred signup ID" },
        { key: "data__count", label: "Milestone count", type: "integer" },
        { key: "data__subscriber__email", label: "Subscriber email", type: "string" },
        {
          key: "data__subscriber__marketingConsent",
          label: "Current marketing consent",
          type: "boolean",
        },
      ],
    },
  };
}

module.exports = { createEventTrigger };
