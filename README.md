# Screen Bookmark

Screen Bookmark is a Chrome extension that captures the current tab as a screenshot, extracts all visible text, and stores both in a searchable visual history. It is purpose-built for researchers, QA teams, and anyone who needs a pixel-perfect record of what they saw online.

## Features
- **One-click capture** – click the extension icon to grab a PNG of the visible tab and index the page URL, title, and extracted text automatically.
- **Searchable visual history** – browse your captures from `history.html`, complete with stats, rich filtering (full-text search, domain tags, and time ranges), and polished modals for screenshots and details.
- **Smart tagging** – add, rename, and reuse tags for fast grouping of related captures; tag suggestions appear as you type.
- **Dark theme + pop-up control** – toggle dark mode for the history dashboard and decide whether an in-page toast appears after each capture.
- **Flexible exports** – back up your data as JSON, HTML, or CSV right from the history page, or export individual captures when you need to share a single reference.
- **Thoughtful UX** – badge feedback, contextual notifications, and graceful error handling (quota warnings, restricted pages, etc.) keep the workflow smooth.

## Quick Start
1. Clone the repo: `git clone https://github.com/<you>/screen-bookmark.git`
2. Open Chrome and navigate to `chrome://extensions`
3. Enable **Developer mode**, click **Load unpacked**, and select the `extension` folder
4. Pin the "Screen Bookmark" icon; click it while visiting any page to save your first capture

## History Dashboard Tips
- Click the extension action's context menu → **View Screenshot History** or open `chrome-extension://<id>/history.html`
- Use the search bar to match against page titles, domains, and extracted text
- Filter by presets (today, last 7 days, etc.) or set a custom date range
- Open the details modal to manage tags, delete captures, or jump to the live page
- Export all filtered bookmarks or a single capture (JSON/HTML/CSV)

## Repository Structure
```
extension/
├── background.js      # Service worker: capture tab, extract text, save bookmarks, notifications
├── history.html       # Rich UI for browsing, filtering, and managing screenshots
├── history.css        # Styles for the history dashboard, modals, and dark theme
├── history.js         # Front-end logic: filters, tags, exports, modals, settings persistence
├── manifest.json      # Chrome extension manifest v3
└── icons/             # Action + notification icons (16/48/128 px)
```

## Development
- All source lives in plain JavaScript/CSS/HTML — no build step required
- Use `chrome.storage.local` inspection in DevTools to view saved bookmarks and settings
- During active development, keep the Extensions page open and click "Reload" next to Screen Bookmark to pick up any file changes

## Releases
Releases are produced from the `extension` directory. The GitHub Actions workflow (`.github/workflows/release.yml`) zips this folder and attaches the archive to every tagged release. You can also make a manual build by zipping the `extension` directory yourself if needed for Chrome Web Store submission.
