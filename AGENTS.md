<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project delivery contract

Read README.md and docs/IMPLEMENTATION_STATUS.md before editing. Follow the linked product specification and implementation plan. Do not represent this increment as release-ready. Use the approved playful editorial Wishfully design with white space, burgundy/blush/yellow artwork and restrained motion on task screens and keep presentation separate from protected business rules. Preserve all planned Premium scope in documentation.

Use strict TypeScript and server-side validation. Keep authorization in server/database boundaries. Never expose raw reservations, buyer identities, recovery emails, or management credentials to hosts. Never add a client-side-only permission check. Serialize quantity changes in PostgreSQL and verify duplicate/retry behavior.

Before finishing a functional change, run the relevant tests and production build. Keep code formatted, remove dead code, avoid duplicate business rules, and update the status document with actual verification evidence and remaining gaps. Do not weaken tests or security controls to make checks pass.

## Custom control policy

All visible controls must use Wishfully's custom design system. Use the shared components in `src/components/controls` for selects, date/time, colour, uploads and validated forms. Do not introduce native select, datalist, date/time or colour-picker UI, browser validation bubbles, or JavaScript alert/confirm/prompt dialogs. Keep semantic buttons, inputs and dialogs for accessibility, with custom styling. The hidden file input may open the OS file chooser, as required by browser security. Preserve keyboard interaction, form values, resets, draft restoration and server validation. Run `npm run controls` with the other checks.
