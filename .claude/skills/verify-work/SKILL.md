---
name: verify-work
description: Definition-of-done check before reporting a task as complete or opening a pull request.
---
1. Run `npm run verify`. Fix failures; never skip tests, lower thresholds or disable boundary rules.
2. Walk the feature's acceptance criteria and edge cases; mark what is actually covered.
3. For UI changes run the app. For auth, payment or personal-data changes use the `security-reviewer` agent.
4. Update the affected `CLAUDE.md` and docs.
5. Report what passed, what failed and what was not checked.
