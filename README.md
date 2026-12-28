# FromZero — Build Your Own X Explorer

FromZero is a lightweight, responsive index for exploring hands-on tutorials from [codecrafters-io/build-your-own-x](https://github.com/codecrafters-io/build-your-own-x).

## What it does

- Fetches the upstream README at runtime, with a fallback branch.
- Groups tutorials by category and detects likely implementation languages.
- Supports combined text search, category and language filters, and A–Z / Z–A sorting.
- Renders results progressively so large source indexes remain manageable.
- Provides refresh, loading, empty, and failure states.
- Keeps the last successfully loaded index visible if a later refresh fails.
- Includes keyboard shortcuts: press / to focus search and Escape to clear it.
- Uses no runtime dependencies.

## Run locally

Use a local HTTP server rather than opening the file directly:

    python -m http.server 8000

Then open http://localhost:8000.

## Test

The parser tests use only Node.js built-in modules:

    node test-parser.js

## Deploy

The GitHub Actions workflow runs the parser tests and deploys the repository to GitHub Pages after pushes to main. In repository Settings → Pages, select GitHub Actions as the deployment source if it is not already selected.

## Data source and limitations

Tutorial metadata is parsed from the upstream README when the page loads, so an internet connection is required. Language detection is heuristic: a tutorial may be assigned the wrong language or appear as Not specified. FromZero is an independent explorer and is not affiliated with the upstream project.
