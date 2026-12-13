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

## Move questions between forms

Import up to 60 questions (128,000 characters) into a private draft. Reusing the same creation key retries the same project. Importing again from a new dialog creates another draft and uses another project slot.

For Markdown, put one text question on each bullet. A trailing `*` marks a required question. For CSV, keep the header and separate choices with `|`.

```csv
label,type,required,choices
Your name,text,yes,
Session,select,yes,Morning|Afternoon
```

Choose **Projects → New project → Import**. Paste a Google Forms editor link, Typeform, Tally, Jotform, Youform or Fillout link. You can also select the app and enter a form ID. Owners and admins can load questions with one connected account for that app in **Settings → Integrations**. Youform uses an API key for this request only.

Alternatively, select the source and upload or paste its form definition as JSON. Waitlyze JSON, Markdown lists and question CSV files also work. Response spreadsheets contain answers and cannot recreate a form.

Review the questions and required fields, choose a name and address, then select **Import draft**. Check the layout and rebuild any branching before publishing. Previous responses, media and grading stay in the original app.

Google Forms accepts the JSON from the Forms API (`forms.get`). Text, standard choices, full dates, sections, ratings and scales carry over. Email collection creates an email field without requiring a Google login. Grids, file uploads and choices with a write-in option need manual setup.

Typeform accepts the JSON from Typeform's Create API (`GET /forms/{form_id}`). Short and long text, email, number, yes or no, choices, dropdown, rating, opinion scale, date, phone, website, file upload, legal and statement questions carry over, along with the welcome and thank-you screens. Groups are flattened. Payment, matrix, ranking, scheduling and address questions are listed so you can remove them first. Logic jumps are not imported.

Choose **Export questions** in the builder to keep IDs, rules and endings. The JSON format uses version 1. Only `version` and `questions` are required at the top level.

```json
{
  "version": 1,
  "questions": [
    {
      "id": "session",
      "type": "select",
      "label": "Choose a session",
      "required": true,
      "options": ["Morning", "Afternoon"],
      "optionKeys": ["am", "pm"],
      "capacities": { "am": 10, "pm": 20 }
    }
  ],
  "rules": [],
  "endings": [],
  "settings": { "presentationMode": "classic" }
}
```

Optional settings include `presentationMode`, `submissionPolicy`, `collectEmail`, `requireEmail`, `collectPhone`, `requirePhone`, `requireConsent`, `consentLabel`, `welcomeTitle`, `welcomeBody`, `welcomeButtonText`, `buttonText`, `showProgressBar`, `hiddenFields`, `label`, `placeholder`, `verification` and `doubleOptIn`. Review any outgoing links before publishing. Configure reviews, connections and notifications separately. Keep credentials, payments, external assets and response data out of the file.

To preview without creating a project, send `format` and `source` to `POST /api/v1/forms/validate` with `campaigns:read` access or call `waitlyze_validate_form_import` with read access. Use `json`, `markdown`, `csv` `googleforms`, `typeform`, `tally`, `jotform`, `youform` or `fillout` and pass the source as a string. Check `valid` and `errors` before using the question preview and rule and ending counts.

## Reservations and booking links

Set a limit on each choice that has a fixed number of places. Keep each key with its original choice when renaming or moving options. Drafts and previews hold no places. A completed response reserves each selected choice once. API clients should reuse the same UUID in `visitId` when retrying a submission for the same published version.

If a choice fills during an edit, the original reservation remains in place. Canceling a reservation in Responses frees its places, closes the edit link and keeps the response. A qualified ending can link to an external booking page. Confirm bookings with the scheduling provider.

## Read form progress

Insights groups visits by published version and the date of first interaction. A resumed visit counts once. A grouped page counts as one step. A visit without a submission or saved draft counts as an exit after 30 minutes of inactivity. The exit percentage uses visits that reached that step. Blocked requests and direct API submissions can leave gaps. The progress view shows up to ten versions with activity. Question breakdowns use up to 2,500 recent visible entries.

Collection counts use response creation dates and include locked submissions. The Free allowance resets on the first day of each month at 00:00 UTC. New responses use the new allowance. Earlier overflow stays locked on Free.

## Review applications

Enable reviews on a form and publish it. Owners and admins can assign a response to one reviewer, add private notes and record a decision. **My reviews** shows responses assigned to you. Approval closes the edit link. A decision leaves email verification unchanged.

If you enable the `response.reviewed` webhook, an approval or decline sends the response ID, decision and version. Use the response ID and version to ignore repeated events. Review notes stay private. Waitlyze does not email applicants about these decisions.

## Delivery and files

In **Form → Notifications**, choose whether to email workspace owners and enter up to five other recipients. Publish to apply changes. Instant notices can include answers, tags and the respondent’s email. Turn off response details for a link only. Daily summaries show counts without answers after midnight UTC. Choose qualified responses only to limit notifications to responses that earned points without being disqualified.

For Google Sheets, copy the headings into A1 of an empty tab. Use the suggested A1 starting cell. A broad range like A:D can shift answers if an entire column is empty.

For Notion, share the database with the connected account. Under **Connect**, choose the database link or ID, enter the title column for the response ID and match any answers to text columns by name. Test the paused automation before enabling it.

Private downloads require a separate R2 bucket with public access disabled. Set `R2_PRIVATE_BUCKET_NAME` and grant the app read and write access. Enable **Private downloads** on the file question and publish. New private files open from the response drawer. Existing public URLs remain public.
