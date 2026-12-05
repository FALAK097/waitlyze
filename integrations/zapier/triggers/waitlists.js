const { apiRequest, unwrap } = require("../lib/api");

function createWaitlistsTrigger() {
  return {
    key: "waitlists",
    noun: "Waitlist",
    display: {
      label: "Waitlists",
      description: "Lists published waitlists in the connected workspace.",
      hidden: true,
    },
    operation: {
      perform: (z, bundle) => {
        const query = new URLSearchParams({ status: "PUBLISHED", limit: "100" });
        if (bundle.inputData.search) query.set("search", bundle.inputData.search);
        return apiRequest(z, bundle, { path: `/api/v1/waitlists?${query}` }).then(unwrap);
      },
      inputFields: [{ key: "search", label: "Search waitlists", type: "string", required: false }],
      sample: { id: "sample-waitlist-id", name: "Launch waitlist" },
      outputFields: [
        { key: "id", label: "Waitlist ID" },
        { key: "name", label: "Waitlist name" },
      ],
    },
  };
}

module.exports = { createWaitlistsTrigger };
