# Chapter 4 — OpenAPI contract solutions

Full standalone **OpenAPI 3.1 JSON** documents (JSON is an allowed alternative to YAML). This package validates design contracts and sample data; it does not implement or secure a server. All examples are synthetic.

## Setup / run / test

Node.js 22+ and npm:

```sh
cd solutions/chapters/chapter-04
npm ci --ignore-scripts
npm run build
npm test
```

`build` runs `node validate.js` to validate both full documents and resolve their references. `test` runs Node's built-in test runner, Swagger Parser and Ajv's JSON Schema 2020-12 validator. No account, database, API service or credentials are required. Open either `*.openapi.json` file in an OpenAPI 3.1-aware editor for documentation preview; `http://localhost:3000` is illustrative, not a service launched by these commands.

## Source/task coverage

Authority: `manuscript/part-01-foundations/chapter-04-api-first-design-with-openapi.md`.

| Exact section/task | Solution | Tests in `test/solutions.test.js` |
| --- | --- | --- |
| Worked Example / Annotated Code or Design Walkthrough (419–597): list/create/detail articles, input/output schemas, parameters and responses | `articlehub.openapi.json` article operations | full-document/reference validation; every request/response example; required fields/type checks |
| Copy → Run → Inspect → Modify → Explain (599–619): optional integer `limit`, 1–50, on GET /articles | `articlehub.openapi.json` → `/articles.get.parameters` | accepted 1/50; rejected 0/51/fraction/string/null; optional flag; no GET body |
| Try It Yourself (742–759), steps 1–5: related resource list/create/detail, schemas, 400/404, example | same full document, categories slice | exactly three operations; NewCategory/Category distinction; missing/extra/wrong-type field rejection; examples and errors |
| Try It Yourself step 6 and Copy/Explain | explanations below | Reflective reasoning, not a machine-testable requirement |
| Portfolio Connection (693–712), design checklist | `community-events.openapi.json`: independent community-events sample | same full validation, schemas, examples, errors and security-preview tests |

The complete bounded documents extend the partial listing rather than pretending to finish all of ArticleHub. They add deliberate input/output allowlists, positive IDs, JSON error bodies and a protected-create security preview. They preserve the chapter's plain-array collection responses. A `limit` is also supplied for category/event lists for consistency; omission defaults to 10 as a documented design choice. `/articles`, not `/api/v1/articles`, follows this chapter's worked contract.

## Copy/Inspect answers and explanation

POST /articles accepts a request body. GET /articles/{id} uses a required path parameter. NewArticle describes client input, Article the server output, and 404 describes a missing article.

`limit` controls collection retrieval, so it is a query parameter rather than a new resource representation in a request body. It is optional, allowing simple requests without a query string. Its integer type prevents fractional limits in the contract. Minimum 1 avoids meaningless zero/negative windows; maximum 50 bounds requested work. The server must enforce these rules; describing them alone does not perform runtime validation.

## Try It Yourself — categories

A category groups ArticleHub content by topic and can exist before any articles use it. This extension intentionally has only list, create and retrieve operations; assigning categories to articles is outside this small task.

NewCategory contains only the name and description supplied by a client. Category adds a server-generated positive integer identifier so clients can refer to a stable item. Rejecting that identifier in the input contract stops clients from choosing storage identity and makes request/response responsibilities explicit.

## Portfolio design sample and limits

The community-events contract applies the design checklist to a different domain: public event list/detail, staff creation, venue reference, input/output schemas, success/error bodies and concrete examples. Public website and staff dashboard clients can share this contract; REST and OpenAPI fit this fixed resource slice better than an unstructured document because tools can validate it. It is an illustrative slice, **not** a complete student project or a submission explanation: a real project must choose its own resources, authorisation rules and scope.

Both documents preview bearer authentication on creates and list 401/403; reads are explicitly public. Bearer token verification, writer permissions and runtime request validation are future server responsibilities, not implemented here. `authorName` remains a chapter-level input field, not proof of authenticated identity. The event timestamp pattern checks only the documented UTC lexical shape, not real calendar validity; a later runtime validator must enforce actual date/time semantics.

Tests validate sample data directly against JSON Schema, without coercing query strings. A real HTTP layer would parse a query string and then validate its integer value. Tests also deliberately break a reference and a path-parameter name so validation cannot pass merely because a document parses as JSON. `contract-validation.js` supplements Swagger Parser with explicit path-template/name/required checks because the parser alone did not reject a mismatched parameter name in this OpenAPI 3.1 document. This bounded helper accepts inline parameters only; both supplied contracts use those. Review/evaluation prompts require contextual reasoning, not additional programs.
