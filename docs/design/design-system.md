# Design system

Global semantic tokens live in frontend/app/globals.css. Teal #0F766E identifies primary actions, #115E59 handles hover, #2563EB is secondary, #F8FAFC is the base background, white is the surface and #E2E8F0 divides content. Use #0F172A for primary copy and #64748B for muted copy. Combine warning, danger or success hues with explicit text and an icon.

Use Geist for the application and Noto Sans Tamil for Tamil text. Landing illustrations and editorial serif headings distinguish public pages from denser task views. Group date, amount and status together in mobile cards. Keep controls large enough to use by touch and distinguish selected filters from keyboard focus. Use 4px multiples for spacing. Provide visible labels for form fields and descriptive names for icon buttons.

For dialogs, move keyboard focus into the form and return it to the opener on close. Keep error feedback near the affected control and announce the result of changes. A loading skeleton indicates a pending request, an empty state should offer a relevant action, and permission errors should explain the available scope. Test dark surfaces and system theme with actual contrast measurements before marking WCAG conformance.
