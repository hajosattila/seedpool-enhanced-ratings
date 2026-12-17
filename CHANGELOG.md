# Changelog

Versions 1.1–1.6 are summarized from the original release notes.

## v1.9

- Validate Rotten Tomatoes and Blu-ray.com destinations before updating rating links.
- Request ratings without cookies where the userscript manager supports anonymous requests.
- Fall back to a direct IMDb lookup when OMDb fails and cached IMDb data is unavailable.
- Enforce cache expiration across repeat visits and continue fetching when browser storage is unavailable.

## v1.8

- Renamed the userscript to Seedpool Enhanced Ratings and updated its description.
- Added the GitHub project homepage to the userscript metadata.

## v1.7

- Moved the source to GitHub and set up Greasy Fork to sync from it.
- Replaced the bundled OMDb API key with a **Set OMDb API key** command in the userscript manager.
- Enabled direct IMDb lookup when no OMDb key is configured.

## v1.6

- Added overall Rotten Tomatoes critics' and audience scores for TV series.
- Improved series matching by title and premiere year, handling of incomplete ratings, and cache invalidation.

## v1.5

- Improved Rotten Tomatoes movie matching using release year and, when needed, director. Fixed URLs for titles with special characters and improved fallback search and handling of unpublished ratings.
- Improved Blu-ray.com lookup by IMDb ID, title fallback, and rating extraction across search result formats.
- Added direct IMDb rating lookup when OMDb returns no rating.
- Shortened retries for incomplete ratings and improved cache handling and error recovery.

## v1.4

- Added Blu-ray.com ratings alongside existing metadata tags.
- Aligned rating badges and integrated the Blu-ray.com link into the same row.

## v1.3

- Switched requests to `GM_xmlhttpRequest` for Violentmonkey and Tampermonkey.
- Declared the OMDb and Rotten Tomatoes hosts in userscript permissions.
- Fixed a scope error in the Rotten Tomatoes fallback and improved request error handling.

## v1.2

- Removed unused Blu-ray.com references from the script description.

## v1.1

- Improved Rotten Tomatoes matching for titles shared by multiple releases by checking year-specific URLs before the plain title URL.
- Invalidated cached URLs so existing installs would pick up corrected links.

## v1.0

- Initial release.
