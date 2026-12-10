---
name: aidlc-performance
description: "Improves speed or load only against a measured budget. Use when a story sets a latency, payload, query, or render target, or a change adds an obvious hot path."
---

# Performance

Apply this during architecture or development. Do not move the phase and do not deploy.

## Judgment

- Do not optimize a path you have not measured. A feeling that a screen is slow is a reason to measure, not a reason to add a cache.
- The budget comes from the story or from the number the product already publishes. State the number, the conditions, and how you measured.
- Prefer the cause: an N+1 query, an unbounded list, a missing index, a chatty sequence of HTTP calls, a payload that includes unused graphs, or work on the UI thread.
- A cache is a second source of truth. Add one only when the story or the ADR names the invalidation. A cache with no invalidation is a stale-data bug.
- Lists that can grow are paged or windowed. A "get all" that is small today is unbounded tomorrow.
- Frontend cost includes what the feature adds to the bundle. Do not pull in a large library for a helper.
- A performance change that makes the code harder still needs a test or a benchmark the team can re-run. Otherwise the next edit removes the gain.

## Do this

1. Measure the current path with the project's profiler, query log, or a timed test.
2. Change one cause. Measure again under the same conditions.
3. Follow aidlc-data when the fix is an index or a query shape.
4. Record the before and after number in the story verification or the PR.
5. Leave the hot path readable. A clever micro-optimization without a comment that cites the measurement does not stay.

## Refuse

- A cache, queue, CDN, or new database added inside a feature story that did not ask for it.
- Premature concurrency. Parallelize only calls that are independent and already bounded.
- Indexes on every column. Add the index the measured query needs.
