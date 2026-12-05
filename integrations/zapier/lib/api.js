function apiBase() {
  return "https://waitlyze.com";
}

function apiRequest(z, bundle, { path, method = "GET", body }) {
  return z.request({
    url: `${apiBase()}${path}`,
    method,
    headers: {
      "X-Api-Key": bundle.authData.api_key,
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body } : {}),
  });
}

function unwrap(response) {
  response.throwForStatus();
  const payload = response.json;
  if (!payload?.success) {
    throw new Error(payload?.error?.message || payload?.message || "Waitlyze API request failed.");
  }
  return payload.data;
}

module.exports = { apiRequest, unwrap };
