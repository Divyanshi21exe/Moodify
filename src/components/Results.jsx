import React, { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { TasteProfile } from './TasteProfile.jsx';
import { RecommendationCard } from './RecommendationCard.jsx';
import { buildTasteProfile } from '../logic/tasteProfile.js';
import { getRecommendations } from '../logic/recommend.js';
import { getTastePersona } from '../logic/displayHelpers.js';

/**
 * Draws a cream-paper Taste Receipt PNG fallback on canvas if html-to-image fails.
 */
function exportReceiptCanvasFallback(profile, persona) {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1040;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#efe4cf';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#1c130d';
  ctx.textAlign = 'center';

  ctx.font = '500 22px monospace';
  ctx.fillText('* MOODIFY RECORDS *', 400, 88);

  ctx.font = '600 58px Georgia, serif';
  ctx.fillText('Taste Receipt', 400, 162);

  ctx.font = '400 22px monospace';
  ctx.fillText(`${profile.totalRated} RECORDS SPUN - ${profile.totalLiked} KEPT`, 400, 214);

  ctx.textAlign = 'left';
  let y = 300;
  for (const g of profile.topGenres) {
    ctx.fillStyle = '#1c130d';
    ctx.font = '500 22px monospace';
    ctx.fillText(g.genre.toUpperCase(), 72, y);
    ctx.textAlign = 'right';
    ctx.fillText(`${g.percentage}%`, 728, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(28, 19, 13, 0.16)';
    ctx.fillRect(72, y + 14, 656, 12);
    ctx.fillStyle = '#1c130d';
    ctx.fillRect(72, y + 14, Math.max(16, (656 * g.percentage) / 100), 12);
    y += 74;
  }

  const vibes = (profile.topTags || []).slice(0, 3).map((t) => t.toUpperCase()).join(' · ');
  ctx.fillStyle = '#1c130d';
  ctx.font = '400 20px monospace';
  ctx.fillText(`TOP VIBES: ${vibes || 'OPEN EARS'}`, 72, y + 40);

  ctx.strokeStyle = '#b4443a';
  ctx.lineWidth = 5;
  ctx.strokeRect(72, y + 84, 656, 86);
  ctx.fillStyle = '#b4443a';
  ctx.textAlign = 'center';
  ctx.font = '700 24px monospace';
  ctx.fillText(`YOU ARE: ${persona.prefix} ${persona.italic}`.toUpperCase(), 400, y + 136);

  ctx.fillStyle = '#1c130d';
  ctx.font = '400 20px monospace';
  ctx.fillText('THANK YOU FOR DIGGING', 400, 960);

  return canvas.toDataURL('image/png');
}

/**
 * Editorial two-column Results Screen:
 *   Left:  Cream-paper Taste Receipt + Restart & Save my card pills
 *   Right: "FOR YOU" + 8-10 1px-separated playable recommendation rows
 */
export function Results({ playableSongs, ratings, audio, onRestart }) {
  const [isSaving, setIsSaving] = useState(false);
  const receiptRef = useRef(null);

  const profile = useMemo(() => buildTasteProfile(ratings), [ratings]);
  const { recommendations, notice } = useMemo(
    () => getRecommendations(playableSongs, ratings, 10),
    [playableSongs, ratings]
  );

  const handleSaveCard = async () => {
    if (!receiptRef.current || isSaving) return;
    setIsSaving(true);
    try {
      let dataUrl;
      try {
        dataUrl = await toPng(receiptRef.current, {
          pixelRatio: 2,
        });
      } catch {
        try {
          dataUrl = await toPng(receiptRef.current, {
            skipFonts: true,
            pixelRatio: 2,
          });
        } catch {
          dataUrl = exportReceiptCanvasFallback(profile, getTastePersona(profile));
        }
      }

      if (dataUrl) {
        const link = document.createElement('a');
        link.download = 'moodify-taste-receipt.png';
        link.href = dataUrl;
        link.click();
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="results-editorial screen-enter" aria-label="Your music taste results">
      <div className="results-left">
        <TasteProfile ref={receiptRef} profile={profile} notice={notice} />

        <div className="results-buttons">
          <button type="button" className="pill-btn pill-btn--filled" onClick={onRestart}>
            Restart
          </button>
          <button
            type="button"
            className="pill-btn pill-btn--outlined"
            onClick={handleSaveCard}
            disabled={isSaving}
          >
            {isSaving ? 'Saving...' : 'Save my card'}
          </button>
        </div>
      </div>

      <div className="results-right">
        <span className="for-you-label">For You</span>
        <div role="list" aria-label="Recommended songs">
          {recommendations.map((rec) => {
            const isPlaying = audio.activeTrackId === rec.song.id && audio.isPlaying;
            return (
              <div key={rec.song.id} role="listitem">
                <RecommendationCard
                  recommendation={rec}
                  isPlaying={isPlaying}
                  onTogglePlay={() => audio.toggle(rec.song.previewUrl, rec.song.id)}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
