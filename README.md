# 🔥 SelectiveShred, a Local History Shredder

A Chrome extension that automatically deletes browsing history based on custom patterns. Selective, silent, secure.

![Extension Icon](icons/icon128.png)

## Features

- **Automatic shredding** — Set rules, forget about them, history cleans itself after a delay
- **Built-in categories** — Shopping, Medical, Adult, Financial (toggle as needed)
- **Custom patterns** — Add your own keywords or URL patterns with custom delays
- **Panic mode** — One-click instant deletion of all matching history + close tabs
- **Zero backend** — Everything stays on your device
- **Daily stats** — Track how many entries you've shredded

## Installation

### From Source (Developer Mode)
1. Download and extract the ZIP file
2. Open Chrome → `chrome://extensions/`
3. Enable "Developer mode" (toggle top-right)
4. Click "Load unpacked"
5. Select the extracted folder

### Chrome Web Store
*Coming soon*

## How It Works

1. Browse normally
2. Extension monitors history in real-time
3. Matches URLs against your enabled patterns
4. Waits specified delay (default: 5 minutes)
5. Deletes history entry automatically

## File Structure

```
local-history-shredder/
├── manifest.json          # Extension manifest
├── background.js          # Service worker (core logic)
├── popup/
│   ├── popup.html        # Main popup UI
│   ├── popup.css         # Popup styles
│   └── popup.js          # Popup logic
├── options/
│   ├── options.html      # Settings page
│   ├── options.css       # Settings styles
│   └── options.js        # Settings logic
├── icons/
│   ├── icon16.png        # Toolbar icon
│   ├── icon48.png        # Extension icon
│   └── icon128.png       # Store listing icon
└── README.md             # This file
```

## Privacy

- No data leaves your device
- No analytics, no tracking, no server
- Patterns stored locally in Chrome storage
- History data never transmitted

## Permissions

| Permission | Purpose |
|-----------|---------|
| `history` | Read and delete browsing history |
| `tabs` | Close matching tabs in Panic Mode |
| `storage` | Save user preferences and stats |
| `alarms` | Schedule delayed deletions |
| `browsingData` | Clear cookies/cache (optional) |
| `notifications` | Show deletion confirmations |

## Development

```bash
# Load in Chrome
# 1. Make changes to files
# 2. Go to chrome://extensions/
# 3. Click refresh icon on extension card
# 4. Test changes
```

## Default Rules

| Category | Delay | Patterns |
|----------|-------|----------|
| Shopping | 5 min | amazon, ebay, shopify, etsy, walmart... |
| Medical | 5 min | webmd, mayoclinic, healthline, nih.gov... |
| Adult | 2 min | pornhub, xvideos, xhamster, onlyfans... |
| Financial | 10 min | bank, chase, paypal, investing... (disabled by default) |

## Roadmap

- [ ] Firefox support
- [ ] Import/export rules
- [ ] Statistics dashboard with charts
- [ ] Keyboard shortcut for Panic Mode
- [ ] Whitelist/blacklist mode

## License

MIT License — feel free to modify and distribute.

---

**⚠️ Note:** This extension permanently deletes history. Use with caution.
