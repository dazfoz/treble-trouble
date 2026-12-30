export function Wordmark() {
  return (
    <h1 class="wordmark" aria-label="Treble Trouble">
      <svg viewBox="0 0 356 190" aria-hidden="true">
        <g transform="rotate(-7 135 90)" class="wm">
          {[0, 1, 2].map(i => <g key={i} transform={`translate(${6 - i * 3} ${9 - i * 3})`}><text x="8" y="78" class={'wl l' + i}>Treble</text><text x="20" y="146" class={'wl l' + i}>Trouble</text></g>)}
        </g>
        <g transform="translate(62 0)"><g class="wmdart"><path d="M224 30 188 60" stroke="#2b1038" stroke-width="11" stroke-linecap="round" /><path d="M224 30 188 60" stroke="#fff4dc" stroke-width="5" stroke-linecap="round" /><path d="M218 34 230 10l18-7-1 17 17 4-13 17z" fill="#35c9a5" stroke="#2b1038" stroke-width="5" stroke-linejoin="round" /></g></g>
      </svg>
    </h1>
  );
}
