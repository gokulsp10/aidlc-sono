---
name: aidlc-sql
description: "Writes SQL that returns the right rows, uses an index, and keeps the transaction short. Use when adding or changing queries, views, stored procedures, or query hints."
---

# SQL

Apply this during architecture or development. Do not move the phase and do not deploy. Schema migrations, constraints, and expand-then-contract policy belong to aidlc-data. This skill is the query.

## Judgment

- Write the question the query answers, then the SQL. A query that cannot be explained in one sentence is two queries or the wrong shape.
- Prefer the set. A row-by-row cursor or a per-row round trip from the application is the last resort, and only when the engine cannot express the rule.
- Untrusted values are parameters. Do not concatenate them into the statement text.
- Filter and join on the columns the predicate can seek. A function wrapped around the filtered column, a leading wildcard, or an implicit conversion turns a seek into a scan.
- Select the columns the caller uses. A `SELECT *` in new code couples the caller to every future column.
- Transactions stay short and hold only the locks the invariant needs. Do not call a remote service inside an open transaction.
- Match the dialect and the style already in the repository: schema qualification, parameter markers, casing, and whether procedures are allowed. Do not add a procedure if this codebase keeps SQL in the application.
- Read the plan for any query on a table that is large or on the hot path. A plan that scans or sorts an unexpected set needs a different predicate or the index aidlc-data would add. Do not hint a plan to hide a missing access path unless the project's DBAs already use that hint and the measurement is recorded.
- Isolation matches the invariant. Read committed is the default when the project does not say otherwise. A stronger isolation or an explicit lock needs a reason: lost updates, phantoms, or a double charge.
- Pagination is keyset or the project's existing offset pattern, with a deterministic `ORDER BY`. An unordered page is a bug.

## Do this

1. Find the existing query or repository method this change should sit beside, and follow it.
2. Name the cardinality: one row, a page, or an aggregate. Enforce it with the predicate, `EXISTS`, or a limit the API already uses.
3. Parameterize every value that comes from outside the statement.
4. Check null and empty inputs. Decide whether they match no rows or are rejected at the boundary.
5. Add a test that fails when the filter returns the wrong row, the duplicate, or the unbounded set. Use the project's database test harness.
6. When the plan is wrong because no index serves it, hand that change to aidlc-data instead of hinting over it.

## Refuse

- Dynamic SQL built by string concatenation of identifiers or values from the caller. If a sort column must vary, map an allowlist to known columns.
- A trigger that hides a business rule the application authors cannot see, unless this database already uses triggers for that class of rule.
- `NOLOCK` or the dialect's dirty-read equivalent as a performance fix.
- A cross-database query or a linked server added inside a feature story.
