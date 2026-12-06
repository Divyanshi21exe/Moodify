/**
 * Moodify Recommendation Engine (Pure Functions, Unit-Testable)
 *
 * Combines two complementary stages:
 *   Stage 1 (Weighted Signal Scoring): Counts genre (+3), artist (+4), and tag (+2)
 *     matches from liked songs, adds a +1.5 bonus for tags/artists matching the
 *     user's "Why did you like it?" reason chips, and applies a gentle penalty only
 *     when an artist or tag pair is disliked repeatedly (2+ times).
 *   Stage 2 (Vector Cosine Similarity): Represents each song as a binary feature
 *     vector over all genres and tags, averages the vectors of liked songs into a
 *     user taste vector, and computes cosine similarity against every candidate.
 *
 * Final Score = 0.60 * normalized(Stage 1) + 0.40 * cosineSimilarity
 */

export const REASON_TO_TAGS = {
  Vocals: ['vocal-driven', 'soulful', 'expressive'],
  Beat: ['dance', 'energetic', 'beat-driven', 'groovy'],
  Mood: ['mellow', 'dreamy', 'atmospheric', 'chill', 'nostalgic'],
  Lyrics: ['storytelling', 'romantic', 'emotional', 'poetic'],
  Melody: ['melodic', 'catchy', 'guitar', 'synth', 'piano', 'acoustic'],
};

const WEIGHT_GENRE = 3;
const WEIGHT_ARTIST = 4;
const WEIGHT_TAG = 2;
const WEIGHT_REASON_BONUS = 1.5;

/**
 * Helper to create normalized tag-pair keys for repeated-dislike detection.
 */
function getTagPairs(tags = []) {
  const sorted = [...tags].sort();
  const pairs = [];
  for (let i = 0; i < sorted.length; i += 1) {
    for (let j = i + 1; j < sorted.length; j += 1) {
      pairs.push(`${sorted[i]}|${sorted[j]}`);
    }
  }
  return pairs;
}

/**
 * Builds frequency maps from the user's swipe ratings.
 * Each rating object has: { song, liked: boolean, reasons?: string[] }
 */
export function buildPreferenceMaps(ratings) {
  const likedSongs = [];
  const dislikedSongs = [];

  const genreCounts = new Map();
  const artistCounts = new Map();
  const tagCounts = new Map();
  const reasonTagBonus = new Map();
  const reasonArtistBonus = new Map();

  const dislikedArtistCounts = new Map();
  const dislikedTagPairCounts = new Map();

  for (const entry of ratings) {
    const { song, liked, reasons = [] } = entry;
    if (!song) continue;

    if (liked) {
      likedSongs.push({ song, reasons });
      genreCounts.set(song.genre, (genreCounts.get(song.genre) || 0) + 1);
      artistCounts.set(song.artist, (artistCounts.get(song.artist) || 0) + 1);

      for (const tag of song.tags || []) {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      }

      // Apply +1.5 bonus for explicit "Why did you like it?" chips
      for (const reason of reasons) {
        if (reason === 'Artist') {
          reasonArtistBonus.set(
            song.artist,
            (reasonArtistBonus.get(song.artist) || 0) + WEIGHT_REASON_BONUS
          );
        }
        const mappedTags = REASON_TO_TAGS[reason] || [];
        for (const tag of mappedTags) {
          reasonTagBonus.set(tag, (reasonTagBonus.get(tag) || 0) + WEIGHT_REASON_BONUS);
        }
      }
    } else {
      dislikedSongs.push(song);
      dislikedArtistCounts.set(
        song.artist,
        (dislikedArtistCounts.get(song.artist) || 0) + 1
      );
      for (const pair of getTagPairs(song.tags)) {
        dislikedTagPairCounts.set(pair, (dislikedTagPairCounts.get(pair) || 0) + 1);
      }
    }
  }

  return {
    likedSongs,
    dislikedSongs,
    genreCounts,
    artistCounts,
    tagCounts,
    reasonTagBonus,
    reasonArtistBonus,
    dislikedArtistCounts,
    dislikedTagPairCounts,
  };
}

