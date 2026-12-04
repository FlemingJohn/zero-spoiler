![Zero Spoiler](docs/images/banner.png)

# Zero Spoiler

**Scroll X and Instagram without seeing a single leak or spoiler of the films you are waiting for.**

Type a film's name once. Zero Spoiler learns everything about it, then quietly covers leaked footage, download links and spoilers before they reach your screen, while hype, reviews and official trailers stay visible.

## Problem

- **Leaks spread in hours.** Cam recordings, pirated clips and "full movie" links of new releases flood X and Instagram, often before the film is even out.
- **Spoilers do not name the film.** "Can't believe the dad was behind everything" gives the twist away without a title, a hashtag or a keyword to mute.
- **Muting words is not enough.** Mute lists miss screenshots with no caption, posts in other languages, nicknames, character names and new slang.
- **Fans have to stay off social media** until they have watched the film.

## Solution

Zero Spoiler is a Chrome extension that reads each post the way a careful friend would, and only for the titles you choose.

- **One name is enough.** Type the film; Zero Spoiler reads its Wikipedia article and an AI builds a profile: other names in other languages, hashtags, cast, the secret plot points, and the leak and spoiler slang people use for it.
- **Checks before you see.** Posts are checked about one screen ahead, so leaks are covered before you scroll to them.
- **Understands meaning, not keywords.** Gemini's Decisions AI judges the text and images of each post: is it about your title, is it a leak or a spoiler, does it reveal the plot?
- **Hides only what matters.** Leaked footage, download links and spoilers of your titles are covered. Hype, reviews and official promo stay visible.
- **Honest when unsure.** If a check fails, the post stays covered with the reason and a **Retry** button.
- **Free.** Runs on the Gemini free tier with your own key.

What you see on the feed:

| State | Looks like | Buttons |
|---|---|---|
| Checking | Shimmering skeleton over the image or text | none |
| Leak hidden | Black cover, red film or download icon | **Show anyway**, **Not a leak** |
| Spoiler hidden | Black cover or text bars, amber speech-bubble icon | **Reveal**, **Not a spoiler** |
| Couldn't check | Amber warning with the reason | **Retry**, **Show anyway** |
| Safe | The post, unchanged | none |

## Architecture

![How Zero Spoiler works](docs/images/architecture.png)

**A · Adding a title**

1. The popup sends the film's Wikipedia page to the background.
2. Wikipedia provides the summary, plot, cast and other-language titles.
3. `gemini-3.5-flash-lite` writes the profile as strict JSON.
4. `gemini-decision-1` answers a yes/no choice for every other name, hashtag and spoiler, and drops the ones it rejects (for example `#MCU` for a single Marvel film).

**B · Scrolling the feed**

1. The page guard finds each post on X or Instagram and reads its text, images and video poster.
2. A free local check decides which posts need the AI: posts that name your title, use its leak or spoiler words, or contain media. Everything else is shown right away.
3. `gemini-decision-1` answers three choice questions for the post:
   - `which_title`: one of your titles, or `none`
   - `content_type`: `leaked_footage`, `piracy_link`, `spoiler`, `official_promo`, `discussion` or `unrelated`
   - `plot_reveal`: `reveals_plot` or `no_plot_reveal`
4. The post is hidden when it is about your title and the AI chose a leak or a spoiler; otherwise it is shown. Decisions are cached, so a post seen again is instant.

| Part | Folder | Job |
|---|---|---|
| Popup | `src/popup` | First run, home and title screens |
| Page guard | `src/content` | Finds posts, covers them while checking, hides or shows them |
| Background | `src/background` | Title research, post checks, AI clients, storage, request queue, cache |
| Domain | `src/domain` | Entities, questions and the hide rule; no Chrome code |
| Infra | `src/infra` | Chrome storage, messaging and HTTP |
| UI kit | `src/ui` | Icons, skeletons and the black theme |

## Tech stack

| Area | Technology |
|---|---|
| Platform | Chrome Extension, Manifest V3 (service worker, content script, popup) |
| Language | TypeScript (strict) |
| Build | esbuild |
| Tests | Vitest |
| Post decisions | Gemini Decisions API, `gemini-decision-1` |
| Profile writing | Gemini API, `gemini-3.5-flash-lite` with a JSON schema |
| Film facts | Wikipedia API (no key needed) |
| UI | Plain DOM, Shadow DOM overlays, SVG icons and skeletons, CSS animations |
| Font | Geist and Geist Mono |
| Images | resvg (toolbar icons and README images) |

## Local setup

![How to use Zero Spoiler](docs/images/how-to-use.png)

