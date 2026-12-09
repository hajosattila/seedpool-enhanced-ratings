# Seedpool Enhanced Ratings

Shows IMDb, Rotten Tomatoes, TMDB, and Blu-ray.com ratings on Seedpool torrent and request pages.

[![Install](https://img.shields.io/badge/Install-userscript-34713c?style=for-the-badge)](https://raw.githubusercontent.com/hajosattila/seedpool-enhanced-ratings/main/seedpool-add-rating.user.js)

## Installation

1. Install the [**Violentmonkey**](https://violentmonkey.github.io/) or [**Tampermonkey**](https://www.tampermonkey.net/) browser extension.
2. Open the [installation link](https://raw.githubusercontent.com/hajosattila/seedpool-enhanced-ratings/main/seedpool-add-rating.user.js) and confirm the userscript installation in your extension.
3. Open or reload a torrent or request page on Seedpool.
4. On that page, open the userscript manager menu and choose **Set OMDb API key**. Enter your own [OMDb API key](https://www.omdbapi.com/apikey.aspx) to enable title matching for Rotten Tomatoes and Blu-ray.com. The page reloads when you save the key.

## Features

- Shows IMDb ratings and falls back to IMDb directly when needed.
- Shows Rotten Tomatoes critics' and audience scores side by side, with overall scores for TV series. Matches pages by title and year to distinguish releases with the same name.
- Matches movies on Blu-ray.com by IMDb ID, with a title search as a fallback.
- Formats Seedpool's existing TMDB score alongside the other rating badges.
- Color-codes ratings for quick scanning.
- Caches ratings locally for up to five days and retries incomplete IMDb or Rotten Tomatoes results on later visits.

## Screenshots

<p>
  <img src="screenshots/project-hail-mary.png" alt="Seedpool ratings for Project Hail Mary" width="414">
  <img src="screenshots/michael.png" alt="Seedpool ratings for Michael" width="414">
</p>
<p>
  <img src="screenshots/fallout.png" alt="Seedpool ratings for Fallout" width="414">
  <img src="screenshots/house-of-the-dragon.png" alt="Seedpool ratings for House of the Dragon" width="414">
</p>

<p>
  <img src="screenshots/disclosure-day.png" alt="Seedpool ratings for Disclosure Day" width="414">
  <img src="screenshots/dark-matter.png" alt="Seedpool ratings for Dark Matter" width="414">
</p>

[Changelog](CHANGELOG.md) · [MIT License](LICENSE)
