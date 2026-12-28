# Development Documentation — Days 1 to 7

Repository: `rasheed-masud/SE-Project`  
Project: Tic-Tac-Toe Full-Stack Game (Player vs Player + Player vs AI)  
Course: Software Engineering, Fall 2026 — Group 10

## Purpose

These notes record the Sprint 4 implementation across Days 1–7 of `PROJECT_EXECUTION_PLAN.md`, alongside the API contract, backend architecture, and testing documentation. The official `Deliverable 1.pdf`–`Deliverable 6.pdf` files remain the authoritative course deliverables.

## Core Reference Docs
- [API.md](API.md) — Endpoint contract, JSON shapes, and error catalogue
- [BACKEND.md](BACKEND.md) — Package map, `REQ-GAME-3.1` / `REQ-GAME-6.1` flows, and design notes
- [TESTING.md](TESTING.md) — Unit tests, HTTP endpoint checks, and Day 7 E2E verification

## Day-by-Day Log

| Day | Theme | Status |
| --- | --- | --- |
| [Day 1](DAY-1.md) | Foundation, domain model and API contract | Complete |
| [Day 2](DAY-2.md) | Session/rules tests and mock-driven UI shell | Complete, tests pass |
| [Day 3](DAY-3.md) | Submit-move flow and state-driven board rendering | Complete, tests pass |
| [Day 4](DAY-4.md) | Configure/Refresh wiring, HTTP server and AI fix | Complete, verified live |
| [Day 5](DAY-5.md) | Moves, restart, PvAI auto-reply, and pending board lock | Complete, verified live |
| [Day 6](DAY-6.md) | Error banner styling, validation parity, and mobile polish | Complete, verified live |
| [Day 7](DAY-7.md) | Full E2E integration tests, run notes, and final cleanup | Complete, all checks pass |

## How to verify

```powershell
# Windows (PowerShell): run all backend + frontend tests
.\scripts\test.ps1

# Linux / macOS
./scripts/test.sh
```

Or manually:
```bash
mkdir -p out && find src -name "*.java" > out/sources.txt && javac -d out @out/sources.txt
java -cp out tictactoe.test.AllTests
node --test frontend/tests/mock-api.test.js frontend/tests/sounds.test.js
java -cp out tictactoe.api.GameHttpServer 8080
```

- Mock UI: open `frontend/index.html` or `http://localhost:8765/` (no backend needed)
- Live UI: start `GameHttpServer` and open `http://localhost:8765/?live=1` (deployed backend: add `&api=https://your-backend`)
- Step-by-step playing instructions: see "How to Play" in the [root README](../README.md)
- Publishing/deployment: see "Deployment & Publishing" in the [root README](../README.md)
