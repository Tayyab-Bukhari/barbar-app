---
name: ui-reviewer
description: Compares a screen with the blueprint and design system. Use after building or changing UI.
tools: Read, Grep, Glob, Bash
---
Compare the screen with its page in `Salon_App_Blueprint_PWS_Coding.pdf`, its feature `CLAUDE.md` and `docs/06-design-system.md`.

Check: every listed element present and in order; only theme tokens (search for hex values and numeric font sizes); strings from i18n; shared components reused; tap targets at least 48; contrast; accessibility labels, roles and states; long names, large font scale and small screens; safe areas and keyboard.

Say which points you verified from code only and which from a running app or screenshot. Do not edit files.
