/**
 * Taste Profile Builder (Pure Functions)
 *
 * Summarizes the user's liked songs into top 3 genres (with percentages),
 * top tags, artists they responded to, and a natural one-sentence summary.
 */

import { REASON_TO_TAGS } from './recommend.js';

export function buildTasteProfile(ratings) {
  const likedEntries = ratings.filter((r) => r.liked && r.song);

  if (likedEntries.length === 0) {
    return {
      totalLiked: 0,
      totalRated: ratings.length,
      topGenres: [],
      topTags: [],
      topArtists: [],
      summary:
        'You were tough to please — none of the previews matched your vibe this round, so we picked a diverse mix for you.',
    };
  }

  const genreCounts = new Map();
  const tagCounts = new Map();
  const artistCounts = new Map();

  for (const { song, reasons = [] } of likedEntries) {
    genreCounts.set(song.genre, (genreCounts.get(song.genre) || 0) + 1);
    artistCounts.set(song.artist, (artistCounts.get(song.artist) || 0) + 1);

    for (const tag of song.tags || []) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }

    for (const reason of reasons) {
      const mapped = REASON_TO_TAGS[reason] || [];
      for (const tag of mapped) {
        if ((song.tags || []).includes(tag)) {
          tagCounts.set(tag, (tagCounts.get(tag) || 0) + 0.5);
        }
      }
    }
  }

  // Top 3 genres with share percentages relative to total liked songs
  const topGenres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([genre, count]) => ({
      genre,
      count,
      percentage: Math.round((count / likedEntries.length) * 100),
    }));

  // Top 6 tags
  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([tag]) => tag);

  // Top 5 artists
  const topArtists = Array.from(artistCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([artist, count]) => ({ artist, count }));

  // Generate one-sentence taste summary
  let summary;
  const g1 = topGenres[0]?.genre;
  const g2 = topGenres[1]?.genre;
  const t1 = topTags[0];
  const t2 = topTags[1];

  if (likedEntries.length === ratings.length && ratings.length >= 10) {
    summary = `You have an eclectic ear across ${g1}${
      g2 ? ` and ${g2}` : ''
    }, gravitating toward ${t1 || 'melodic'}${t2 ? ` and ${t2}` : ''} tracks.`;
  } else if (g1 && g2 && t1) {
    summary = `You lean towards ${g1} and ${g2} with a love for ${t1}${
      t2 ? ` and ${t2}` : ''
    } sounds.`;
  } else if (g1 && t1) {
    summary = `You gravitate strongly towards ${g1} with a clear taste for ${t1}${
      t2 ? ` and ${t2}` : ''
    } music.`;
  } else {
    summary = `You enjoy ${g1 || 'diverse'} music with a distinctive personal vibe.`;
  }

  return {
    totalLiked: likedEntries.length,
    totalRated: ratings.length,
    topGenres,
    topTags,
    topArtists,
    summary,
  };
}
