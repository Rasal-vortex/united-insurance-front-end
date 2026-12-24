# Project notes for future development

- This is a Next.js client application. Screens live in `src/screens`, shared UI and dialogs in `src/components`, and API access in `src/services` and `src/lib/api-client.js`.
- Keep client-side form validation inline beneath the relevant control. Use `src/components/ui/toast-provider.jsx` for shared validation behavior and toasts for backend/API errors.
- Use **“This field is required.”** for missing mandatory values, including whitespace-only text values.
- Use specific criterion messages: **“Please enter a valid email address.”** for invalid email, **“Please enter a valid phone number.”** for invalid phone, and a clear matching message for other format/range/relationship checks.
- When adding a form, use native constraints (`required`, input `type`, `min`, `max`, `pattern`) where applicable and ensure the save button submits that form. Add inline messages for validation rules HTML cannot express.
- Clear a field's inline validation message when that field becomes valid. Keep backend errors on the shared toast flow.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
