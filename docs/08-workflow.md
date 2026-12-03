# Workflow

```
Spec -> Plan -> Domain + tests -> API + e2e tests -> UI -> Verify -> Review -> PR -> Update context
```

1. **Spec:** read the feature `CLAUDE.md`; settle blocking questions.
2. **Plan:** list files to add or change; record big choices as an ADR.
3. **Build inside out:** `/new-feature`, then `/build-screen`.
4. **Verify:** `/verify-work` (`npm run verify`).
5. **Review:** relevant agents.
6. **PR:** template checklist, CI green.
7. **Context:** update the feature `CLAUDE.md` and status table.

## Definition of ready
Acceptance criteria clear, data shape known, no blocking open question.

## Definition of done
Criteria met; all UI states; tests added; `npm run verify` passes; checked on iOS and Android;
context updated.

## Keeping Claude's context useful
| File | Holds | Update when |
|------|-------|-------------|
| root `CLAUDE.md` | rules and map (keep short) | a project-wide rule changes |
| folder `CLAUDE.md` | local rules | the folder's conventions change |
| feature `CLAUDE.md` | spec, status, notes | every change to the feature |
| `docs/adr` | why a decision was made | a significant choice |

Claude reads a folder's `CLAUDE.md` when it works on files there. State each fact in one place and
link to it. Remove stale notes.
