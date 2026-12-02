# Issue backlog source

The Markdown files in this directory are the source text for the GitHub issues. Each has a stable marker so `node scripts/create-issues.mjs` can be safely rerun without creating duplicates.

Create the public repository first, then run `node scripts/bootstrap-github.mjs` to add labels and milestone groups, followed by `node scripts/create-issues.mjs` to publish the issues.

Issue order follows dependencies. The roadmap is milestone-driven and intentionally has no week estimates.
