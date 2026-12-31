# Pending database changes (test-only)

These files are **not** in `supabase/migrations` on purpose, so nothing applies them to production automatically.
They were written and tested against an isolated local Postgres built from the live `oc_*` schema, with no customer data.

- `20261230_on_call_sos_parity.up.sql`: launch registry, safe booking request, nearest-first dispatch, fixes, live board
- `20261230_on_call_sos_parity.down.sql`: puts every changed function back exactly as it was and removes what was added

Applying them needs the founder's approval. The launch registry ships empty: every service stays closed until he opens it.

## Tests

`tests/transactions.py` runs the two-provider transaction checks against a local Postgres that has the `oc_*` schema, the up file and `tests/fixtures.sql` loaded (database `oct2`). It uses made-up `@qa.test` people only. Never point it at a live project.

## Starting list

The founder chose the starting services on 30 December 2026. `src/starting-services.json` (25 provider types) and the up file hold the same list, and a test fails if they differ. The launch registry points at that list, so nothing else can be opened. New services have no price until an admin sets one. Chosen does not mean open: every service still starts closed.
