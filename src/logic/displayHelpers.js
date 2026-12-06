/**
 * Display-only editorial helpers: per-genre accent palette & taste persona map.
 * Does NOT affect recommendation or taste-profile scoring.
 */

export const GENRE_ACCENTS = {
  Pop: '#ff6f8a',
  Indie: '#a9c7a0',
  Bollywood: '#ffb347',
  Rock: '#ff7a45',
  Jazz: '#4fd9c9',
  'Hip-Hop': '#e8c547',
  Electronic: '#b6e24a',
  'Lo-fi': '#b7a6e0',
  'Lo-fi / Chill': '#b7a6e0',
  'R&B': '#e08fb0',
  Classical: '#efe4cf',
  Acoustic: '#efe4cf',
};

export function getGenreAccent(genre) {
  return GENRE_ACCENTS[genre] || '#ff6f8a';
}

const GENRE_PERSONA_NOUN = {
  Pop: 'Pop Optimist',
  Indie: 'Indie Romantic',
  Bollywood: 'Cinema Dreamer',
  Rock: 'Guitar Purist',
  Jazz: 'Velvet Archivist',
  'Hip-Hop': 'Rhythm Architect',
  Electronic: 'Pulse Voyager',
  'Lo-fi': 'Night Owl',
  'Lo-fi / Chill': 'Night Owl',
  'R&B': 'Soul Minimalist',
  Classical: 'Chamber Poet',
  Acoustic: 'Fireside Storyteller',
};

const TAG_PERSONA_PREFIX = {
  mellow: 'The Late-Night',
  dreamy: 'The Late-Night',
  atmospheric: 'The After-Hours',
  chill: 'The Quiet-Room',
  nostalgic: 'The Analog',
  romantic: 'The Candlelit',
  emotional: 'The Deep-Cut',
  storytelling: 'The Lyric-First',
  'vocal-driven': 'The Velvet-Voice',
  soulful: 'The Warm-Tone',
  energetic: 'The High-Voltage',
  dance: 'The Floor-Ready',
  upbeat: 'The Sunlit',
  groovy: 'The Pocket-Groove',
  'beat-driven': 'The Heavy-Beat',
  synth: 'The Neon-Wire',
  guitar: 'The Six-String',
  acoustic: 'The Unplugged',
  piano: 'The Ivory-Key',
  melodic: 'The Golden-Hook',
  catchy: 'The Earworm',
  anthem: 'The Main-Stage',
};

/**
 * Generates a two-part editorial persona headline from top genre + top tag.
 * Returns { prefix, italic } so the second half renders in Playfair italic.
 */
export function getTastePersona(profile) {
  if (!profile || profile.totalLiked === 0) {
    return {
      prefix: 'The Discerning',
      italic: 'Crate Selector',
    };
  }

  const topGenre = profile.topGenres?.[0]?.genre || '';
  const topTag = profile.topTags?.[0] || '';

  const prefix = TAG_PERSONA_PREFIX[topTag] || 'The Late-Night';
  const italic = GENRE_PERSONA_NOUN[topGenre] || 'Sound Collector';

  return { prefix, italic };
}
