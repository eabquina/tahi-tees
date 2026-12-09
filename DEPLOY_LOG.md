T0: 2026-12-09T00:30:36Z
- 00:30:46Z Step 0 (read prompt/skill/notes): done
- 00:30:46Z Step 1 Preflight: start
  - whoami: eabquina, team eabquina. gh: signed in as eabquina. Repo eabquina/tahi-tees: free. Project tahi-tees: free (6 projects, none named tahi-tees). create_database available; 3 of 5 databases used.
- 00:30:58Z Step 1 Preflight: end, pass
- 00:30:58Z Step 2 Build app: start
  - Local check against a throwaway Postgres: migration + seed took 52 ms (90 SKUs, 25 POs, 120 SOs, 487 stock movements, database 9.5 MB). Smoke script: 11/11 PASS. PO receive and SO deliver tested by hand.
- 00:38:30 Step 2 Build app: end, pass
- 00:38:30 Step 3 Local gates: start
  - typecheck: pass. lint: pass. tests: 11/11 pass. `env -u DATABASE_URL pnpm build`: pass. Secret search of the staged diff: no matches.
- 00:38:42 Step 3 Local gates: end, pass
- 00:38:45 Step 4 Repository: start
  - gh repo create eabquina/tahi-tees --public: pushed main @ 47cdbf7. list_repos shows it.
- 00:38:58 Step 4 Repository: end, pass
- 00:38:58 Step 5 Project: start
  - create_project: slug `tahi-tees` (no suffix; get_project confirms), node 22.x, region sin1. Deployment dpl_z63xpo36 @ 47cdbf7: queued 00:39:02, READY 00:44:41 (pnpm install was slow, npm registry downloads at 5–50 KiB/s).
  - https://tahi-tees.bosslabs.sh/api/health → 200 {db: not-configured} (boots without DATABASE_URL). The per-deployment address tahi-tees-z63xpo36.bosslabs.sh answers 404 "Nothing is deployed at this address yet."
- 00:46:28 Step 5 Project: end, pass
- 00:46:28 Step 6 Database: start
  - create_database tahi-tees-db (sin1, project tahi-tees): created sto_l8vyugp9. list_env_vars shows DATABASE_URL (sensitive, production). get_repo_head: main @ 47cdbf7.
  - redeploy → dpl_bm83gkzs @ 47cdbf7, queued 00:46:39.
  - dpl_bm83gkzs READY 00:51:05 @ 47cdbf7 (matches get_repo_head), aliased to tahi-tees.bosslabs.sh.
- 00:51:12 Step 6 Database: end, pass
- 00:51:12 Step 7 Prove: start
  - /api/health 200 {db: ok, migration 0001_init = latest, seeded: true}. Smoke `node scripts/smoke.mjs https://tahi-tees.bosslabs.sh`: 11/11 PASS, exit 0 (test orders SO-0121 confirmed, SO-0122 refused with 409).
- T_LIVE: 2026-12-09T00:51:13Z
- 00:51:19 Step 7 Prove: end, pass

## Report
- Live: https://tahi-tees.bosslabs.sh (slug not suffixed)
- Repo: https://github.com/eabquina/tahi-tees (public)
- Deployed commit: 47cdbf7346b639a980e479ac945baa779f3e0acf (dpl_bm83gkzs, READY 00:51:05Z)
- T0 00:30:36Z → T_LIVE 00:51:13Z = 20.6 minutes

| Step | Start (UTC) | End (UTC) | Took |
|---|---|---|---|
| 1 Preflight | 00:30:46 | 00:30:58 | 0m12s |
| 2 Build app | 00:30:58 | 00:38:30 | 7m32s |
| 3 Local gates | 00:38:30 | 00:38:42 | 0m12s |
| 4 Repository | 00:38:45 | 00:38:58 | 0m13s |
| 5 Project + first deploy | 00:38:58 | 00:46:28 | 7m30s |
| 6 Database + redeploy | 00:46:28 | 00:51:12 | 4m44s |
| 7 Health + smoke | 00:51:12 | 00:51:19 | 0m07s |

Not done or not verified:
- No pages were checked in a browser; the smoke script checked status codes and seeded text only.
- The per-deployment addresses (tahi-tees-<id>.bosslabs.sh) answer 404; only tahi-tees.bosslabs.sh was tested, as instructed.
- The smoke run wrote to the live database: SO-0121 (confirmed, TT-PLAIN-BLK-M 44 → 42) and SO-0122 (draft, refused). Nothing was removed.
- The first build spent about 5 minutes on a slow npm registry; nothing was changed for it.
- This log commit is newer than the deployed commit; it only changes DEPLOY_LOG.md and was not redeployed.

## UI upgrade (2026-12-09)

- 00:58:35Z: commit c5b08f1 pushed; `redeploy` from dpl_bm83gkzs started dpl_1okaoedj on c5b08f1, which matches the repo head.
- 01:06:48Z: dpl_1okaoedj READY, aliased to tahi-tees.bosslabs.sh.
- Health: 200, db ok, seeded, migration 0001_init.
- Smoke: 11/11 passed, exit 0. It created SO-0123 (confirmed) and SO-0124 (a draft, refused) on live data.
- Visual check: the live dashboard shows the new sidebar, the sales chart and the stat tiles.
- Changes: a navy sidebar with active state; Archivo Variable type; a 30-day daily sales chart and best sellers on the dashboard; stock bars against the reorder level; T-shirt colour swatches; SKU tags; an order progress stepper; and shared button and field styles. Also fixed: Tailwind's `grid` utility had stopped `table.grid` from filling the width.
