# Contributing to Webwright Audit

Thank you for helping. Issues, false alarm reports and pull requests are all welcome.

## Reporting a false alarm

False alarms matter more to us than missed findings, because a tool that cries wolf gets switched off. Open an issue with the address you checked (or a minimal HTML sample), the finding, and why you think it is wrong. We add every confirmed false alarm to `test/rules.test.mjs` so it can never come back.

## Changing or adding a check

1. Add or edit the check in `src/catalogue.mjs` (label, standard, one sentence fix) and `src/analyse.mjs`.
2. Add a failing example and a passing example to `test/rules.test.mjs`.
3. Run `npm test` and `npm run docs` (the README check table is generated).
4. Keep wording plain: a site owner should understand every finding without a glossary.

The project has no dependencies, and we would like to keep it that way.
