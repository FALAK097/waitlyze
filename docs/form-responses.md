# Working with form responses

Use the question ID to match answers after a creator changes a label. For the public REST endpoint `POST /api/v1/sign_up`, send a `customFields` array along with the project ID (`waitListId`) and a unique browser session (`hypeSession`).

```json
[
  { "id": "guests", "value": [{ "id": "guest-1", "values": { "name": "Lin", "age": "34" } }] },
  { "id": "topics", "value": ["Design", "Research"] },
  { "id": "visit", "value": { "start": "2028-02-29", "end": "2028-03-01" } },
  { "id": "office", "value": { "line1": "1 Main St", "city": "Toronto", "country": "CA" } }
]
```

For MCP tools that accept a `customFields` object, use each question ID as the key and the corresponding `value` above as its value. Send group rows in display order. Keep each row ID unique within its group and unchanged when reordering. Each row contains strings keyed by column ID. Use up to 20 rows and 8 columns per group, 240 cells across groups and 60 questions per form.

Dates include both endpoints. Use YYYY-MM-DD and two-letter country codes. Optional address keys are `line2`, `region` and `postalCode`.

Responses and webhooks with subscriber data enabled return `customFields` entries with their original labels. Group answers retain the row array and a `columns` snapshot. Dates and addresses include structured `parts` and readable text in `value`. Choice answers include `choiceKeys` in selection order. The regular CSV includes the keys alongside choice labels. Select Response ID when joining it to the repeating entries CSV. Each exported cell includes the parent response, group, row and column IDs.

## Private links and updates

Treat resume and edit links as credentials. Keep them out of logs and analytics. Drafts last up to seven days. A replacement link invalidates the old one. A successful submission invalidates the draft link.

Subscribe to `response.updated` for corrections. Match `data.signupId` to the original response and use `data.revision` to ignore older events. The `data.changedFieldIds` array identifies affected questions. Review previously delivered records in connected apps when the inbox shows a revision. Corrections do not append a second spreadsheet row.
