# Chapter 2 — JavaScript solutions

Independent plain-JavaScript ESM package; synthetic in-memory data only. It is not an HTTP API and makes no network/database connections.

## Setup / run / test

Node.js 22+; no dependencies or installation required.

```sh
cd solutions/chapters/chapter-02
npm start
npm test
npm run build
```

`start` emits JSON containing two published articles (including `readingMinutes`) and two public events. `build` syntax-checks the JavaScript; there is no transpilation step. Optional direct equivalent: `node src/demo.js`.

## Exact task coverage

Source: `manuscript/part-01-foundations/chapter-02-javascript-essentials-for-api-development.md`.

| Section/task | Solution | Test coverage (`test/solutions.test.js`) |
| --- | --- | --- |
| Core Concepts: arrays, functions, modules, promises, errors, JSON and configuration (lines 206–419) | `src/articles.js`, imports in `src/demo.js` | strict find/missing ID; required-title rejection; Promise/await; JSON syntax/null/undefined; missing configuration and port boundaries |
| Worked Example / Annotated Code or Design Walkthrough (421–553): safe public transformation and async list | `toArticlePreview`, `getStoredArticles`, `listPublicArticlePreviews` | exact output allowlist, privacy, nonmutation, async completion, empty list, draft exclusion, rejected retrieval |
| Copy → Run → Inspect → Modify → Explain (555–634): third published article; different title/author; add readingMinutes everywhere | three `storedArticles` fixtures and `toArticlePreview`; `src/demo.js` | fixture/preview modification assertions and CLI JSON replay |
| Try It Yourself (782–794), steps 1–6 | `src/events.js`: seven-field objects, three fixtures, `toPublicPreview`, filter/map | public/private visibility, two hidden fields, nonmutation, empty collection |
| Try It Yourself step 7 and Copy/Explain | explanations below | Human reasoning, not an executable claim |
| Portfolio Connection (739–754) | transfer notes below | Project-specific planning, not a required complete server |

## Inspect / Explain

`filter(article => article.status === 'published')` removes drafts. `toArticlePreview` controls the response shape, deliberately renaming `authorName` to `author`. Without `await`, retrieval yields a promise and `.map`/`.filter` fail because the value is not an array.

The completed preview keeps identity, title, summary, public author, date and reading time. It hides full body and internal review notes rather than spreading the stored object. Each preview is a new object, so client-facing transformations do not change storage. A field allowlist also prevents future internal fields from leaking by accident.

For events, `coordinatorEmail` and `internalBudget` are private fields. Clients receive only public event identity, title, start time and venue; private staff planning is excluded. Returning raw objects would disclose contact and budget details unnecessary for a public listing.

## Portfolio transfer and limits

The events example demonstrates a different domain, not a project answer to submit. In your own project, choose internal/public fields deliberately; introduce async retrieval when persistence arrives; derive environment configuration outside source; and separate diagnostic logging from public errors. `readConfiguration` demonstrates fail-closed missing configuration but does not connect to a database; it is not needed to run this demo. The demo catches errors for CLI diagnostics, not HTTP error handling. Title/reading-time checks are small additional safeguards; complete request validation belongs to later chapters. Other review/evaluation prompts are reflective rather than missing code.
