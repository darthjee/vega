# Prove amd64 with a temporary CI job
Do this last, once `make standalone-smoke` passes locally on the host architecture.

1. Add a `standalone_smoke` job to `.circleci/config.yml`: `machine` executor
   (`ubuntu-2404:current`), checkout, `touch .env .env.prod`, `make standalone-smoke`. No tag
   filter, so it runs on the branch. No existing job requires it.
2. Push and wait for one green run. Fix what it finds.
3. Record the run's link in the pull request description.
4. Remove the job in a last commit. The pull request must not be merged with it.

## Files to Change
- `.circleci/config.yml` — temporary, no net change at merge
