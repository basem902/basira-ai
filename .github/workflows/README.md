# CI Workflows

## `ci.yml`

Runs on every push to `main`, every pull request, and can be
triggered manually via the Actions tab (`workflow_dispatch`).

### Jobs

- **lint-and-typecheck** — installs deps, runs `tsc --noEmit`, then
  `npm run lint` (skipped if the script is missing). Gate for the
  other jobs.
- **unit-tests** — runs `vitest run` and uploads the `coverage/`
  directory as an artifact when present. Depends on typecheck.
- **build** — runs `next build` with placeholder Supabase env vars so
  the build completes without real secrets. Depends on typecheck.

### Manual runs

From the GitHub UI: Actions -> CI -> Run workflow -> pick a branch.

### Concurrency

Duplicate runs on the same ref are cancelled automatically via the
`ci-${{ github.workflow }}-${{ github.ref }}` concurrency group.
