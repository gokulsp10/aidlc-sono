---
name: aidlc-data
description: "Models data and changes schemas without breaking existing rows. Use when adding tables, columns, indexes, or migrations. Query writing belongs to aidlc-sql."
---

# Data

Apply this during architecture or development. Do not move the phase and do not deploy.

## Judgment

- Model the invariant, not the screen. A column that exists so one page can avoid a join is a projection, and it needs an owner for freshness.
- Invariants that must hold live in the database: uniqueness, foreign keys, and not-null where the domain forbids absence. An application check alone will be bypassed by the next writer.
- Schema changes on populated tables expand, then contract. Add the new shape, write both, backfill, switch readers, then remove the old shape in a later story. Do not drop or rewrite a populated column in the same deploy as code that requires the new shape.
- Every new query has an access path. Add the index that matches the filter and the order, or show that an existing index covers it. The statement itself belongs to aidlc-sql.
- Names, types, and nullability follow the schema you are editing. Do not introduce a second convention for booleans, timestamps, or primary keys.
- Personal data uses the classification the project already uses. Do not add a free-text column that will collect secrets or identifiers "just in case."
- Migrations are forward-only files in the project's migration tool. Editing a migration that has already run is not a migration.

## Do this

1. State the invariant in a sentence and the constraint or transaction that enforces it.
2. Write the migration so the previous application version still runs while the new application rolls out.
3. Backfill in batches when the table is large. One unbounded `UPDATE` is an outage.
4. When the change adds a query, follow aidlc-sql for the statement and keep the index or migration in this skill.
5. Add a test that runs the migration against a representative row, including a row that is missing the new fact.

## Refuse

- A migration that locks a hot table with no plan for the lock.
- Test fixtures built from a production dump.
- Storing a secret, token, or raw credential in an application table.
- A query that returns an unbounded set to the caller.
