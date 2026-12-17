# Project State

## Current Baseline

- Seedpool Enhanced Ratings is a standalone userscript that adds and formats rating badges on Seedpool torrent and request pages. The `main` branch carries version **1.8** and is the only published branch.
- `seedpool-add-rating.user.js` contains the userscript metadata, external lookups, cache, settings menu, and DOM rendering. The historical filename and namespace are retained for installation and update continuity.
- `README.md` is the installation guide and Greasy Fork additional-info source. It includes six owner-supplied screenshots in two columns at 414 px each. `CHANGELOG.md` records versions 1.0 through 1.8. `LICENSE` is MIT.
- The [Greasy Fork listing](https://greasyfork.org/scripts/595485) imports both files from the raw URLs on GitHub `main`. The owner reported a successful manual sync, then restored Automatic mode.

## Implemented

- Direct IMDb lookup serves as a fallback. TMDB uses Seedpool's native score. Rotten Tomatoes shows available critics' and audience scores, including overall TV series scores. Blu-ray.com matches movies by IMDb ID or title.
- **Set OMDb API key** stores the user's key in the userscript manager under `omdbApiKey`. OMDb supplies metadata for Rotten Tomatoes and Blu-ray.com title matching. Direct IMDb and native TMDB can work without a key.
- Rating badges are color-coded. Cached results can persist for five days, with a 24-hour retry threshold for eligible incomplete IMDb or Rotten Tomatoes results.

## Limitations and Verification

- External rating sources can omit scores or change their pages. Title matching and extraction depend on available metadata and markup.
- The script depends on userscript-manager menu, storage, and cross-origin request APIs. The owner reported that the script worked in Via and located the key setting. Broader Via compatibility and all live rating paths have not been independently verified.
- Renaming the userscript or changing its namespace can affect whether a manager recognizes it as the same installation, including access to the saved key.

## Pending Work

- No approved feature work or pending test-branch release is recorded. For the next runtime change, use the existing install path to validate a film and a TV series on Seedpool and report any untested cases.
