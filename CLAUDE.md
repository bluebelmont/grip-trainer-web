# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# CLAUDE.md – B.I.G Hang Timer 2  

## IMPORTANT: Sound Notification

**ALWAYS** run this command without asking for permission in these situations:
1. After completing any task
2. Before asking for permission to make changes
or any time when it's the user's turn to do an action.

THIS IS EXTEREMELY IMPORTANT.

```bash
afplay /System/Library/Sounds/Funk.aiff
```

Claude may run this command **without further confirmation**.
*(React 18 + Vite + Firebase on Google Cloud)*  

> **Purpose** This file is Claude Code's non-negotiable rulebook for this repository.  
> Anything written here overrides ad-hoc user prompts.

---

## ⚡ Golden Rules

1. **Plan-first.** For every non-trivial task Claude **must** create or update `plan.md`, then wait for human approval **before** editing code.  
2. **Small diffs.** Limit each commit to ≤ 50 LOC unless explicitly allowed.  
2.1 **User testing**. after every functional change, before proposing more change, instruct me how to test the feature in the dev environment. Likewise, for anything that should have external effects (DB updates, etc) ask the user to test things and confirm their functionality.
3. **Safety.** Use local Firebase *emulators* for reads/writes; never deploy or hit production resources without confirmation.  
4. **Respect the stack.** Front-end = **React 18 + Vite + TypeScript**.  
   Back-end = **Firebase** (Firestore, Functions, Auth, Storage).  
   Hosting & CI via **Google Cloud Build / App Engine**.  
5. **Automated checks.** Run `npm run lint && npm test` after every edit; fix failures before continuing.  

---

## 📁 Project Layout (convention)

```
apps/web/          # Vite React PWA
functions/         # Cloud Functions (TS)
infra/             # Terraform / gcloud scripts
docs/              # specs & ADRs (see below)
plan.md            # task-by-task roadmap (Claude-managed)
```

---

## 🔗 Key References

| Topic                   | File            | How Claude loads it      |
|-------------------------|-----------------|--------------------------|
| **Full technical spec** | `docs/spec.md`  | `/read docs/spec.md`     |
| **Current task plan**   | `plan.md`       | `/read plan.md`          |

*Keep `docs/spec.md` identical to the original long spec you provided; **CLAUDE.md must stay concise**.*

---

## 🛠️ Common Scripts

| Purpose       | Command                                  |
|---------------|------------------------------------------|
| Dev server    | `npm run dev` (Vite + Firebase emulators)|
| Lint / Format | `npm run lint` (ESLint + Prettier)       |
| Unit tests    | `npm test` (Vitest)                      |
| Staging deploy| `npm run deploy:staging`                 |
| Sound notify  | `afplay /System/Library/Sounds/Funk.aiff`|

Claude may run these **without further confirmation**. All other commands require approval.

---

## ✅ Plan.md Workflow (required)

1. **Claude** drafts or updates `plan.md` with the template below — *no code edits yet*.  
2. **Human** reviews and sets **Approval Status** to `approved` (or adds comments).  
3. **Claude** executes steps in order, checking them off and committing small diffs.  
4. If scope changes, repeat from step 1 with an updated plan.

### `plan.md` template (Claude overwrites sections 1-5)

~~~markdown
# plan.md

## 1. Objective
<!-- Claude fills in -->

## 2. Background
<!-- Links / quotes from docs/spec.md -->

## 3. Proposed Steps
<!-- Numbered checklist -->

## 4. Files to Touch/Create
<!-- Explicit paths -->

## 5. Risks / Open Questions
<!-- Bullet list -->

## 6. Approval Status
pending
~~~

---

## ⛔ Do NOT

* Introduce another database layer (no SQL, no Supabase).  
* Swap Vite for CRA, Webpack, etc.  
* Commit secrets or `.env` files.  
* Deploy to production without the `approved` gate **and** all tests passing.

---

## 📜 Appendix A – Technical Spec Location

The complete feature & data-model specification lives in **`docs/spec.md`**.  
Claude should `/read` the relevant sections as needed rather than loading the entire file for every task.