### 1. What you need

| Tool | Version | Get it |
|---|---|---|
| Google Chrome | Any recent version | https://www.google.com/chrome |
| Node.js (includes npm) | 22 or newer | https://nodejs.org |
| Git | Any recent version | https://git-scm.com |
| Google account | For the free Gemini key | https://accounts.google.com |

### 2. Get a free Gemini API key

Pick one of the two ways.

**Option A: on the website**

1. Open https://aistudio.google.com/apikey and sign in with your Google account.
2. Press **Create API key**. Accept the terms if asked.
3. Copy the key. It starts with `AIza`.

**Option B: with the Google Cloud CLI**

1. Install the CLI from https://cloud.google.com/sdk/docs/install.

2. Sign in:

   ```
   gcloud auth login
   ```

3. Create a project. The id must be unique, so add your own number:

   ```
   gcloud projects create zero-spoiler-12345 --name="Zero Spoiler"
   ```

4. Make it the active project:

   ```
   gcloud config set project zero-spoiler-12345
   ```

5. Turn on the Gemini API and the API key service:

   ```
   gcloud services enable generativelanguage.googleapis.com apikeys.googleapis.com
   ```

6. Create a key that only works for the Gemini API:

   ```
   gcloud services api-keys create --display-name="zero-spoiler" --api-target=service=generativelanguage.googleapis.com
   ```

7. Find the key's name:

   ```
   gcloud services api-keys list --format="value(name)"
   ```

8. Show the key, using the name from step 7:

   ```
   gcloud services api-keys get-key-string <name-from-step-7> --format="value(keyString)"
   ```

Do not link a billing account to this project. Without billing it stays on the free tier; with billing, Gemini asks for prepaid credit and refuses requests until you add some.

The free tier needs no credit card. Keep the key private: do not commit it, post it or share screenshots of it. On the free tier Google may use what is sent to improve its products.

### 3. Get the code and install

```
git clone <repository-url>
cd zero-spoiler
npm install
```

### 4. Generate the extension

```
npm run build
```

This creates the `dist/` folder. That folder is the Chrome extension:

```
dist/
├─ manifest.json
├─ background.js        AI checks and title research
├─ content.js           page guard for X and Instagram
├─ content.css
├─ popup/               popup.html, popup.js, popup.css
├─ fonts/               Geist, Geist Mono
└─ icons/               16, 32, 48 and 128 px
```

### 5. Load it in Chrome

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Press **Load unpacked** and pick the `dist` folder.
4. Open the puzzle-piece menu in the toolbar and pin **Zero Spoiler**.

### 6. Connect your key

Click the Zero Spoiler icon, paste your key into **Your free Gemini key** and press **Start**. The key is tested with Google before it is saved, and it is stored only in this browser.

### 7. Add your first title

1. Press **Add your first title**.
2. Type a film or series name and press **Fill with AI**.
3. Pick the right Wikipedia match. In a few seconds the profile is filled in.
4. Check or edit the fields and press **Save**.

The AI's secret spoilers are never shown to you, only how many were added. You can add your own spoiler lines.

### 8. Use it

Open X or Instagram and scroll.

### Updating

```
git pull
npm install
npm run build
```

Then press the reload button on the Zero Spoiler card in `chrome://extensions` and refresh your X or Instagram tabs.

### Commands

| Command | What it does |
|---|---|
| `npm run build` | Generates the extension into `dist/` |
| `npm run watch` | Rebuilds on every change |
| `npm run typecheck` | Checks types |
| `npm test` | Runs the unit tests |
| `npm run check` | Typecheck + tests + build |
| `npm run live-check -- "Film name"` | Runs the real pipeline with your key: builds a profile and checks four sample posts (needs `GEMINI_API_KEY`) |
| `npm run icons` | Exports the toolbar icons from `assets/icons/icon.svg` |
| `npm run docs-images` | Renders the README images in `docs/images/` from their SVG files |

### Setup problems

| Problem | Fix |
|---|---|
| `npm run build` fails | Check `node --version` is 22 or newer, then run `npm install` again |
| **Load unpacked** says the manifest is missing | Pick the `dist` folder itself, not the project folder |
| "Google rejected this key" | Copy the key again from https://aistudio.google.com/apikey, without spaces |
| **Fill with AI** says the AI is busy | The free tier is briefly overloaded; try again in a minute |
| Posts show **Couldn't check** | The reason is on the cover; often the daily free quota. It resets the next day |
| Nothing happens on X or Instagram | Make sure at least one title is saved, the switch is on, and the site is not paused |

## License

Released under the [MIT License](LICENSE).
