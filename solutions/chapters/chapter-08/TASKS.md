# Chapter 8 reader-task inventory (before implementation)
Authority: manuscript/part-03-security-and-clients/chapter-08-authentication-passwords-tokens-and-authorisation.md, read all 592 lines.

- Worked/annotated examples (175–324): complete registration, login, password hashing, JWT signing/verifyToken, authenticated create, missing-record guard, ownership/admin guard and unfinished update logic.
- Copy/Run (328–346): executable protected POST with/without bearer credentials.
- Inspect (348–356): identify middleware, ctx.state.user, server-derived authorId, 401 versus 403 (conceptual answers in README).
- Modify (358–360): implement DELETE policy, choosing administrator-only.
- Explain (362–364): three sentences distinguishing login/role/ownership (conceptual).
- Portfolio (517–544): endpoint security planning table, explicit policy and limits, including admin user-list example.
- Try It Yourself (570–582): three endpoints, identity/401/403/rationale table (conceptual, backed by executable tests).
- Review questions (557–568): conceptual, not additional coding requirements.
- Professional negative cases (446–452): missing, invalid, expired token and insufficient permission; denied operations preserve state.
- Production signposts (429–438): refresh rotation, reset, revocation, rate limits are deliberately out of scope, not unfinished reader implementation tasks.