/**
 * Stage 1: Computes raw weighted score and tracks which signals matched
 * so we can generate a clear "Because..." explanation later.
 */
export function computeStage1Score(candidate, maps) {
  let score = 0;
  const matchedSignals = {
    genreCount: 0,
    artistCount: 0,
    matchedTags: [],
    matchedReasonLabels: [],
  };

  const gCount = maps.genreCounts.get(candidate.genre) || 0;
  if (gCount > 0) {
    score += gCount * WEIGHT_GENRE;
    matchedSignals.genreCount = gCount;
  }

  const aCount = maps.artistCounts.get(candidate.artist) || 0;
  if (aCount > 0) {
    score += aCount * WEIGHT_ARTIST + (maps.reasonArtistBonus.get(candidate.artist) || 0);
    matchedSignals.artistCount = aCount;
  }

  for (const tag of candidate.tags || []) {
    const tCount = maps.tagCounts.get(tag) || 0;
    const rBonus = maps.reasonTagBonus.get(tag) || 0;
    if (tCount > 0 || rBonus > 0) {
      score += tCount * WEIGHT_TAG + rBonus;
      matchedSignals.matchedTags.push({ tag, weight: tCount * WEIGHT_TAG + rBonus });
    }
  }

  // Track which user-selected reason chips align with this candidate for explanation text
  for (const [reason, mappedTags] of Object.entries(REASON_TO_TAGS)) {
    const hasReasonBoost = mappedTags.some((t) => (maps.reasonTagBonus.get(t) || 0) > 0);
    const candidateMatchesTag = (candidate.tags || []).some((t) => mappedTags.includes(t));
    if (hasReasonBoost && candidateMatchesTag) {
      matchedSignals.matchedReasonLabels.push(reason.toLowerCase());
    }
  }

  // Gentle penalty ONLY for artists or tag combinations disliked repeatedly (2+ times).
  // A single dislike never eliminates a genre or artist.
  const artistDislikes = maps.dislikedArtistCounts.get(candidate.artist) || 0;
  if (artistDislikes >= 2) {
    score -= artistDislikes * 3;
  }

  let pairPenalty = 0;
  for (const pair of getTagPairs(candidate.tags)) {
    const pairDislikes = maps.dislikedTagPairCounts.get(pair) || 0;
    if (pairDislikes >= 2) {
      pairPenalty += 1.5;
    }
  }
  score -= Math.min(pairPenalty, 4.5);

  return { score, matchedSignals };
}

/**
 * Builds a deterministic vocabulary index of all genres and tags in the catalogue
 * so every song can be represented as a numeric feature vector for Stage 2.
 */
function buildFeatureVocabulary(songs) {
  const index = new Map();
  for (const song of songs) {
    const genreKey = `genre:${song.genre}`;
    if (!index.has(genreKey)) index.set(genreKey, index.size);
    for (const tag of song.tags || []) {
      const tagKey = `tag:${tag}`;
      if (!index.has(tagKey)) index.set(tagKey, index.size);
    }
  }
  return index;
}

/**
 * Encodes a song into a numeric feature vector using the shared vocabulary.
 * Genre gets weight 1.4 and each tag gets weight 1.0.
 */
function songToVector(song, vocab) {
  const vec = new Float64Array(vocab.size);
  const gIdx = vocab.get(`genre:${song.genre}`);
  if (gIdx !== undefined) vec[gIdx] = 1.4;
  for (const tag of song.tags || []) {
    const tIdx = vocab.get(`tag:${tag}`);
    if (tIdx !== undefined) vec[tIdx] = 1.0;
  }
  return vec;
}

/**
 * Computes cosine similarity between two equal-length numeric vectors.
 */
