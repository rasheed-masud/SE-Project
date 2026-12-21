# Day-wise Development Documentation — Days 1 to 4

Repository: `rasheed-masud/SE-Project`  
Project: Tic-Tac-Toe Full-Stack Game (Player vs Player + Player vs AI)  
Course: Software Engineering, Fall 2026 — Group 10  
Documentation owner: Muhammad Ahmad Qaim, Roll No. 51 (Backend & Architecture Lead)

## Purpose

These notes record the work completed in the first four days of the Sprint 4 execution plan
(`PROJECT_EXECUTION_PLAN.md`). Each day is documented with its objective, requirement traceability,
delivered files, implementation details, verification and known limitations. The official D1–D6
PDFs remain the authoritative course deliverables; these notes are the repository-level
implementation record and must stay consistent with them. The complete crosswalk is in
[DELIVERABLE-ALIGNMENT.md](DELIVERABLE-ALIGNMENT.md).

| Day | Date | Theme | Main evidence (commits) | Status |
| --- | --- | --- | --- | --- |
| [Day 1](DAY-1.md) | 19–20 Dec 2026 | Foundation, domain model and API contract | `e6760ad`, `df47c81`, `30075b5`, `5b15346`, `8efcf61`, `85e075f`, `63e923e` | Complete |
| [Day 2](DAY-2.md) | 20 Dec 2026 | Session/rules tests and mock-driven UI shell | `ebbc5b8`, `798a0c0`, `3e53d69`, `5d852d5` | Complete, tests pass |
| [Day 3](DAY-3.md) | 20 Dec 2026 | Submit-move flow and state-driven board rendering | `40842a5`, `4635143`, `6ccb8fe`, `35b6158`, `2847776`, `4479e96` | Complete, tests pass |
| [Day 4](DAY-4.md) | 21 Dec 2026 | Configure/Refresh wiring, HTTP server and AI fix | `299a0c3`, `e191aa4` | Complete (partial `I6`) |

## Deliverable basis

| Deliverable | What it fixes for these notes |
| --- | --- |
| D1 — Group Agreement | Ownership (Roll 51 = Backend & Architecture Lead), Definition of Done, documentation types, collaboration practices |
| D2 — Requirements Elicitation | User requirements `REQ-GAME-1`–`REQ-GAME-7`, `REQ-ADMIN-1`–`REQ-ADMIN-2` |
| D3 — System Requirements Specification | System requirement IDs (`REQ-GAME-1.1` … `REQ-ADMIN-2.1`), component map, error catalogue, NFRs |
| D4 — Risk Assessment | Seven risks/24 hazards and their mitigation: core first, API as contract, tests before merge, second reviewer, no document drift |
| D5 — Integration Plan | Tasks `I1`–`I8`, other tasks `O1`–`O4`, milestones `M1`–`M7`, contract-first parallel work |
| D6 — Testing | Seven NFR tests `3.1`–`3.7`; Roll 51 owns Test `3.5` (`NFR-PORT-2`) |

## Process guidance followed

* Work on a branch, open a PR for review, never push directly to `main` (D1 §3, `PROJECT_EXECUTION_PLAN.md` §5).
* Add specific files, not `git add .`; never commit build output, secrets or `.env` files.
* Compile and run tests before a PR is merged; reviewers check rules/AI changes (D4 mitigation).
* Freeze the API contract first; the frontend renders backend state and never computes rules (D5 `I1`).
* Update documentation in the same change as the feature (D1 §3); Definition of Done requires
  implementation, review, testing, interface compatibility and documentation.
* Day numbering differs between the two plans: D5 has eight working days and starts parallel work
  on Day 2, while `PROJECT_EXECUTION_PLAN.md` has seven days and labels the initial backend build
  as Day 1. Both references are retained and the difference is recorded in the crosswalk.

## How to verify the documented work

```bash
find src -name "*.java" > /tmp/sources.txt && javac -d out @/tmp/sources.txt
java -cp out tictactoe.test.Day2Test
java -cp out tictactoe.test.Day3Test
java -cp out tictactoe.api.GameHttpServer 8080
```

Mock UI: open `frontend/index.html` in a browser.  
Live UI: run the server, then open `frontend/index.html?live=1`.

## Conventions used in these notes

* `REQ-GAME-x` / `REQ-ADMIN-x` are the user requirements of D2; `REQ-GAME-x.y` /
  `REQ-ADMIN-x.y` are the system requirements of D3 §4.3.
* `I1`–`I8`, `O1`–`O4` and `M1`–`M7` come from D5 §2; tests `3.1`–`3.7` come from D6 §3.
* Component names follow the D3 architecture and the package map in `PROJECT_EXECUTION_PLAN.md`.
* Status values (`IN_PROGRESS`, `X_WON`, `O_WON`, `DRAW`) and error codes follow the D3 error
  catalogue (`REQ-ADMIN-2.1`, Table 1) and are serialized by `JsonUtil`.
