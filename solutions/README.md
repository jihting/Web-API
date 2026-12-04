# Reader-task solutions

Working sample solutions for the coding and structured-design activities in *Principles and Practice of Web API Development* by Jeffrey Ting.

Start with the relevant chapter below. Each chapter is independent and contains its own task-to-file/test mapping, setup instructions and tests. You do not need to assemble fragments from different chapters. The original book code remains unchanged in the repository's separate `chapters/` tree.

| Chapter | Solutions |
|---|---|
| [01 — Web APIs, clients and servers](chapters/chapter-01/) | Modified resource representations and a worked events design |
| [02 — JavaScript essentials](chapters/chapter-02/) | Article extensions, asynchronous retrieval, public projections and events exercises |
| [03 — HTTP and resource design](chapters/chapter-03/) | Direct-comment and events endpoint designs |
| [04 — OpenAPI](chapters/chapter-04/) | Completed ArticleHub and events contracts, including related resources and validation |
| [05 — Node.js and Koa](chapters/chapter-05/) | Runnable article API, status route and books adaptation |
| [06 — MySQL persistence](chapters/chapter-06/) | Schema, seeds, parameterised CRUD, pagination and real MySQL integration tests |
| [07 — Validation and errors](chapters/chapter-07/) | Defensive schemas, category extension, registration and comment validation |
| [08 — Authentication and authorisation](chapters/chapter-08/) | Password hashing, verified expiring JWTs and server-enforced permissions |
| [09 — Single-page client](chapters/chapter-09/) | Vue/Pinia article client, events adaptation and standalone local API fixture |
| [10 — Advanced resources](chapters/chapter-10/) | Relationships, moderation, pagination, search, uploads and hypermedia |
| [11 — API testing](chapters/chapter-11/) | Executable endpoint suites, deliberate regressions and fixture-isolation exercise |
| [12 — Operations and evaluation](chapters/chapter-12/) | Health checks, logs, rate limits, deployment configuration and worked evaluations |

## Running the solutions

Use Node.js 22.13 or later. Open a chapter folder and follow its README. Chapters 1–3 have no external dependencies: run `npm test` directly. For the remaining chapters, install their locked dependencies with `npm ci`, then run `npm test`. Chapter 9's production build is `npm run build`.

Chapter 6's database integration suite is `npm run test:integration`. Chapters 10 and 11 provide `npm run test:mysql` in addition to their default SQLite suites. These MySQL commands require Docker access and create/remove exclusively owned disposable MySQL 8.4 containers with synthetic fixtures. They never reset an existing development database. Docker is needed only for these optional local database verification routes; it is not a Codio requirement.

Chapter 9 supplies a standalone local fixture API, so it can run without another chapter. Chapters 10–12 use a disposable SQLite default for account-free local exercises. Chapters 10–11 additionally verify their SQL/HTTP paths on Oracle MySQL. Their synchronous MySQL bridge is teaching/test infrastructure, not a production connection-pooling design.

## What is included

These solutions cover coding and structured-design activities; they do not provide a complete answer key for every review or reflection question.

Solutions complete or extend the book examples rather than preserving incomplete code verbatim. The chapter READMEs identify the relevant reader tasks, implementation choices and checks. Chapters 1 and 3 primarily contain structured design answers. Reflective questions do not require artificial applications; Chapter 12 includes worked evaluation and deployment documents where the task asks for them.

Tests cover successful requests, invalid input, authentication/authorisation failures, boundary values and preserved state after rejected writes. Chapter 9 also includes a browser smoke script; Chapter 11 includes executable mutation and cleanup-isolation exercises. Setup commands and validation boundaries are documented per chapter. No cloud deployment is implied by the local tests.

The repository's [MIT licence](../LICENSE) applies to these solutions.
