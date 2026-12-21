# Deliverable and Guidance Alignment (Days 1–4)

This crosswalk shows how the repository work and the day-wise notes relate to the official D1–D6
deliverables and to `PROJECT_EXECUTION_PLAN.md`. The PDFs remain authoritative; any conflict must
be resolved in favour of the PDFs and recorded here.

## 1. Deliverable coverage

| Deliverable | Requirement on the process | Where addressed now |
| --- | --- | --- |
| D1 — Group Agreement | Ownership, Definition of Done, seven documentation types, meetings and reviews | `docs/README.md` (process rules), each day note (author, PR, tests, docs updated) |
| D2 — Requirements Elicitation | `REQ-GAME-1`–`7`, `REQ-ADMIN-1`–`2` | Section 2 of each day note; mapping table below |
| D3 — SRS | System requirements `REQ-GAME-x.y`, `REQ-ADMIN-x.y`, components, error catalogue, NFRs | Sections 2–4 of each day note; mapping table below |
| D4 — Risk Assessment | Seven risks/24 hazards, core-first, contract checks, tests before merge, second reviewer, no doc drift | Day 1/2/3/4 compliance sections; branch + PR evidence |
| D5 — Integration Plan | `I1`–`I8`, `O1`–`O4`, `M1`–`M7`, contract-first parallel work | Task/milestone status table below |
| D6 — Testing | Seven NFR tests `3.1`–`3.7`; Roll 51 owns `3.5` | Test readiness table below |

Documentation types required by D1 §3: README (root README still minimal — pending), Setup Guide
(`frontend/README.md`, run commands in the day notes), User Guide (`frontend/README.md`), API
Documentation (Day 1 §4 and `JsonUtil`), Architecture Notes (Day 1 §3), Testing Documentation
(Day 2/3 verification and this crosswalk), Development Guide (`PROJECT_EXECUTION_PLAN.md` §5).
A single consolidated `README.md`, `docs/API.md`, `docs/BACKEND.md` and `docs/TESTING.md` are still
outstanding as named documents; their content currently exists across these day notes.

## 2. D2 → D3 → code traceability

| D2 | D3 | Implementation | Evidence |
| --- | --- | --- | --- |
| `REQ-GAME-1` | `REQ-GAME-1.1` | `GameMode`, `GameService.createGame`, `/api/createGame` | Day 1, Day 4 |
| `REQ-GAME-2` | `REQ-GAME-2.1`, `5.2` | `Player`, `Symbol`, `configurePlayers`, `Scoreboard` | Day 1, Day 4 |
| `REQ-GAME-3` | `REQ-GAME-3.1`, `3.1a/b/c` | `GameService.submitMove`, `GameRulesEngine`, `JsonUtil` | Day 3 |
| `REQ-GAME-4` | `REQ-GAME-4.1` | `GameRulesEngine.validateMove`, `ErrorCode` | Day 2, Day 3 |
| `REQ-GAME-5` | `REQ-GAME-5.1`, `5.2` | `evaluateBoard`, `recordResultOnce`, `Scoreboard` | Day 2, Day 3 |
| `REQ-GAME-6` | `REQ-GAME-6.1`, `6.1b` | `AIOpponent`, `playAiMove`, `maybePlayAiFirst` | Day 1, Day 4 |
| `REQ-GAME-7` | `REQ-GAME-7.1` | `GameService.restart`, Restart button | Day 1, Day 3/4 |
| `REQ-ADMIN-1` | `REQ-ADMIN-1.1` | `SessionStore`, `getState`, authoritative server state | Day 1, Day 4 |
| `REQ-ADMIN-2` | `REQ-ADMIN-2.1` (Table 1) | `ErrorCode`, `GameException`, `JsonUtil.errorJson` | Day 1, Day 4 |

## 3. D5 integration tasks and milestones (status at end of Day 4)

