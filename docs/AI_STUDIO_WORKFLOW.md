# Google AI Studio Development Workflow

PalamNest uses Google AI Studio Build as the primary code-generation environment, GitHub as the source of truth, ChatGPT for product/architecture coordination, and Claude for independent review.

## Import this existing repository

1. Open Google AI Studio and enter **Build** mode.
2. In the prompt composer, open **Add files (+)**.
3. Choose **Import from GitHub**.
4. Authorize Google AI Studio's GitHub integration if prompted.
5. Select `manas09-newbee/palamnest` and import the existing repository.
6. Confirm that the imported project includes `README.md`, `PROJECT_PLAN.md`, and `docs/DECISIONS.md`.

Google AI Studio's Build workflow supports importing an existing GitHub repository and two-way synchronization. Use the GitHub tab in AI Studio settings to review sync status, push AI Studio changes to GitHub, and pull changes made in other development environments.

## How to work on each task

1. ChatGPT defines one bounded task, constraints, and acceptance criteria.
2. Implement only that task in Google AI Studio.
3. Inspect the generated diff/files; do not accept unrelated rewrites.
4. Run the app and the available checks in AI Studio.
5. Push the changes to the PalamNest GitHub repository.
6. Ask Claude to independently review the pushed commit or pull request.
7. Share Claude's findings and the GitHub diff with ChatGPT.
8. Fix findings, rerun checks, and merge only after review.

## Rules for AI coding agents

- Read `README.md`, `PROJECT_PLAN.md`, and `docs/DECISIONS.md` before making architectural changes.
- Keep the MVP scope limited to map-first rental discovery. Do not add Replace Me, AI calls, WhatsApp automation, payments, or paid inspection workflows.
- Never commit credentials, API keys, service-role secrets, or private owner data.
- Keep demo property data visibly labelled as demonstration content.
- Do not invent real listings, owner names, or live availability.
- Do not reveal exact home coordinates or private phone numbers in public client-side data.
- Preserve proper OpenStreetMap attribution and comply with the selected tile provider's usage policy.
- Prefer small, focused commits.
- Update `PROJECT_PLAN.md` when a milestone is completed.

## Deployment

The first goal is a reproducible build and a repository that can be deployed independently of the AI Studio preview. Choose the production host after the app scaffold and backend boundaries are verified. Do not treat a shared AI Studio preview as the production deployment.
