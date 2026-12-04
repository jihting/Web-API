# Chapter 9 reader-task inventory (before implementation)
Authority: manuscript/part-03-security-and-clients/chapter-09-building-a-single-page-application-client.md, read all 780 lines.

- Complete Vue3/Vite scaffold (91–120), ArticleCard, API client/JSON parsing, list loading/empty/error, detail routing, login, Pinia auth, create draft form and navigation (122–663).
- Copy/Run (665–669): runnable read-only list and inspect method/URL/status/body/timing.
- Inspect (671): wrong API base/network failure must show an error, restore afterwards.
- Modify (673): centralised status=published query filter.
- Explain (675): presentation versus server authority (conceptual README).
- Portfolio (729–735): list/detail/create/auth, success/failure evidence and local/shared/server state explanation (README and component tests).
- Try It Yourself (763–767): four-view endpoint/state/loading/error/usability/server-check plan; read-only implementation; broken URL; explicit 401/403/404 handling. Community events supplies the separately implemented read-only adaptation; its four-view plan is in README.
- Review questions (748–761): conceptual, not extra coding tasks.
- Accessibility (525–541): native labels, controls, focus, semantic navigation, textual feedback.
- API fixture must be self-contained, clearly labelled; no reliance on sibling packages. Bare array list, object detail/create, {token,user} login, error string/object compatibility. Draft reads require author/admin, published reads public.
