# Submission checklist

| Item | Status |
| --- | --- |
| GitHub repository is public or shared with the reviewer | Confirm yourself. Remote is https://github.com/kreddy12-byte/StockPilot |
| Branch `main` | Verified locally. The initial commit is `4eff958`. Later documentation commits are on `main`. |
| 71 source files, README, and both lockfiles committed | Verified |
| `server/.env` not committed | Verified by ignore rule and file list |
| README can be followed on Windows | Matches the project |
| API tests, 21 passed | Last run on record before the commit. Not re-run for this folder |
| Frontend production build | Passed on record before the commit. Not re-run for this folder |
| Login screenshot | `screenshots/01-login.png` |
| Dashboard, products, product details, stock, and movements screenshots | Saved in `screenshots/` after the UI session |
| 2–3 minute demo video | Script is in `demo-walkthrough.md`. No recording tool for the live app |
| AI development activities | Written in `ai-development-activities.md`. Implementation was completed with AI assistance. Code0 later audited stock handling, authentication, rate limiting, and tests. It noted potential stock-update concurrency concerns, could not run tests because MongoDB was unavailable, and stopped a concurrency investigation when its OpenRouter quota was exhausted. No Code0 implementation was completed or independently verified. |
| Submission message | Draft in `submission-message.md`. Remains in the evidence ZIP, not in the GitHub commit. |
| Files intended for GitHub | `README.md`, `submission/ai-development-activities.md`, `submission/checklist.md`, `submission/verification.md`, `submission/demo-walkthrough.md`, and `submission/screenshots/` |
| Files kept out of the GitHub commit | `ui-session.md` and `submission-message.md`. They remain in the evidence ZIP. |

## Still open

1. Record the walkthrough from `demo-walkthrough.md` with a screen recorder. No live recording tool was available here.
