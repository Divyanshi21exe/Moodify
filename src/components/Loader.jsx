import React from 'react';

/**
 * Editorial Loading State: mono "Loading the crate" paired with the 1px sweep line under wordmark.
 */
export function Loader({ message = 'Loading the crate' }) {
  return (
    <div className="editorial-state screen-enter" role="status" aria-live="polite">
      <p className="mono-label">{message}</p>
    </div>
  );
}
