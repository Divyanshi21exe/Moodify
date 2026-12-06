import React, { forwardRef } from 'react';
import { getTastePersona } from '../logic/displayHelpers.js';

/**
 * Cream-paper "Taste Receipt" card (left column of Results):
 *   - "* MOODIFY RECORDS *"
 *   - "Taste Receipt" (Playfair 32px)
 *   - "X RECORDS SPUN - Y KEPT"
 *   - Dashed rule + top 3 genres with solid dark bars
 *   - Dashed rule + "TOP VIBES: ..." (top 3 tags)
 *   - Red rotated stamp box: "YOU ARE: <PERSONA>"
 *   - "THANK YOU FOR DIGGING"
 */
export const TasteProfile = forwardRef(function TasteProfile({ profile, notice }, ref) {
  const persona = getTastePersona(profile);
  const topThreeTags = (profile.topTags || []).slice(0, 3);
  const stampText = `YOU ARE: ${persona.prefix} ${persona.italic}`.toUpperCase();

  return (
    <article className="taste-receipt" ref={ref} aria-label="Taste Receipt">
      <p className="receipt__header-mark">* MOODIFY RECORDS *</p>
      <h1 className="receipt__title">Taste Receipt</h1>
      <p className="receipt__counts">
        {profile.totalRated} RECORDS SPUN - {profile.totalLiked} KEPT
      </p>

      <hr className="receipt__rule" />

      {profile.topGenres.length > 0 ? (
        <div className="receipt__genres" aria-label="Top genres">
          {profile.topGenres.map((item) => (
            <div key={item.genre} className="receipt-genre">
              <div className="receipt-genre__row">
                <span>{item.genre}</span>
                <span>{item.percentage}%</span>
              </div>
              <div className="receipt-genre__track" aria-hidden="true">
                <div
                  className="receipt-genre__fill"
                  style={{ width: `${Math.max(4, item.percentage)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="receipt__notice">
          {notice || 'NO TRACKS KEPT THIS SESSION.'}
        </p>
      )}

      {notice && profile.topGenres.length > 0 && (
        <p className="receipt__notice">{notice}</p>
      )}

      <hr className="receipt__rule" />

      <p className="receipt__vibes" aria-label="Top vibes">
        TOP VIBES:{' '}
        {topThreeTags.length > 0
          ? topThreeTags.map((tag) => tag.toUpperCase()).join(' · ')
          : 'OPEN EARS · FRESH DISCOVERY'}
      </p>

      <div className="receipt__stamp">{stampText}</div>

      <p className="receipt__thanks">THANK YOU FOR DIGGING</p>
    </article>
  );
});
