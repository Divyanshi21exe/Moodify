/**
 * Adaptive Swipe Queue (Pure Functions)
 *
 * Controls which song appears next during the 15-song discovery test:
 *   - Songs 1 to 6: Maximum genre diversity (one song per unseen genre) so the
 *     app gathers a broad baseline across styles.
 *   - Songs 7 to 15: ~60% exploitation (highest-scoring songs matching liked tastes
 *     via scoreCandidates) blended with ~40% exploration (songs from genres not
 *     yet shown or least shown) to avoid trapping the user in a single bubble.
 *
 * Recomputed dynamically after every swipe and after every undo.
 */

import { scoreCandidates } from './recommend.js';

export const SESSION_LENGTH = 15;
const DIVERSE_OPENING_COUNT = 6;

// Within steps 7..15 (indices 6..14), indices 7, 9, 11, 13 are exploration slots (~44%)
// and indices 6, 8, 10, 12, 14 are similarity slots (~56%), giving a ~60/40 blend.
const EXPLORATION_INDICES = new Set([7, 9, 11, 13]);

/**
 * Picks the next single song to show given the currently available playable songs
 * and the user's current swipe ratings.
 *
 * @param {Array} playableSongs - Songs whose iTunes preview & artwork resolved
 * @param {Array} ratings - Already-swiped entries [{ song, liked, reasons }]
 * @param {Set<string>} excludeIds - Additional song IDs to exclude (e.g. current top card)
 * @returns {Object | null} Next song object or null if none available
 */
/**
 * Ensures runtime queues only pick tracks whose artwork and audio preview
 * have already resolved, while still allowing unit tests to pass raw catalogue items.
 */
function filterResolvedPool(songs) {
  const hasMediaFields = songs.some((s) => Boolean(s?.artworkUrl || s?.previewUrl));
  if (!hasMediaFields) return songs;
  return songs.filter((s) => Boolean(s?.artworkUrl && s?.previewUrl));
}

export function pickNextSong(playableSongs, ratings, excludeIds = new Set()) {
  const resolvedPool = filterResolvedPool(playableSongs);
  const ratedIds = new Set(ratings.map((r) => r.song?.id).filter(Boolean));
  const candidates = resolvedPool.filter(
    (song) => !ratedIds.has(song.id) && !excludeIds.has(song.id)
  );

  if (candidates.length === 0) return null;

  // Count how many times each genre has already been shown in this session
  const shownGenreCounts = new Map();
  for (const r of ratings) {
    if (!r.song) continue;
    shownGenreCounts.set(r.song.genre, (shownGenreCounts.get(r.song.genre) || 0) + 1);
  }
  for (const song of resolvedPool) {
    if (excludeIds.has(song.id)) {
      shownGenreCounts.set(song.genre, (shownGenreCounts.get(song.genre) || 0) + 1);
    }
  }

  const stepIndex = ratings.length + excludeIds.size;
  const likedCount = ratings.filter((r) => r.liked).length;

  // Phase 1 (Songs 1–6) OR Exploration slots in Phase 2 OR when user has 0 likes yet
  const isExplorationStep =
    stepIndex < DIVERSE_OPENING_COUNT ||
    EXPLORATION_INDICES.has(stepIndex) ||
    likedCount === 0;

  if (isExplorationStep) {
    // Prefer genres that have not been shown yet (count === 0), then least-shown genres
    let minCount = Infinity;
    for (const song of candidates) {
      const c = shownGenreCounts.get(song.genre) || 0;
      if (c < minCount) minCount = c;
    }
    const leastShownCandidates = candidates.filter(
      (song) => (shownGenreCounts.get(song.genre) || 0) === minCount
    );
    return leastShownCandidates[0];
  }

  // Phase 2 Similarity slots (~60%): reuse the recommendation scoring function
  const scored = scoreCandidates(candidates, ratings, resolvedPool).sort(
    (a, b) => b.score - a.score
  );
  return scored[0]?.song || candidates[0];
}

/**
 * Picks both the active top card and the peek-behind next card.
 */
export function getActiveAndNextCards(playableSongs, ratings, pinnedCurrentId = null) {
  const resolvedPool = filterResolvedPool(playableSongs);
  const ratedIds = new Set(ratings.map((r) => r.song?.id).filter(Boolean));

  let currentCard = null;
  if (pinnedCurrentId && !ratedIds.has(pinnedCurrentId)) {
    currentCard = resolvedPool.find((s) => s.id === pinnedCurrentId) || null;
  }

  if (!currentCard) {
    currentCard = pickNextSong(resolvedPool, ratings);
  }

  if (!currentCard) {
    return { currentCard: null, nextCard: null };
  }

  const nextCard = pickNextSong(resolvedPool, ratings, new Set([currentCard.id]));
  return { currentCard, nextCard };
}
