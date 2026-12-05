const { apiRequest, unwrap } = require("./api");

module.exports = {
  type: "custom",
  fields: [
    {
      key: "api_key",
      label: "Waitlyze API key",
      type: "password",
      required: true,
      helpText:
        "Create a workspace key with the required scopes: https://waitlyze.com/docs/api-keys",
    },
  ],
  test: (z, bundle) => apiRequest(z, bundle, { path: "/api/v1/waitlists?limit=1" }).then(unwrap),
  connectionLabel: "Waitlyze",
};
