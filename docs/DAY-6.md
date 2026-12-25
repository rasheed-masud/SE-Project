# Day 6 — Error Handling & Responsive Polish

## Objective
Display clear backend error messages (`NOT_YOUR_TURN`, `CELL_OCCUPIED`, `GAME_ALREADY_FINISHED`, `GAME_ALREADY_STARTED`, `INVALID_NAME`, `NETWORK_ERROR`), handle stale sessions, and polish mobile layout.

## Delivered Changes
- `frontend/style.css` & `frontend/index.html`:
  - Added `.message.message-error` styling and `aria-live="polite"` on `#messageText`.
  - Improved `@media (max-width: 500px)` for full-width inputs/selects and stacked full-width `.button-row` buttons.
- `frontend/app.js`:
  - Updated `showError()` to apply `.message-error`, show `Error [CODE]: <message>`, and clear `localStorage` (`ttt_session_id`) on `GAME_NOT_FOUND`.
- `frontend/api.js`:
  - Aligned mock `INVALID_NAME` validation (`isValidMockName`) with backend `GameService.validateName()`.
- `frontend/README.md`:
  - Documented Day 6 progress.

## Verification
- Verified `INVALID_NAME` (`@@@`) and `GAME_ALREADY_STARTED` against `GameHttpServer` (`?live=1`), `INVALID_NAME` in mock mode, and `375x812` mobile viewport with zero horizontal overflow or console errors.
