// ==UserScript==
// @name         Seedpool Enhanced Ratings
// @version      1.9
// @description  Displays IMDb, Rotten Tomatoes, TMDB, and Blu-ray.com ratings on Seedpool.
// @license      MIT
// @match        https://seedpool.org/torrents/*
// @match        https://seedpool.org/requests/*
// @match        https://seedpool.org/torrents/similar/*
// @namespace    https://violentmonkey.github.io/
// @author       Archttila
// @homepageURL  https://github.com/hajosattila/seedpool-enhanced-ratings
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @connect      omdbapi.com
// @connect      www.imdb.com
// @connect      rottentomatoes.com
// @connect      blu-ray.com
// @connect      www.blu-ray.com
// @run-at       document-end
// ==/UserScript==

(function () {
    "use strict";

    const CONFIG = {
        cacheHours: 120,
        debug: false,
        retryIncompleteHours: 24
    };

    GM_registerMenuCommand("Set OMDb API key", () => {
        const key = window.prompt("Enter your OMDb API key. Leave blank to clear it.",
            GM_getValue("omdbApiKey", ""));
        if (key === null) return;
        GM_setValue("omdbApiKey", key.trim());
        window.location.reload();
    });

    const Cache = {
        get: (key) => {
            try {
                const entry = JSON.parse(localStorage.getItem(key));
                if (!entry || !Number.isFinite(entry.timestamp) ||
                    entry.timestamp > Date.now() ||
                    Date.now() - entry.timestamp >= CONFIG.cacheHours * 3600000) {
                    if (entry) localStorage.removeItem(key);
                    return null;
                }
                return entry;
            } catch (_) {
                return null;
            }
        },
        set: (key, value, timestamp = Date.now()) => {
            try {
                localStorage.setItem(key, JSON.stringify({ value, timestamp }));
            } catch (_) {
                // Storage can be disabled or full. Ratings still work without it.
            }
        }
    };

    const rtHosts = ["rottentomatoes.com", "www.rottentomatoes.com"];
    const bluRayHosts = ["blu-ray.com", "www.blu-ray.com"];

    const providerUrl = (value, hosts) => {
        if (typeof value !== "string") return null;
        try {
            const url = new URL(value);
            if (url.protocol === "https:" && hosts.includes(url.hostname) &&
                !url.port && !url.username && !url.password) return url;
        } catch (_) { /* Ignore malformed URLs. */ }
        return null;
    };

    const log = (...args) => {
        if (CONFIG.debug) {
            console.log("[Seedpool Rating]", ...args);
        }
    };

    const injectStyles = () => {
        const style = document.createElement("style");

        style.textContent = `
            .meta__ids {
                display: flex !important;
                align-items: center !important;
                flex-wrap: wrap !important;
            }

            .meta__ids li {
                display: inline-flex !important;
                align-items: center !important;
                margin: 0 8px 0 0 !important;
                padding: 0 !important;
            }

            .meta__ids li a,
            .meta__ids a {
                display: inline-flex !important;
                align-items: center !important;
                line-height: 1 !important;
                vertical-align: middle !important;
            }

            .rating-value {
                font-size: 13px;
                font-weight: 700;
                margin-left: 5px;
                line-height: 1;
                display: inline-flex;
                align-items: center;
                animation: fadeIn 0.3s ease-in;
            }

            @keyframes fadeIn {
                from {
                    opacity: 0;
                }

                to {
                    opacity: 1;
                }
            }
        `;

        document.head.appendChild(style);
    };

    const getColor = (rating, scale = 10) => {
        let n = parseFloat(rating);

        if (scale === 100) {
            n /= 10;
        }

        if (isNaN(n)) {
            return "var(--text-color)";
        }

        if (n < 5) return "#ff4d4d";
        if (n < 7) return "#ffcc00";
        if (n < 9) return "#66ff66";

        return "#40E0D0";
    };

    const renderRating = (
        element,
        rating,
        scale = 10,
        suffix = ""
    ) => {
        if (!element) return;

        const link =
            element.tagName === "A"
                ? element
                : element.querySelector("a");

        if (!link) return;
        let span = link.querySelector(".rating-value");
        if (!span) {
            span = document.createElement("span");
            span.className = "rating-value";
            link.appendChild(span);
        }
        span.style.color = getColor(
            rating,
            scale
        );
        span.innerText = rating + suffix;

    };

    // Film titles use words, not a single generated slug. Keep hyphens as separators.
    const normalizeTitle = (value) => String(value || "")
        .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase().replace(/&/g, " and ")
        .replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");

    const getYear = (value) => {
        const match = String(value || "").match(/\b(?:19|20)\d{2}\b/);
        return match ? Number(match[0]) : null;
    };

    const validScore = (value) => {
        const n = Number(value);
        return Number.isInteger(n) && n >= 0 && n <= 100 ? String(n) : null;
    };

    const buildRTCandidates = (title, year, isTV) => {
        const parts = normalizeTitle(title).split(" ").filter(Boolean);
        const base = `https://www.rottentomatoes.com/${isTV ? "tv" : "m"}/`;
        const slug = parts.join("_");
        const yy = getYear(year);
        const slugs = [yy ? `${slug}_${yy}` : null, slug];

        // Rotten Tomatoes occasionally merges brand words (e.g. Spider-Man).
        if (parts.length > 1) {
            const joined = [parts[0] + parts[1], ...parts.slice(2)].join("_");
            slugs.push(yy ? `${joined}_${yy}` : null, joined);
        }
        return [...new Set(slugs.filter(Boolean))].map(s => base + s);
    };

    const extractScoresFromHTML = (htmlText, doc) => {
        const primary = doc.querySelector("media-scorecard, score-board, [data-qa='score-panel']");
        const primaryText = (primary?.textContent || "").replace(/\s+/g, " ");
        const pageText = (doc.body?.textContent || "").replace(/\s+/g, " ");
        // Restrict visible-text fallback to the hero rather than recommendations.
        const h1Pos = pageText.indexOf((doc.querySelector("h1")?.textContent || "").trim());
        const heroText = h1Pos >= 0 ? pageText.slice(h1Pos, h1Pos + 1300) : pageText.slice(0, 1200);

        const find = (patterns, visiblePattern) => {
            for (const s of [primaryText, heroText]) {
                const match = s.match(visiblePattern);
                if (match) {
                    const n = validScore(match[1]);
                    if (n !== null) return n;
                }
            }
            // Search raw markup only within the primary scorecard when
            // available; global HTML may contain scores for recommended films.
            const rawScope = primary ? primary.outerHTML : htmlText;
            for (const pattern of patterns) {
                const match = rawScope.match(pattern);
                if (match) {
                    const n = validScore(match[1]);
                    if (n !== null) return n;
                }
            }
            return null;
        };

        return {
            critics: find([
                /"criticsScore"\s*:\s*\{[^}]*?"score"\s*:\s*"?(\d{1,3})"?/i,
                /"tomatometerScore"\s*:\s*\{[^}]*?"score"\s*:\s*"?(\d{1,3})"?/i,
                /critics-score=["'](\d{1,3})/i
            ], /(\d{1,3})%\s*Tomatometer/i),
            audience: find([
                /"audienceScore"\s*:\s*\{[^}]*?"score"\s*:\s*"?(\d{1,3})"?/i,
                /"popcornScore"\s*:\s*\{[^}]*?"score"\s*:\s*"?(\d{1,3})"?/i,
                /audience-score=["'](\d{1,3})/i
            ], /(\d{1,3})%\s*Popcornmeter/i)
        };
    };

    const gmGet = (url) => new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
            method: "GET", url, timeout: 12000, anonymous: true,
            onload: resolve, onerror: reject,
            ontimeout: () => reject(new Error("timeout"))
        });
    });

    // Only consider years from the film's own metadata / hero, NOT review dates.
    const getRTPageYear = (doc) => {
        const poster = [...doc.querySelectorAll("img[alt]")]
            .find(img => /poster/i.test(img.alt || ""));
        const h1 = doc.querySelector("h1");
        const hero = h1?.parentElement?.parentElement?.textContent?.slice(0, 420) || "";
        const metadata = [
            doc.querySelector('meta[property="og:title"]')?.content,
            doc.querySelector('meta[name="twitter:title"]')?.content,
            doc.title,
            poster?.alt,
            hero
        ];
        for (const entry of metadata) {
            const year = getYear(entry);
            if (year) return year;
        }

        // Last resort: explicitly labelled release-date fields.
        const bodyText = doc.body?.textContent || "";
        const releaseLabel = /Release Date\s*\((?:Theaters|Streaming)\)/i.exec(bodyText);
        if (releaseLabel) {
            const releaseYear = getYear(bodyText.slice(releaseLabel.index, releaseLabel.index + 95));
            if (releaseYear) return releaseYear;
        }
        for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
            try {
                const json = JSON.parse(script.textContent);
                for (const obj of (Array.isArray(json) ? json : [json])) {
                    if (/Movie|TVSeries/i.test(String(obj['@type'] || ""))) {
                        const year = getYear(obj.datePublished);
                        if (year) return year;
                    }
                }
            } catch (_) { /* Ignore invalid structured data. */ }
        }
        return null;
    };

    // TV landing pages publish overall averages, not individual season ratings.
    // Only inspect the series scorecard/hero to avoid collecting season or recommendation scores.
    const extractRTSeriesScores = (doc) => {
        const scorecard = doc.querySelector("media-scorecard, score-board, [data-qa='score-panel']");
        const pageText = (doc.body?.textContent || "").replace(/\s+/g, " ");
        const h1 = (doc.querySelector("h1")?.textContent || "").trim();
        const start = h1 ? pageText.indexOf(h1) : 0;
        let hero = pageText.slice(Math.max(0, start), Math.max(0, start) + 2200);
        hero = hero.split(/\bWhere to Watch\b|\bMore Like This\b/i)[0];
        const scopes = [scorecard?.textContent || "", hero]
            .map(t => t.replace(/\s+/g, " ").trim()).filter(Boolean);

        const getScore = (label) => {
            // Prefer the explicitly labelled series average.
            const avg = new RegExp(`(\\d{1,3})\\s*%\\s*Avg(?:erage)?\\.?\\s*${label}\\b`, "i");
            const general = new RegExp(`(\\d{1,3})\\s*%\\s*${label}\\b`, "i");
            for (const pattern of [avg, general]) {
                for (const scope of scopes) {
                    const match = scope.match(pattern);
                    if (match) {
                        const score = validScore(match[1]);
                        if (score !== null) return score;
                    }
                }
            }
            return null;
        };

        const critics = getScore("Tomatometer");
        const audience = getScore("Popcornmeter");
        if (critics !== null || audience !== null) return { critics, audience };

        // Some RT templates put score values in attributes instead of visible text.
        // The primary scorecard is safe; searching global markup is not.
        if (scorecard) return extractScoresFromHTML(scorecard.outerHTML, scorecard);
        return { critics: null, audience: null };
    };

    const getRTSeriesYear = (doc) => {
        const h1 = doc.querySelector("h1");
        const hero = (h1?.parentElement?.parentElement?.textContent || "").replace(/\s+/g, " ");
        const text = (doc.body?.textContent || "").replace(/\s+/g, " ");
        // The RT series header normally displays "2022 - Present".
        for (const scope of [hero, text.slice(0, 900)]) {
            const match = scope.match(/\b((?:19|20)\d{2})\s*[-–—]\s*(?:present|current|ongoing|(?:19|20)\d{2})\b/i);
            if (match) return Number(match[1]);
        }
        // Fallback: series release date/structured first-air date.
        const release = text.match(/\bRelease Date\s+[A-Za-z]+\s+\d{1,2},?\s+((?:19|20)\d{2})\b/i);
        if (release) return Number(release[1]);
        for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
            try {
                const raw = JSON.parse(script.textContent);
                const items = Array.isArray(raw) ? raw : [raw];
                for (const item of items) {
                    if (!/TVSeries|TVMiniSeries/i.test(String(item['@type'] || ""))) continue;
                    const first = getYear(item.startDate || item.datePublished || item.dateCreated);
                    if (first) return first;
                }
            } catch (_) { /* Ignore invalid JSON-LD. */ }
        }
        return null;
    };

    const extractRTMetadata = (html, url, isTV = false) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const mainTitle = doc.querySelector("h1")?.textContent?.trim() || "";
        const pageTitle = doc.querySelector('meta[property="og:title"]')?.content || doc.title || "";
        const originalTitle = mainTitle || pageTitle.replace(/\s*\|.*$/, "").replace(/\s*\((?:19|20)\d{2}\).*$/, "");
        const year = isTV ? getRTSeriesYear(doc) : getRTPageYear(doc);
        const body = (doc.body?.textContent || "").replace(/\s+/g, " ");
        const scores = isTV ? extractRTSeriesScores(doc) : extractScoresFromHTML(html, doc);
        return { ...scores, originalTitle, pageTitle, year, body, url };
    };

    const scoreCount = (scores) => Number(scores.critics !== null) + Number(scores.audience !== null);

    const matchesRTMovie = (entry, title, year, director) => {
        if (normalizeTitle(entry.originalTitle) !== normalizeTitle(title)) {
            log("RT rejected: title mismatch", entry.url, entry.originalTitle);
            return false;
        }

        const expectedYear = getYear(year);
        const directors = String(director || "").split(/,|\band\b/i)
            .map(x => normalizeTitle(x)).filter(x => x && x !== "n a");
        const directorMatches = directors.some(d => normalizeTitle(entry.body).includes(d));

        if (expectedYear && entry.year) {
            if (entry.year === expectedYear) return true;
            // A festival premiere may predate the wider release by one year,
            // but only accept that difference if the director ALSO matches.
            if (Math.abs(entry.year - expectedYear) === 1 && directorMatches) return true;
            log("RT rejected: year mismatch", entry.url, "expected", expectedYear, "found", entry.year);
            return false;
        }

        if (expectedYear) {
            // No visible year: require another independent identity check.
            const slug = new URL(entry.url).pathname.split("/").pop();
            if (slug.endsWith(`_${expectedYear}`)) return true;
            if (directorMatches) return true;
            log("RT rejected: cannot verify film identity", entry.url);
            return false;
        }
        // When OMDb doesn't know the year, do not identify a film by name alone.
        return directorMatches;
    };

    const matchesRTSeries = (entry, title, year, writer) => {
        if (normalizeTitle(entry.originalTitle) !== normalizeTitle(title)) {
            log("RT TV rejected: title mismatch", entry.url, entry.originalTitle);
            return false;
        }
        const expectedYear = getYear(year);
        const creators = String(writer || "").split(/,|\band\b/i)
            .map(x => normalizeTitle(x)).filter(x => x && x !== "n a");
        // Limit corroborating credits to series information rather than recommendations.
        const seriesInfo = entry.body.split(/\bSeries Info\b/i).pop().split(/\bMore Like This\b/i)[0];
        const creatorMatches = creators.some(x => x.length >= 6 && normalizeTitle(seriesInfo).includes(x));
        if (expectedYear && entry.year) {
            if (expectedYear === entry.year) return true;
            if (Math.abs(expectedYear - entry.year) === 1 && creatorMatches) return true;
            log("RT TV rejected: year mismatch", entry.url, expectedYear, entry.year);
            return false;
        }
        if (expectedYear) {
            const slug = new URL(entry.url).pathname.split("/").pop();
            if (slug.endsWith(`_${expectedYear}`) || creatorMatches) return true;
            log("RT TV rejected: cannot verify series year", entry.url);
            return false;
        }
        // Do not pick an arbitrary same-name series without independent verification.
        return creatorMatches;
    };

    const resolveRT = async (title, year, isTV, director, writer) => {
        const typePath = isTV ? "tv" : "m";
        const tried = new Set();
        const tryPage = async (url) => {
            if (tried.has(url)) return null;
            tried.add(url);
            try {
                const res = await gmGet(url);
                if (res.status !== 200) return null;
                const destination = providerUrl(res.finalUrl || url, rtHosts);
                if (!destination) return null;
                const finalUrl = destination.href;
                // TV scores must come from the series landing page, not /s01 or an episode.
                if (isTV && !/^\/tv\/[^/]+\/?$/.test(destination.pathname)) return null;
                const entry = extractRTMetadata(res.responseText, finalUrl, isTV);
                if (isTV ? !matchesRTSeries(entry, title, year, writer)
                         : !matchesRTMovie(entry, title, year, director)) return null;
                log("RT matched verified", isTV ? "series" : "film", finalUrl, "year:", entry.year,
                    "critics:", entry.critics, "audience:", entry.audience);
                // Verified page, even if it currently has no published scores.
                return { critics: entry.critics, audience: entry.audience, url: finalUrl };
            } catch (error) { log("RT request failed:", url, error); }
            return null;
        };

        // Try deterministic year-aware slugs first, without a search request.
        for (const url of buildRTCandidates(title, year, isTV)) {
            const found = await tryPage(url);
            if (found) return found;
        }

        // Use site search only for films whose RT slug is irregular.
        const searchUrl = `https://www.rottentomatoes.com/search?search=${encodeURIComponent(title)}`;
        try {
            const res = await gmGet(searchUrl);
            if (res.status === 200) {
                const doc = new DOMParser().parseFromString(res.responseText, "text/html");
                const needle = normalizeTitle(title);
                const matches = [...doc.querySelectorAll(`a[href*="/${typePath}/"]`)]
                    .map(a => ({
                        url: new URL(a.getAttribute("href"), "https://www.rottentomatoes.com").href,
                        name: normalizeTitle(a.textContent || a.getAttribute("aria-label"))
                    }))
                    .filter(x => x.url.startsWith(`https://www.rottentomatoes.com/${typePath}/`))
                    .filter(x => x.name === needle || normalizeTitle(x.url.split("/").pop()) === needle)
                    .map(x => x.url);
                for (const url of [...new Set(matches)].slice(0, 10)) {
                    const found = await tryPage(url);
                    if (found) return found;
                }
            }
        } catch (error) { log("RT search failed:", error); }
        return null;
    };

    const applyRT = (els, data) => {
        if (!els.rt || !data) return;
        const link = els.rt.tagName === "A" ? els.rt : els.rt.querySelector("a");
        // The verified URL is useful even when the movie has no scores yet.
        const destination = providerUrl(data.rtUrl, rtHosts);
        if (link && destination) link.href = destination.href;
        if (data.rt) renderRating(els.rt, data.rt, 100);
    };

    // A best-effort fallback for titles still reported as N/A by OMDb.
    // IMDb may return 403: this is optional and must never block other ratings.
    const fetchIMDbDirectRating = async (imdbId) => {
        try {
            const res = await gmGet(`https://www.imdb.com/title/${imdbId}/`);
            if (res.status !== 200) return null;
            const doc = new DOMParser().parseFromString(res.responseText, "text/html");
            for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
                try {
                    const data = JSON.parse(script.textContent);
                    const items = Array.isArray(data) ? data : [data];
                    for (const item of items) {
                        if (!/Movie|TVSeries|TVEpisode/i.test(String(item['@type'] || ""))) continue;
                        const rating = Number(item.aggregateRating?.ratingValue);
                        if (Number.isFinite(rating) && rating >= 1 && rating <= 10) {
                            return rating.toFixed(1);
                        }
                    }
                } catch (_) { /* Not a usable JSON-LD payload. */ }
            }
        } catch (error) { log("IMDb direct lookup failed (non-fatal):", error); }
        return null;
    };

    const buildBluRaySearchUrl = (
        imdbId
    ) => {
        return (
            "https://www.blu-ray.com/search/" +
            "?quicksearch=1" +
            "&quicksearch_keyword=" +
            encodeURIComponent(imdbId) +
            "&section=theatrical"
        );
    };

    const parseBluRayRating = (htmlText, title) => {
        const doc = new DOMParser().parseFromString(htmlText, "text/html");
        doc.querySelectorAll("script,style,noscript").forEach(el => el.remove());
        const bodyText = (doc.body?.textContent || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
        const targetWords = normalizeTitle(title);
        // Match title in a localized text window rather than the entire page.
        // Search results usually show: score, votes, film title.
        for (const element of [ ...doc.querySelectorAll('a[href*="blu-ray.com/movies/"], a[href*="blu-ray.com/Blu-ray/"]') ]) {
            if (!normalizeTitle(element.textContent).includes(targetWords)) continue;
            const near = (element.parentElement?.parentElement?.textContent || "").replace(/\s+/g," ");
            const m = near.match(/(?:^|\s)(10(?:\.0)?|[0-9](?:\.[0-9])?)\s+[\d,]+\s/i);
            if (m && Number(m[1]) >= 0 && Number(m[1]) <= 10) return m[1];
        }
        // Original score/vote/title sequence, with normalized spaces.
        const titlePos = bodyText.toLowerCase().indexOf(String(title).toLowerCase());
        if (titlePos >= 0) {
            const preceding = bodyText.slice(Math.max(0, titlePos - 130), titlePos);
            const hit = preceding.match(/(?:^|\s)(10(?:\.0)?|[0-9](?:\.[0-9])?)\s+[0-9][0-9,]+\s*$/);
            if (hit) return hit[1];
        }
        log("Blu-ray.com rating not found:", title);
        return null;
    };

    const getOrCreateBluRayElement = () => {
        const metaIds =
            document.querySelector(".meta__ids");

        let element =
            document.querySelector(".meta__bluray") ||
            document.querySelector('a[href*="blu-ray"]')?.closest("li");

        if (element) {
            if (metaIds && element.parentElement !== metaIds) {
                metaIds.appendChild(element);
            }

            const link =
                element.querySelector("a") || element;

            if (link && !link.classList.contains("meta-id-tag")) {
                link.classList.add("meta-id-tag");
            }

            return element;
        }

        if (!metaIds) {
            log("Seedpool .meta__ids not found");
            return null;
        }

        element =
            document.createElement("li");

        element.className =
            "meta__bluray";

        const link =
            document.createElement("a");

        link.className =
            "meta-id-tag";

        link.href = "#";
        link.target = "_blank";
        link.rel =
            "noopener noreferrer";

        link.title =
            "Blu-ray.com";

        element.appendChild(link);
        metaIds.appendChild(element);

        return element;
    };

    const bluRayPending = new Set();
    const handleBluRay = async (imdbId, title) => {
        if (!title) return;
        const cacheKey = `u3d_bluray_v3_${imdbId}`;
        const cached = Cache.get(cacheKey)?.value;
        const idUrl = buildBluRaySearchUrl(imdbId);
        const show = (result) => {
            if (!result?.rating) return;
            const element = getOrCreateBluRayElement();
            if (!element) return;
            const link = element.tagName === "A" ? element : element.querySelector("a");
            if (link) link.href = providerUrl(result.url, bluRayHosts)?.href || idUrl;
            renderRating(element, result.rating, 10);
        };
        if (cached) { show(cached); return; }
        if (bluRayPending.has(imdbId)) return;
        bluRayPending.add(imdbId);
        const urls = [idUrl,
            `https://www.blu-ray.com/search/?quicksearch=1&quicksearch_keyword=${encodeURIComponent(title)}&section=theatrical`];
        try {
            for (const url of urls) {
                try {
                    const res = await gmGet(url);
                    if (res.status !== 200) { log("Blu-ray.com HTTP:", res.status, url); continue; }
                    const rating = parseBluRayRating(res.responseText, title);
                    if (!rating) continue;
                    const destination = providerUrl(res.finalUrl || url, bluRayHosts);
                    if (!destination) continue;
                    const result = { rating, url: destination.href };
                    Cache.set(cacheKey, result);
                    show(result);
                    return;
                } catch(e) { log("Blu-ray.com error:", url, e); }
            }
        } finally { bluRayPending.delete(imdbId); }
    };

    const handleOMDB = async (imdbId, els) => {
        // New cache namespace: older versions may contain wrong RT matches.
        const cacheKey = `u3d_omdb_v15_${imdbId}`;
        const cached = Cache.get(cacheKey);
        let data = cached?.value;
        let cacheTimestamp = cached?.timestamp;
        const retryMs = CONFIG.retryIncompleteHours * 3600000;
        const now = Date.now();

        // A title with no IMDb rating is rechecked regularly, not frozen for 5 days.
        const refreshIMDb = !data || (!data.imdb && (!data.imdbCheckedAt ||
            now - data.imdbCheckedAt >= retryMs));

        const omdbKey = GM_getValue("omdbApiKey", "");
        if (refreshIMDb && omdbKey) {
            try {
                const res = await gmGet(`https://www.omdbapi.com/?apikey=${encodeURIComponent(omdbKey)}&i=${imdbId}`);
                if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
                const json = JSON.parse(res.responseText);
                if (json.Response !== "True") throw new Error("OMDb returned no usable data");
                data = {
                    ...data,
                    title: json.Title || data?.title,
                    year: json.Year || data?.year,
                    type: json.Type || data?.type,
                    director: json.Director || data?.director,
                    writer: json.Writer || data?.writer,
                    rtFallback: (Array.isArray(json.Ratings)
                        ? json.Ratings.find(r => r?.Source === "Rotten Tomatoes")?.Value
                        : undefined) || data?.rtFallback,
                    imdbCheckedAt: now
                };
                const rating = Number(json.imdbRating);
                if (rating >= 1 && rating <= 10) data.imdb = rating.toFixed(1);
                cacheTimestamp = now;
            } catch (_) {
                log("OMDb request failed");
                if (data) data.imdbCheckedAt = now;
            }
        }
        if (!data) {
            const rating = await fetchIMDbDirectRating(imdbId);
            if (rating) renderRating(els.imdb, rating, 10);
            return;
        }

        if (!data.imdb && refreshIMDb) {
            const fresh = await fetchIMDbDirectRating(imdbId);
            if (fresh) data.imdb = fresh;
        }
        if (data.imdb) renderRating(els.imdb, data.imdb, 10);
        applyRT(els, data);
        Cache.set(cacheKey, data, cacheTimestamp);

        if (data.type === "movie" && data.title) handleBluRay(imdbId, data.title);
        if (!els.rt || !data.title) return;

        // Retry partial / scoreless RT pages according to retryIncompleteHours.
        if (data.rtComplete && providerUrl(data.rtUrl, rtHosts)) return;
        if (data.rtCheckedAt && Date.now() - data.rtCheckedAt < retryMs) return;

        const result = await resolveRT(data.title, data.year, data.type === "series", data.director, data.writer);
        data.rtCheckedAt = Date.now();
        if (result) {
            data.rtUrl = result.url;
            data.rtComplete = scoreCount(result) === 2;
            // No score = no invented number. Link still points to right movie.
            data.rt = [result.critics, result.audience]
                .filter(x => x !== null).map(x => x + "%").join(" | ") || null;
            log("RT result:", data.rtUrl, data.rt || "No published percentage");
        } else if (data.type !== "series" && data.rtFallback && !data.rtUrl) {
            // Preserve the existing movie-only fallback; series need verified overall averages.
            data.rt = data.rtFallback;
        }
        applyRT(els, data);
        Cache.set(cacheKey, data, cacheTimestamp);
    };

    const init = () => {
        injectStyles();

        const Elements = {
            imdb:
                document.querySelector(".meta__imdb"),

            rt:
                document.querySelector(".meta__rotten"),

            tmdb:
                document.querySelector(".meta__tmdb")
        };

        if (Elements.tmdb) {
            const tmdbRatingEl =
                document.querySelector(
                    ".work__rating .work__rating-text"
                );

            if (tmdbRatingEl) {
                renderRating(
                    Elements.tmdb,
                    tmdbRatingEl.innerText.trim(),
                    100
                );

                const oldContainer =
                    document.querySelector(".work__rating");

                if (oldContainer) {
                    oldContainer.remove();
                }
            }
        }

        const imdbLink =
            document.querySelector(
                '[href*="://www.imdb.com/title/tt"]'
            );

        if (!imdbLink) {
            log("IMDb link not found");
            return;
        }

        const idMatch =
            imdbLink.href.match(/tt\d+/);

        const imdbId =
            idMatch ? idMatch[0] : null;

        if (!imdbId) {
            log("IMDb ID not found");
            return;
        }

        log("IMDb ID:", imdbId);

        if (
            Elements.imdb ||
            Elements.rt
        ) {
            handleOMDB(
                imdbId,
                Elements
            );
        }
    };

    init();

})();