export function cosineSimilarity(vecA, vecB) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i += 1) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function withIndefiniteArticle(phrase) {
  return /^[aeiou]/i.test(phrase) ? `an ${phrase}` : `a ${phrase}`;
}

/**
 * Generates a short, human-readable "Because..." explanation from matched signals.
 */
function formatReason(candidate, matchedSignals, maps) {
  const parts = [];

  if (matchedSignals.genreCount > 0) {
    const plural = matchedSignals.genreCount === 1 ? 'song' : 'songs';
    parts.push(`${matchedSignals.genreCount} ${candidate.genre} ${plural}`);
  }

  if (matchedSignals.artistCount > 0) {
    parts.push(candidate.artist);
  } else {
    // Pick a liked artist from the same genre if available for extra warmth
    const sameGenreArtist = maps.likedSongs.find(
      (entry) => entry.song.genre === candidate.genre
    )?.song.artist;
    if (sameGenreArtist && parts.length > 0) {
      parts.push(`artists like ${sameGenreArtist}`);
    }
  }

  const topTags = [...matchedSignals.matchedTags]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 2)
    .map((t) => t.tag);

  if (matchedSignals.matchedReasonLabels.length > 0) {
    const reasonLabel = matchedSignals.matchedReasonLabels[0];
    if (topTags.length > 0) {
      const tag = topTags[0];
      // Avoid redundant phrases like "the beat-driven beat" or "the vocal-driven vocals"
      if (tag.includes(reasonLabel.slice(0, 4))) {
        parts.push(`its ${tag} style`);
      } else {
        parts.push(`the ${tag} ${reasonLabel}`);
      }
    } else {
      parts.push(`the ${reasonLabel}`);
    }
  } else if (topTags.length > 0) {
    parts.push(`${withIndefiniteArticle(topTags.join(' & '))} vibe`);
  }

  if (parts.length === 0) {
    return `Matches your overall taste with its ${candidate.genre} sound.`;
  }
  if (parts.length === 1) {
    return `Because you liked ${parts[0]}.`;
  }
  if (parts.length === 2) {
    return `Because you liked ${parts[0]} and ${parts[1]}.`;
  }
  return `Because you liked ${parts[0]}, ${parts[1]}, and ${parts[2]}.`;
}

/**
 * Scores a list of candidate songs given the user's ratings.
 * Useful both for final recommendations and for the adaptive swipe queue.
 */
export function scoreCandidates(candidates, ratings, allSongsForVocab = candidates) {
  const maps = buildPreferenceMaps(ratings);
  if (maps.likedSongs.length === 0) {
    return candidates.map((song) => ({
      song,
      score: 0,
      stage1Score: 0,
      cosine: 0,
      reason: `Fresh ${song.genre} pick to explore.`,
    }));
  }

  const vocab = buildFeatureVocabulary([...allSongsForVocab, ...candidates]);
  const avgLikedVec = new Float64Array(vocab.size);
  for (const { song } of maps.likedSongs) {
    const vec = songToVector(song, vocab);
    for (let i = 0; i < vocab.size; i += 1) {
      avgLikedVec[i] += vec[i];
    }
  }
  for (let i = 0; i < vocab.size; i += 1) {
    avgLikedVec[i] /= maps.likedSongs.length;
  }

  const rawScored = candidates.map((song) => {
    const { score: stage1Score, matchedSignals } = computeStage1Score(song, maps);
    const vec = songToVector(song, vocab);
    const cosine = cosineSimilarity(vec, avgLikedVec);
    return { song, stage1Score, cosine, matchedSignals };
  });

  const maxStage1 = Math.max(0, ...rawScored.map((item) => item.stage1Score));

  return rawScored.map((item) => {
    const normStage1 = maxStage1 > 0 ? Math.max(0, item.stage1Score) / maxStage1 : 0;
    const blendedScore = 0.6 * normStage1 + 0.4 * item.cosine;
    return {
      song: item.song,
      score: blendedScore,
      stage1Score: item.stage1Score,
      cosine: item.cosine,
      reason: formatReason(item.song, item.matchedSignals, maps),
    };
  });
}

