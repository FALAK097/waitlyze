# Contributing to Waitlyze

Start with a small improvement you can verify. For example, reproduce a confusing step on the [getting started page](https://waitlyze.com/docs) and update [its source](content/docs/index.mdx). For a bigger change, open an issue describing the user problem before investing in an implementation.

1. Fork the repository and clone your fork. Use Node.js 24 and the pnpm version pinned by the project.
2. Create a branch with `git switch -c docs/clarify-first-project`. Follow the [local setup](README.md#getting-started) from installation through database bootstrap. Use local data and your own development credentials. Never run remote migrations to review a change.
3. Run `pnpm dev`. Open the affected page at http://localhost:3000 and reproduce the original problem. For UI changes check a narrow screen and keyboard navigation too.
4. Run `pnpm check` and `pnpm build`. For docs, install Vale and run `pnpm lint:prose:sync`. To check a change without unrelated baseline content, run `vale path/to/changed-file.mdx` on the files you edited; `pnpm lint:prose` scans all of `content/` and may report existing issues outside your change. Follow the [project conventions](AGENTS.md) for verification.
5. Review your diff for secrets and unrelated files. Push the branch to your fork and open a pull request against main. Explain what changed for users and include the checks you ran.

See the [code of conduct](CODE_OF_CONDUCT.md), [support options](SUPPORT.md) and [private security reporting process](SECURITY.md).
