![Zero Spoiler](docs/images/banner.png)

# Zero Spoiler

Chrome extension that hides leaks and spoilers of the films and series you choose, on X and Instagram.

You type a film's name. Zero Spoiler reads about it on Wikipedia, builds a profile with AI, and then checks posts as you scroll. Leaked footage, download links and spoilers of your titles are covered. Hype, reviews and official promo stay visible.

## Install

```
npm install
npm run build
```

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick the `dist` folder (or a copy of it, such as `Downloads\zero-spoiler`).
3. Pin the Zero Spoiler icon from the puzzle-piece menu.

After changing code, run `npm run build` again and press the reload button on the extension card.

## First use

![How to use Zero Spoiler](docs/images/how-to-use.png)

1. Click the icon and paste your free Gemini key from https://aistudio.google.com/apikey. The key is checked with Google before it is saved, and it is stored only in this browser.
2. Press **Add your first title**, type a film or series name and press **Fill with AI**.
3. Pick the right Wikipedia match. In a few seconds the profile is filled in: other names (including other-language titles), hashtags, cast, leak words and spoiler words.
4. Check or edit the fields and press **Save**.

The AI's secret spoilers are never shown to you, only how many were added. You can add your own spoiler lines.

## What you see on X and Instagram

| State | Looks like | Buttons |
|---|---|---|
| Checking | Shimmering skeleton over the image or text | none |
| Leak hidden | Black cover, red film or download icon, "Leaked footage hidden" or "Download link hidden" | **Show anyway**, **Not a leak** |
| Spoiler hidden | Black cover or text bars, amber speech-bubble icon, "Spoiler hidden" | **Show anyway** / **Reveal**, **Not a leak** / **Not a spoiler** |
| Couldn't check | Black cover, amber warning icon and the reason (for example a quota error) | **Retry**, **Show anyway** |
| Safe | The post, unchanged | none |

Posts are checked about 1,500 px before they reach the screen, so most are already decided when you scroll to them. **Not a leak** is remembered for that post until Chrome is closed, and saved as feedback.

## The popup

| Screen | What it does |
|---|---|
| First run | Paste the Gemini key |
| Home | On/off switch, today's counts, free quota bar, your titles, recently hidden posts, **Pause on this site**, **Change key** |
| Title | **Fill with AI**, edit names, cast, your own spoilers, leak and spoiler words, reference stills and approved promo images |

Today's counts:

| Tile | Counts |
|---|---|
| Checked today | Posts the background finished deciding today. Posts decided on the page without the AI, posts answered from the cache and failed checks are not counted yet. |
| Hidden | Posts hidden as a leak, download link or spoiler |
| Sent to AI | Posts checked by the Decisions API; this is what uses your free quota |

The quota bar compares **Sent to AI** with the free tier's 10,000 checks a day. Google does not report the real remaining quota, so this number is for guidance.

## How it works

![How Zero Spoiler works](docs/images/architecture.png)

## How a post is decided

1. **Page guard (free, instant).** Reads the post's text, images and video poster. A post goes to the AI only if its text names one of your titles (title, other names, hashtags, cast), contains one of the title's leak or spoiler words, or has an image or video. Everything else is shown right away.
2. **Cache.** A post decided before (refresh, repost, scrolling back) is answered instantly until Chrome is closed (at most 7 days). Editing or removing a title clears the cache.
3. **Decisions API.** One request per post with three choice questions:
   - `which_title`: one of your titles, or `none`
   - `content_type`: `leaked_footage`, `piracy_link`, `spoiler`, `official_promo`, `discussion` or `unrelated`
   - `plot_reveal`: `reveals_plot` or `no_plot_reveal`
4. **Rule.** Hide when the post is about one of your titles and the AI chose a leak (`leaked_footage`, `piracy_link`) or a spoiler (`spoiler`, `reveals_plot`). Otherwise show. The decision uses the AI's choices; the percentage on the cover is information only.

Sent to the AI with each check: the post text (up to 1,000 characters), up to 2 images resized to 768 px, and your title profiles including secret spoilers. Reference stills and promo images are added only when the post has an image and its text names no title.

## How a title profile is built

1. **Wikipedia search** finds the page you mean (films and series first).
2. **Wikipedia article** gives the summary, plot, cast and other-language titles (first 20,000 characters, plot and cast first).
3. **`gemini-3.5-flash-lite`** writes the profile as strict JSON: name, year, status, other names, hashtags, cast, spoilers, leak words and spoiler words, in English and the title's own languages.
4. **`gemini-decision-1`** asks a yes/no choice for every other name, hashtag and spoiler, and drops the ones it rejects (for example `#MCU` for one Marvel film).

## No fallbacks

When something goes wrong, Zero Spoiler says so instead of guessing:

- AI error, quota error, missing key, failed image download or extension not responding: the post stays covered with **Couldn't check** and a **Retry** button. Failed checks are never cached.
- Incomplete or invalid AI answers are rejected with a message naming what is missing.
- If the profile writer or the profile check fails, **Fill with AI** shows the error and nothing is saved.
- Only one writer model is used; there is no second model to fall back to.

Retries on 429 and 503 repeat the same request; they are not a fallback.

## Commands

| Command | What it does |
|---|---|
| `npm run build` | Builds the extension into `dist/` |
| `npm run watch` | Rebuilds on every change |
| `npm run typecheck` | Checks types |
| `npm test` | Runs the unit tests |
| `npm run check` | Typecheck + tests + build |
| `npm run live-check -- "Film name"` | Runs the real pipeline with your key: builds a profile and checks four sample posts (needs `GEMINI_API_KEY`) |
| `npm run icons` | Exports the toolbar icons from `assets/icons/icon.svg` |
| `npm run docs-images` | Renders the README images in `docs/images/` from their SVG files |

On Windows, `npm test` runs Vitest from the upper-case drive path (`D:\`), because Vitest breaks when the drive letter's case differs.

## Project structure

| Part | Folder | Job |
|---|---|---|
| Popup | `src/popup` | First run, home and title screens |
| Page guard | `src/content` | Finds posts on X and Instagram, covers them while checking, hides or shows them |
| Background | `src/background` | Title research and post checks, AI clients, storage repositories, request queue, verdict cache |
| Domain | `src/domain` | Entities (post, title profile, verdict, …), the hide rule and the questions; no Chrome code |
| Infra | `src/infra` | Chrome storage, messaging and HTTP |
| UI kit | `src/ui` | Icons, skeletons and the black theme |
| Tests | `tests` | Unit tests and the live check |

## Testing in Chrome

- **By hand:** load `dist` with **Load unpacked** and scroll X and Instagram while logged in.
- **With the official Chrome DevTools CLI** (`npm i chrome-devtools-mcp@latest -g`): start a visible test browser with `chrome-devtools start --headless=false --categoryExtensions=true --pageIdRouting=true`, then `chrome-devtools install_extension "<path to dist>"`. Use `list_pages`, `take_screenshot` and `list_console_messages` to check results, and `chrome-devtools stop` when done.
- **Consoles:** the extension's background log is under `chrome://extensions` → Zero Spoiler → **service worker**. Page errors are in the X or Instagram tab's DevTools console. Popup errors: right-click the icon → **Inspect popup**.

## Limits

- X and Instagram change their page layout often. Post detection lives in `src/content/adapters/` and may need updating.
- Videos are checked by their poster image, not by frames from the video.
- The free Gemini tier has daily limits. When they run out, posts show **Couldn't check** until the next day.
