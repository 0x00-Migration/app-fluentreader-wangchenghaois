# Fluent Reader for Dopame OS

This repository is a focused migration of Fluent Reader's core RSS reading flow to a Dopame OS window app.

## Included flow

- Load the bundled offline RSS test feed.
- Add a public RSS or Atom URL through the app backend.
- Create feed groups and move subscriptions between them.
- Search article titles, summaries, and feed names.
- Mark articles read or unread and star them for later.
- Keep feeds, articles, groups, theme, and reading state in the app window's local storage.

The backend fetches RSS / Atom documents so the page does not depend on a feed server allowing browser cross-origin requests. The bundled test feed keeps the main acceptance flow usable offline.

## Build and checks

The GitHub Actions workflow installs Bun and `acdev` 1.2.3, then runs:

```sh
bun install --frozen-lockfile
acdev check --platform linux
acdev build
```

Each push to `main` runs that workflow and uploads the built package as an Actions artifact.

## Acceptance checklist

1. Add the built-in test source and confirm its articles appear.
2. Create a group, move the test subscription into it, and open the group.
3. Search for an article by title or summary.
4. Mark an article read, star another, and confirm the unread and starred views update.

The detailed manual review should also reopen the app and confirm the saved state remains.
