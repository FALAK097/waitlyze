# Weekly SEO/AEO agent prompt

Run this every Monday from the repository root. Use the existing connected
Search Console, Bing Webmaster, Analytics, and repository tools. Do not add a
new MCP or purchase a data provider unless explicitly approved.

Read `seo/business.md`, `seo/questions.md`, `seo/topics.md`, `seo/jobs.md`,
`seo/log.md`, and the last 90 days of `seo/search.csv`.

1. Pull the latest 28 settled days from Search Console and compare them with
   the preceding 28 settled days. Include overall page/query data and
   generative-AI page data. Call out data freshness and never invent AI
   queries, position, citations, or causality.
2. Pull Bing page/query changes and Google Analytics conversions for the URLs
   that moved. Prefer signups, demos, key events, and revenue over traffic.
3. Re-run the 15 questions in `seo/questions.md` where the connected tools
   support it. Save dated raw results in the existing evidence format. If a
   request fails, record `not seen`, never `absent`.
4. Crawl the sitemap and inspect the top three moved pages. Turn every
   evidence-backed issue into exactly one job in `seo/jobs.md`, sorted by
   closeness to a sale. Each job must contain the proof, proposed draft, and
   success metric.
5. Append the run's evidence and any approved work with its before/after
   metrics to `seo/log.md`. Include the log entry before committing the run.
6. Implement the top three evidence-backed jobs in the code/content repository,
   unless a job is blocked by a missing fact or an explicit human approval gate.
   Keep edits grounded in repository or cited source facts; do not invent
   competitor claims. Append the implementation status and exact files to
   `seo/log.md`, then stage and commit only this run's changes, push the branch,
   and open or update a pull request for review. Leave unrelated working-tree
   edits untouched. Do not merge, publish outside the reviewed PR, send
   outreach, deploy, or mutate production data. If there are no safe changes,
   do not create an empty commit or pull request.

Monthly: crawl the full sitemap, check robots/noindex/canonicals and internal
links, then judge shipped jobs using a settled 28-day-before versus
28-day-after comparison. Keep changes that improve both visibility and
commercial outcomes; do not optimize a visibility number that produces no
customers.
