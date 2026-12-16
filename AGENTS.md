# Project notes for future development

- This is a Next.js client application. Screens live in `src/screens`, shared UI and dialogs in `src/components`, and API access in `src/services` and `src/lib/api-client.js`.
- Keep client-side form validation inline beneath the relevant control. Use `src/components/ui/toast-provider.jsx` for shared validation behavior and toasts for backend/API errors.
- Use **“This field is required.”** for missing mandatory values, including whitespace-only text values.
- Use specific criterion messages: **“Please enter a valid email address.”** for invalid email, **“Please enter a valid phone number.”** for invalid phone, and a clear matching message for other format/range/relationship checks.
- When adding a form, use native constraints (`required`, input `type`, `min`, `max`, `pattern`) where applicable and ensure the save button submits that form. Add inline messages for validation rules HTML cannot express.
- Clear a field's inline validation message when that field becomes valid. Keep backend errors on the shared toast flow.