/**
 * Main recommendation entry point.
 *
 * @param {Array} catalogue - All available playable songs
 * @param {Array} ratings - Array of { song, liked, reasons }
 * @param {number} limit - Number of recommendations to return (default 10)
 * @returns {{
 *   recommendations: Array<{ song: Object, score: number, reason: string }>,
 *   isEmptyLikes: boolean,
 *   isAllLiked: boolean,
 *   notice: string | null
 * }}
 */
export function getRecommendations(catalogue, ratings, limit = 10) {
  const ratedIds = new Set(ratings.map((r) => r.song?.id).filter(Boolean));
  const unrated = catalogue.filter((song) => !ratedIds.has(song.id));

  const likedCount = ratings.filter((r) => r.liked).length;
  const isEmptyLikes = likedCount === 0;
  const isAllLiked = ratings.length > 0 && likedCount === ratings.length;

  // Edge case: User liked 0 songs -> return a diverse popular mix across genres
  if (isEmptyLikes) {
    const picked = [];
    const seenGenres = new Set();

    // First pass: 1 song per unseen genre
    for (const song of unrated) {
      if (picked.length >= limit) break;
      if (!seenGenres.has(song.genre)) {
        seenGenres.add(song.genre);
        picked.push({
          song,
          score: 0,
          reason: `Popular ${song.genre} pick — a fresh vibe to try.`,
        });
      }
    }

    // Second pass if fewer than limit genres exist
    for (const song of unrated) {
      if (picked.length >= limit) break;
      if (!picked.some((p) => p.song.id === song.id)) {
        picked.push({
          song,
          score: 0,
          reason: `Popular ${song.genre} pick — a fresh vibe to try.`,
        });
      }
    }

    return {
      recommendations: picked,
      isEmptyLikes: true,
      isAllLiked: false,
      notice: 'You were tough to please! Here is a diverse mix across genres to spark your mood.',
    };
  }

  // Score all unrated candidates using Stage 1 + Stage 2 blend
  const scored = scoreCandidates(unrated, ratings, catalogue).sort(
    (a, b) => b.score - a.score
  );

  // Light diversity filter: max 3 songs by the same artist; if all songs were liked,
  // also cap per-genre to 2 so the list stays balanced.
  const artistCounts = new Map();
  const genreCounts = new Map();
  const selected = [];
  const maxPerArtist = 3;
  const maxPerGenre = isAllLiked ? 2 : Infinity;

  for (const item of scored) {
    if (selected.length >= limit) break;
    const aCount = artistCounts.get(item.song.artist) || 0;
    const gCount = genreCounts.get(item.song.genre) || 0;
    if (aCount >= maxPerArtist || gCount >= maxPerGenre) continue;

    artistCounts.set(item.song.artist, aCount + 1);
    genreCounts.set(item.song.genre, gCount + 1);
    selected.push({
      song: item.song,
      score: item.score,
      reason: item.reason,
    });
  }

  // Fallback fill if strict caps left us under limit
  if (selected.length < limit) {
    const pickedIds = new Set(selected.map((s) => s.song.id));
    for (const item of scored) {
      if (selected.length >= limit) break;
      if (pickedIds.has(item.song.id)) continue;
      const aCount = artistCounts.get(item.song.artist) || 0;
      if (aCount >= maxPerArtist) continue;
      artistCounts.set(item.song.artist, aCount + 1);
      selected.push({
        song: item.song,
        score: item.score,
        reason: item.reason,
      });
    }
  }

  return {
    recommendations: selected,
    isEmptyLikes: false,
    isAllLiked,
    notice: isAllLiked
      ? 'You loved every track! Here is a balanced mix tailored to your favorite vibes.'
      : null,
  };
}
