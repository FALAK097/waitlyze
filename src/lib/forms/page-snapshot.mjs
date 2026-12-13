/** The standalone form layout shared by publication and every builder preview. */
export function formPageSnapshot(snapshot, name = "") {
  if (snapshot.form.presentationMode === "landing") return snapshot;
  const hero = snapshot.sections.find((section) => section.type === "hero");
  const form = snapshot.sections.find((section) => section.type === "form");
  return {
    ...snapshot,
    sections: [
      ...(snapshot.brand.logo
        ? [
            {
              id: "standalone-nav",
              type: "navigation",
              visible: true,
              links: [],
              ctaLabel: "",
              showSignupCount: false,
            },
          ]
        : []),
      {
        id: "standalone-form",
        type: "form",
        visible: true,
        variant: "card",
        heading: form?.heading || hero?.heading || name,
        body: form?.body || hero?.body || "",
      },
    ],
  };
}
