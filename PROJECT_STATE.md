# Project State

## Current Baseline

- Seedpool Enhanced Ratings is a standalone userscript that adds and formats rating badges on Seedpool torrent and request pages. GitHub `main` is the only published branch and carries the approved **v1.9** release from commit `81503c8`.
- `seedpool-add-rating.user.js` contains the userscript metadata, external lookups, cache, settings menu, and DOM rendering. The historical filename and namespace are retained for installation and update continuity.
- `README.md` is the installation guide and Greasy Fork additional-info source. It includes six owner-supplied screenshots in two columns at 414 px each. `CHANGELOG.md` records versions 1.0 through 1.9. `LICENSE` is MIT.
- The [Greasy Fork listing](https://greasyfork.org/scripts/595485) imports both files from the raw URLs on GitHub `main`. The owner restored Automatic mode after a successful manual sync. At handoff, the public Greasy Fork API still reported v1.8.

## Implemented

- Direct IMDb lookup serves as a fallback. TMDB uses Seedpool's native score. Rotten Tomatoes shows available critics' and audience scores, including overall TV series scores. Blu-ray.com matches movies by IMDb ID or title.
- **Set OMDb API key** stores the user's key in the userscript manager under `omdbApiKey`. OMDb supplies metadata for Rotten Tomatoes and Blu-ray.com title matching. Direct IMDb and native TMDB can work without a key.
- Rating badges are color-coded. Cached results can persist for five days, with a 24-hour retry threshold for eligible incomplete IMDb or Rotten Tomatoes results.
- v1.9 validates Rotten Tomatoes and Blu-ray.com URLs on redirects and before assigning badge links, including cached links. It requests anonymous access, falls back to IMDb after an OMDb failure, and tolerates unavailable browser storage.

## Verification and Limitations

- External rating sources can omit scores or change their pages. Title matching and extraction depend on available metadata and markup.
- The script depends on userscript-manager menu, storage, and cross-origin request APIs. The owner reported that the script worked in Via and located the key setting. Broader Via compatibility and all live rating paths have not been independently verified.
- Renaming the userscript or changing its namespace can affect whether a manager recognizes it as the same installation, including access to the saved key.

- The v1.9 syntax check and targeted simulations passed. The simulations covered provider URL validation, OMDb error fallback, five-day cache expiration, unavailable storage, and the anonymous request option. They used stubbed responses and storage.

## Pending Work

- Confirm Greasy Fork switches to v1.9 after synchronization.
- Check v1.9 on a Seedpool film and series in Violentmonkey and Tampermonkey. Verify rating links, IMDb fallback, and anonymous requests. Via was reported working before v1.9 and still needs a v1.9 check.
- There is no testing branch or staged release awaiting approval. No additional feature work is planned.
