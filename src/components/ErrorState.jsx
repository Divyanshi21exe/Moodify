import React from 'react';

/**
 * Editorial Error State: mono message with an underlined "Retry" action.
 */
export function ErrorState({ message, onRetry }) {
  return (
    <div className="editorial-state screen-enter" role="alert">
      <p className="mono-label">
        {message || 'Could not reach Apple iTunes previews. Check your connection.'}
      </p>
      <button type="button" className="editorial-retry" onClick={onRetry}>
        Retry
      </button>
    </div>
  );
}
