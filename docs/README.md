# Day-wise Development Documentation — Days 1 to 4

Repository: `rasheed-masud/SE-Project`  
Project: Tic-Tac-Toe Full-Stack Game (Player vs Player + Player vs AI)  
Course: Software Engineering, Fall 2026 — Group 10  
Documentation owner: Muhammad Ahmad Qaim, Roll No. 51 (Backend & Architecture Lead)

## Purpose

These notes record the work completed in the first four days of the Sprint 4 execution plan
(`PROJECT_EXECUTION_PLAN.md`). Each day is documented separately with its objective, requirements
coverage, delivered files, implementation details, verification commands and known limitations.
The official D1–D6 PDFs remain the authoritative course deliverables; this folder only adds a
day-by-day implementation record for the repository.

| Day | Date | Theme | Main evidence (commits) | Status |
| --- | --- | --- | --- | --- |
| [Day 1](DAY-1.md) | 19–20 Dec 2026 | Foundation, domain model and API contract | `e6760ad`, `df47c81`, `30075b5`, `5b15346`, `8efcf61`, `85e075f`, `63e923e` | Complete |
| [Day 2](DAY-2.md) | 20 Dec 2026 | Session/rules tests and mock-driven UI shell | `ebbc5b8`, `798a0c0`, `3e53d69`, `5d852d5` | Complete, tests pass |
| [Day 3](DAY-3.md) | 20 Dec 2026 | Submit-move flow and state-driven board rendering | `40842a5`, `4635143`, `6ccb8fe`, `35b6158`, `2847776`, `4479e96` | Complete, tests pass |
| [Day 4](DAY-4.md) | 21 Dec 2026 | Configure/Refresh wiring, HTTP server and AI fix | `299a0c3`, `e191aa4` | Complete |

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

* `REQ-GAME-x` and `REQ-ADMIN-x` references come from `Deliverable 2.pdf`.
* Component names (`GameService`, `GameRulesEngine`, `SessionStore`, `AIOpponent`, `GameHttpServer`)
  follow the D3 architecture and the package map in `PROJECT_EXECUTION_PLAN.md`.
* `I1`–`I8` references come from `Deliverable 5.pdf` (Integration Plan).
* Status values (`IN_PROGRESS`, `X_WON`, `O_WON`, `DRAW`) and error codes are the shared
  frontend/backend contract serialized by `JsonUtil`.