| Task | D5 days | Milestone | Status |
| --- | --- | --- | --- |
| `I1` Internal API contract | 1 | `M1` end Day 1 | Done — contract in Day 1 §4 and `JsonUtil` |
| `I2` Core Game Engine and API | 2–3 | `M2` end Day 3 | Done — code Day 1, tests Day 2/3 |
| `I3` AI opponent | 4–5 | – | Partial — code Day 1, block fix Day 4; black-box test pending (`I7`) |
| `I4` Frontend UI on mock API | 2–4 | `M3` end Day 4 | Done — UI shell, state render, mock parity |
| `I5` Administration features | 4–5 | – | Partial — state/getState/errors/CORS present; verification pending |
| `I6` Frontend-backend connection | 5–6 | `M4` end Day 6 | Started early on Day 4 (Create/Configure/GetState); `M4` not claimed |
| `I7` Black-box API testing | 6 | `M5` end Day 6 | Pending — D6 Tests `3.1`–`3.7` |
| `I8` E2E testing and release candidate | 7–8 | `M6` end Day 8 | Pending |
| `O1` Write D5 / `O2` Peer-review D5 | 1–2 / 8 | `M7` end Day 2 | Handled as official deliverables outside the repository |
| `O3` Mid-sprint meeting | 4 | – | Outside repository evidence |
| `O4` DF documentation and repository update | 7–8 | – | Pending |

Day numbering differs by plan: D5 defines eight working days and starts parallel backend/frontend
work on Day 2; `PROJECT_EXECUTION_PLAN.md` defines seven days and labels the initial backend build
as Day 1. The repository commits and these notes use the execution-plan labels.

## 4. D6 test readiness

| Test | Requirement | Type | Status at end of Day 4 |
| --- | --- | --- | --- |
| `3.1` | `NFR-USAB-1` Messages clear, actionable, ≤150 chars | Acceptance | Messages implemented; formal acceptance test pending (`I7`) |
| `3.2` | `NFR-ROB-2` Duplicate requests cannot corrupt a session | Reliability | UI guard + serialized service; exact duplicate error code unverified |
| `3.3` | `NFR-SCAL-1` ≥100 simultaneous sessions | Performance stress | Not run; in-memory store with 60-minute TTL exists |
| `3.4` | `NFR-PERF-1` 200 ms for 95% of requests | Performance load | Not measured |
| `3.5` | `NFR-PORT-2` Configured-origin CORS (owner: Roll 51) | Integration | CORS headers implemented; browser test with configured origins pending |
| `3.6` | `NFR-ACC-1` All 5,478 reachable board positions | Back-to-back | Sample win/draw tests pass; exhaustive comparison pending |
| `3.7` | `NFR-MAINT-1` Separate rules/AI/session modules | Regression | Module separation present; code-level regression check pending |

## 5. Known deviations and follow-up

1. D3 `REQ-GAME-3.1/EXCEPTION 3` expects a duplicate move to be rejected as `CELL_OCCUPIED`;
   the current synchronized implementation can reject the same symbol as `NOT_YOUR_TURN` because
   the turn has already passed. `I7`/Test `3.2` must verify and align this behaviour.
2. `NFR-PORT-2` asks for configured web origins; `GameHttpServer` currently uses `*`. Restrict or
   make it configurable before the formal integration test.
3. `REQ-ADMIN-1.1` says Get Game State does not change the session. `getState` only refreshes the
   activity timestamp (TTL), not game data; document this explicitly in the API notes.
4. D4 calls for verifying the rules against all 5,478 reachable positions before every merge.
   Only representative cases are covered so far; the exhaustive check belongs to `I7`/Test `3.6`.
5. D6 prefers tests designed by a member who did not write the part under test. The Day 2/Day 3
   harnesses were written by the backend owner; formal D6 tests must use independent designers.
6. Sessions are in-memory and lost on server restart; D3 does not require persistence, but the
   limitation must stay visible in the user/setup documentation.
7. The root `README.md` and the named `docs/API.md`, `docs/BACKEND.md`, `docs/TESTING.md` files
   from `PROJECT_EXECUTION_PLAN.md` §3 are still to be created before the final release.

## 6. Rules to keep following

* Treat D2/D3 requirement IDs and the `JsonUtil` field names as a locked contract; any change is
  reviewed by both backend and frontend owners (`D5 I1`, execution plan §4).
* Work on a feature branch, open a PR, review only owned files, compile and run tests before merge,
  and never commit build output, secrets or unrelated files (D1 §3, execution plan §5).
* Update documentation in the same change as the feature; do not claim a D5 milestone or D6 test
  as complete until its evidence exists (D1 Definition of Done, D4 doc-drift mitigation).
* Mark each future day note with its D2/D3 requirements, D5 task/milestone and D6 test status.
