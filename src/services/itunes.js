/**
 * iTunes Search API service with sessionStorage caching and lazy batch fetching.
 * Resolves 600x600 album artwork and 30-second MP3/M4A preview URLs at runtime.
 */

const CACHE_PREFIX = 'moodify_itunes_v1_';
const INITIAL_BATCH_SIZE = 5;
const BACKGROUND_BATCH_SIZE = 4;
const BATCH_DELAY_MS = 2400;
const TARGET_PLAYABLE_COUNT = 28;

/**
 * Safely reads a cached iTunes track record from sessionStorage.
 */
function readFromCache(songId) {
  try {
    const raw = sessionStorage.getItem(`${CACHE_PREFIX}${songId}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Safely writes a resolved iTunes track record into sessionStorage.
 */
function writeToCache(songId, data) {
  try {
    sessionStorage.setItem(`${CACHE_PREFIX}${songId}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

/**
 * Upgrades iTunes artwork URL from 100x100 to 600x600 for crisp glass cards.
 */
function upgradeArtworkUrl(url) {
  if (!url) return '';
  return url.replace('100x100', '600x600');
}

/**
 * Resolves a single song via the free iTunes Search API.
 * Returns null if no playable previewUrl or artwork is available.
 */
export async function resolveSongFromItunes(song, signal) {
  const cached = readFromCache(song.id);
  if (cached) {
    return cached.playable ? { ...song, ...cached } : null;
  }

  const queryText = song.itunesQuery || `${song.title} ${song.artist}`;
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    queryText
  )}&media=music&entity=song&limit=1`;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`iTunes API HTTP ${response.status}`);
  }

  const payload = await response.json();
  const track = payload?.results?.[0];

  if (!track || !track.previewUrl || !track.artworkUrl100) {
    // Cache negative hit for this session so we skip it cleanly
    writeToCache(song.id, { playable: false });
    return null;
  }

  const resolved = {
    playable: true,
    artworkUrl: upgradeArtworkUrl(track.artworkUrl100),
    previewUrl: track.previewUrl,
    itunesTrackName: track.trackName || song.title,
    itunesArtistName: track.artistName || song.artist,
  };

  writeToCache(song.id, resolved);
  return { ...song, ...resolved };
}

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal) {
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true }
      );
    }
  });
}

/**
 * Builds a genre-interleaved order for resolving songs so the first 5 songs
 * already span multiple genres (matching the adaptive queue's diverse opening).
 */
function interleaveByGenre(songs) {
  const byGenre = new Map();
  for (const song of songs) {
    if (!byGenre.has(song.genre)) {
      byGenre.set(song.genre, []);
    }
    byGenre.get(song.genre).push(song);
  }

  const ordered = [];
  let added = true;
  while (added) {
    added = false;
    for (const list of byGenre.values()) {
      if (list.length > 0) {
        ordered.push(list.shift());
        added = true;
      }
    }
  }
  return ordered;
}

/**
 * Resolves the first batch of songs immediately so the user can start swiping right away,
 * then streams the remaining songs in small batches in the background.
 *
 * @param {Array} catalogue - Raw catalogue entries
 * @param {Object} callbacks
 * @param {Function} callbacks.onBatchResolved - Called with newly resolved playable songs
 * @param {AbortSignal} callbacks.signal - Optional abort signal
 * @returns {Promise<{initialCount: number, hadNetworkError: boolean}>}
 */
export async function loadCatalogueProgressively(
  catalogue,
  { onBatchResolved, onPrefetchComplete, signal }
) {
  const ordered = interleaveByGenre(catalogue);
  const firstBatch = ordered.slice(0, INITIAL_BATCH_SIZE);
  const remaining = ordered.slice(INITIAL_BATCH_SIZE);

  let networkFailures = 0;

  const resolveBatch = async (batch) => {
    const settled = await Promise.allSettled(
      batch.map((song) => resolveSongFromItunes(song, signal))
    );

    const playable = [];
    for (const result of settled) {
      if (result.status === 'fulfilled' && result.value) {
        playable.push(result.value);
      } else if (result.status === 'rejected' && result.reason?.name !== 'AbortError') {
        networkFailures += 1;
      }
    }

    if (playable.length > 0 && !signal?.aborted) {
      onBatchResolved(playable);
    }
    return playable.length;
  };

  // Resolve initial 5 immediately (or slightly more if some fail to resolve)
  let initialCount = await resolveBatch(firstBatch);
  let cursor = 0;

  // If fewer than 3 playable tracks came back in the first 5 (and not all failed due to network),
  // try one more quick batch before hiding the initial loader.
  while (initialCount < 3 && cursor < remaining.length && networkFailures < firstBatch.length) {
    const nextChunk = remaining.slice(cursor, cursor + BACKGROUND_BATCH_SIZE);
    cursor += BACKGROUND_BATCH_SIZE;
    initialCount += await resolveBatch(nextChunk);
  }

  // Continue prefetching in the background in small paced batches until we have
  // enough diverse playable songs (30+ tracks >= 25 minimum) without tripping rate limits
  const prefetchRest = async () => {
    let totalPlayable = initialCount;
    let consecutiveFailures = 0;

    try {
      for (let i = cursor; i < remaining.length; i += BACKGROUND_BATCH_SIZE) {
        if (signal?.aborted) return;
        if (totalPlayable >= TARGET_PLAYABLE_COUNT) break;

        const chunk = remaining.slice(i, i + BACKGROUND_BATCH_SIZE);
        // Skip delay if every song in this chunk is already cached in sessionStorage
        const allCached = chunk.every((song) => readFromCache(song.id) !== null);
        if (!allCached) {
          await wait(BATCH_DELAY_MS, signal);
        }
        if (signal?.aborted) return;

        const batchPlayable = await resolveBatch(chunk);
        totalPlayable += batchPlayable;

        if (batchPlayable === 0) {
          consecutiveFailures += 1;
          // Back off if rate-limited instead of spamming failing requests
          if (consecutiveFailures >= 2 && totalPlayable >= 25) break;
        } else {
          consecutiveFailures = 0;
        }
      }
    } finally {
      if (!signal?.aborted) {
        onPrefetchComplete?.();
      }
    }
  };

  // Fire-and-forget background prefetch (errors are caught internally)
  prefetchRest().catch(() => {});

  return {
    initialCount,
    hadNetworkError: initialCount === 0 && networkFailures > 0,
  };
}
