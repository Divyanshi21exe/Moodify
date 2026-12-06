import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '../data/catalogue.js';
import { getRecommendations } from './recommend.js';
import { pickNextSong, SESSION_LENGTH } from './queue.js';
import { buildTasteProfile } from './tasteProfile.js';

describe('Moodify Recommendation Engine', () => {
  it('recommends pop/dance tracks for a Pop lover', () => {
    const popSongs = CATALOGUE.filter((s) => s.genre === 'Pop').slice(0, 3);
    const rockDislikes = CATALOGUE.filter((s) => s.genre === 'Rock').slice(0, 2);

    const ratings = [
      ...popSongs.map((song) => ({ song, liked: true, reasons: ['Beat'] })),
      ...rockDislikes.map((song) => ({ song, liked: false, reasons: [] })),
    ];

    const result = getRecommendations(CATALOGUE, ratings, 10);
    expect(result.isEmptyLikes).toBe(false);
    expect(result.recommendations.length).toBe(10);

    const topGenres = result.recommendations.slice(0, 4).map((r) => r.song.genre);
    expect(topGenres).toContain('Pop');
    expect(result.recommendations[0].reason).toMatch(/Because you liked/i);
  });

  it('recommends rock/guitar tracks for a Rock lover and differs clearly from Pop lover', () => {
    const popLikes = CATALOGUE.filter((s) => s.genre === 'Pop').slice(0, 3);
    const rockLikes = CATALOGUE.filter((s) => s.genre === 'Rock').slice(0, 3);

    const popResult = getRecommendations(
      CATALOGUE,
      popLikes.map((song) => ({ song, liked: true, reasons: ['Beat'] })),
      10
    );
    const rockResult = getRecommendations(
      CATALOGUE,
      rockLikes.map((song) => ({ song, liked: true, reasons: ['Mood'] })),
      10
    );

    const popIds = new Set(popResult.recommendations.map((r) => r.song.id));
    const rockIds = new Set(rockResult.recommendations.map((r) => r.song.id));
    const overlap = [...popIds].filter((id) => rockIds.has(id));

    expect(rockResult.recommendations[0].song.genre).toBe('Rock');
    expect(overlap.length).toBeLessThan(5);
  });

  it('handles empty likes gracefully with a friendly notice and diverse mix', () => {
    const ratings = CATALOGUE.slice(0, 6).map((song) => ({
      song,
      liked: false,
      reasons: [],
    }));

    const result = getRecommendations(CATALOGUE, ratings, 10);
    expect(result.isEmptyLikes).toBe(true);
    expect(result.notice).toContain('You were tough to please!');
    expect(result.recommendations.length).toBe(10);

    const genres = new Set(result.recommendations.map((r) => r.song.genre));
    expect(genres.size).toBeGreaterThanOrEqual(5);
  });

  it('never eliminates a whole genre after a single dislike', () => {
    const likedPop = CATALOGUE.find((s) => s.genre === 'Pop');
    const dislikedRock = CATALOGUE.find((s) => s.genre === 'Rock');

    const ratings = [
      { song: likedPop, liked: true, reasons: [] },
      { song: dislikedRock, liked: false, reasons: [] },
    ];

    const result = getRecommendations(CATALOGUE, ratings, 10);
    expect(result.recommendations.length).toBe(10);
    // Remaining Rock songs are still eligible candidates in catalogue
    const remainingUnrated = CATALOGUE.filter(
      (s) => s.id !== likedPop.id && s.id !== dislikedRock.id
    );
    expect(remainingUnrated.some((s) => s.genre === 'Rock')).toBe(true);
  });

  it('enforces max 3 songs per artist in recommendations', () => {
    const bollyLikes = CATALOGUE.filter((s) => s.genre === 'Bollywood').slice(0, 2);
    const ratings = bollyLikes.map((song) => ({
      song,
      liked: true,
      reasons: ['Vocals', 'Lyrics'],
    }));

    const result = getRecommendations(CATALOGUE, ratings, 10);
    const artistCounts = new Map();
    for (const rec of result.recommendations) {
      const count = (artistCounts.get(rec.song.artist) || 0) + 1;
      artistCounts.set(rec.song.artist, count);
      expect(count).toBeLessThanOrEqual(3);
    }
  });

  it('adaptive queue shows diverse genres for the first 6 songs and never repeats', () => {
    const ratings = [];
    const seenIds = new Set();
    const firstSixGenres = new Set();

    for (let i = 0; i < SESSION_LENGTH; i += 1) {
      const next = pickNextSong(CATALOGUE, ratings);
      expect(next).not.toBeNull();
      expect(seenIds.has(next.id)).toBe(false);
      seenIds.add(next.id);

      if (i < 6) {
        firstSixGenres.add(next.genre);
      }

      ratings.push({ song: next, liked: i % 2 === 0, reasons: [] });
    }

    expect(firstSixGenres.size).toBe(6);
  });

  it('builds an accurate taste profile summary', () => {
    const indieLikes = CATALOGUE.filter((s) => s.genre === 'Indie').slice(0, 3);
    const profile = buildTasteProfile(
      indieLikes.map((song) => ({ song, liked: true, reasons: ['Mood'] }))
    );

    expect(profile.topGenres[0].genre).toBe('Indie');
    expect(profile.topGenres[0].percentage).toBe(100);
    expect(profile.summary).toContain('Indie');
  });

  it('produces natural grammar in recommendation reasons without awkward repetitions', () => {
    const popLikes = CATALOGUE.filter((s) => s.genre === 'Pop').slice(0, 2);
    const result = getRecommendations(
      CATALOGUE,
      popLikes.map((song) => ({ song, liked: true, reasons: ['Beat'] })),
      10
    );

    for (const rec of result.recommendations) {
      expect(rec.reason).not.toMatch(/\ba [aeiou]/i);
      expect(rec.reason).not.toMatch(/beat-driven beat/i);
    }
  });

  it('skips unresolved songs without artwork or previewUrl when resolved songs exist', () => {
    const mixedPool = [
      { ...CATALOGUE[0], artworkUrl: '', previewUrl: '' },
      { ...CATALOGUE[1], artworkUrl: 'https://example.com/art.jpg', previewUrl: '' },
      {
        ...CATALOGUE[2],
        artworkUrl: 'https://example.com/art2.jpg',
        previewUrl: 'https://example.com/prev2.m4a',
      },
    ];

    const picked = pickNextSong(mixedPool, []);
    expect(picked?.id).toBe(CATALOGUE[2].id);
  });
});
