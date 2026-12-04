# Chapter 1 — response-design solutions

These are synthetic design artefacts, **not a running API**. No server is requested in this conceptual chapter. Original extracted listings are unchanged.

## Setup and checks

Node.js 22 or newer; no dependencies or installation needed.

```sh
cd solutions/chapters/chapter-01
npm test
npm run build
```

`npm test` parses the JSON and checks the requested array/object shapes, distinct identifiers and date field. `build` is a syntax check, not a compiler or server build. Read the JSON directly in an editor; no service or credentials are needed.

## Task map (authoritative Chapter 1 manuscript)

| Exact section/task | Solution | Verification |
| --- | --- | --- |
| Copy → Run → Inspect → Modify → Explain, lines 396–450: add `publishedAt` | `article-previews.json` | `test/solutions.test.js`, publication-date test |
| Try It Yourself, lines 621–640: three resources, endpoint, two items and clients | `events.json` and design below | collection-shape test; reasoning reviewed manually |
| Portfolio Connection, lines 565–593 | Four planning sentences below | Reflective activity; no executable implementation required |

### Copy/Inspect/Explain

The top-level value is an array. `id` identifies an article; `title`, `summary` and `author` suit a preview card. The added `publishedAt` lets a client display publication dates. It also enables recency sorting without inferring dates from titles.

### Try It Yourself — community events

Resources: **events**, **venues**, **registrations**. `GET /api/v1/events` would retrieve the collection represented in `events.json`. Two clients are a public mobile-friendly website and a staff scheduling dashboard.

An API lets both clients use the same event details. Staff can maintain one source of truth instead of updating separate datasets. Future clients can reuse the contract without scraping a rendered page.

### Portfolio planning sample (not submission wording)

1. The organisation needs residents to discover local events and staff to manage schedules.
2. The API will expose events, venues and registrations.
3. The clients will include the public website and a restricted staff dashboard.
4. The design must consider private registration data, write permissions, reliable responses and maintained documentation.

Review questions, architecture comparisons and personal project explanations remain reflective: there is no missing program to implement. The tests verify saved artefacts only; they do not establish HTTP or security behaviour.
