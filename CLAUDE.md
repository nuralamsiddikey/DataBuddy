# DataBuddy

## Git commits

Only commit when I ask. When I do, make **several small commits, one per logical change**. Never one big commit with everything.

1. **Look first.** Run `git status` and `git diff` to see what changed, then group the changes by purpose (for example: a refactor, a new endpoint, a dependency change, docs).
2. **One purpose per commit.** If a commit message needs "and" to describe it, split it. Keep unrelated changes apart: refactors, features, bug fixes, dependency updates, docs and config each get their own commit.
3. **Stage by path.** Use `git add <file>...`. Never `git add .` or `git add -A`, so a commit contains only the files for that change. If one file holds two unrelated changes, tell me instead of lumping them together.
4. **Order commits so each one stands alone.** Put the code a change depends on first (model → service → controller → routes → docs). Run `npm run typecheck` before committing; each commit should leave the project compiling.
5. **Message style.** Match the existing history: a short imperative subject in sentence case, no prefixes like `feat:`, under about 70 characters (`Expose POST /analytics/chat`, `Resolve analytics periods in the business time zone`). Add a body only when the reason isn't obvious from the subject.
6. **Never commit** `.env`, secrets, `node_modules/`, `dist/`, or files I haven't finished (untracked work-in-progress). Leave those alone and mention them.
7. **Don't push, amend, rebase or skip hooks** unless I ask.
8. **When done**, run `git log --oneline` and show me the commits you made, plus anything left uncommitted.
