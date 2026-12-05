const { apiRequest, unwrap } = require("../lib/api");

module.exports = {
  key: "create_signup",
  noun: "Signup",
  display: {
    label: "Create Signup",
    description: "Create a signup in a Waitlyze waitlist.",
  },
  operation: {
    cleanInputData: false,
    inputFields: [
      {
        key: "waitlist_id",
        label: "Waitlist",
        type: "string",
        required: true,
        dynamic: "waitlists.id.name",
      },
      { key: "email", label: "Email", type: "string", required: true },
      { key: "name", label: "Name", type: "string", required: false },
      { key: "phone", label: "Phone", type: "string", required: false },
      {
        key: "marketing_consent",
        label: "Marketing consent recorded",
        type: "boolean",
        required: false,
        helpText:
          "Set true only when the person explicitly opted in to launch marketing. Email verification alone is not consent.",
      },
      {
        key: "custom_fields_json",
        label: "Custom fields (JSON)",
        type: "text",
        required: false,
        helpText: 'Optional JSON object, for example {"company":"Acme"}.',
      },
    ],
    perform: (z, bundle) => {
      let customFields = {};
      if (bundle.inputData.custom_fields_json) {
        try {
          customFields = JSON.parse(bundle.inputData.custom_fields_json);
        } catch {
          throw new Error("Custom fields must be valid JSON.");
        }
        if (!customFields || Array.isArray(customFields) || typeof customFields !== "object") {
          throw new Error("Custom fields must be a JSON object.");
        }
      }
      if (bundle.inputData.name) customFields.name = bundle.inputData.name;
      return apiRequest(z, bundle, {
        path: `/api/v1/waitlists/${encodeURIComponent(bundle.inputData.waitlist_id)}/subscribers`,
        method: "POST",
        body: {
          email: bundle.inputData.email,
          phone: bundle.inputData.phone || null,
          customFields,
          marketingConsent: bundle.inputData.marketing_consent === true,
          autoVerify: false,
        },
      })
        .then(unwrap)
        .then((data) => {
          const subscriber = data.subscriber || data;
          return {
            ...subscriber,
            name: subscriber.customFields?.name || bundle.inputData.name || "",
          };
        });
    },
    sample: {
      id: "sample-signup-id",
      email: "founder@example.com",
      name: "Sample Founder",
      marketingConsent: false,
      isVerified: false,
    },
    outputFields: [
      { key: "id", label: "Signup ID" },
      { key: "email", label: "Email" },
      { key: "name", label: "Name" },
      { key: "marketingConsent", label: "Current marketing consent", type: "boolean" },
      { key: "isVerified", label: "Verified", type: "boolean" },
      { key: "referralCode", label: "Referral code" },
    ],
  },
};
