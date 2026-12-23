export const GLOBAL_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; scrollbar-width: thin; scrollbar-color: rgba(128,128,128,0.28) transparent; }
  html, body { height: 100%; width: 100%; }
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-thumb { background: rgba(128,128,128,0.28); border-radius: 999px; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(128,128,128,0.48); }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
  ::-webkit-scrollbar-corner { background: transparent; }

  @keyframes fadeInSlide {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes rowIn {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes artFade {
    from { opacity: 0; transform: scale(0.97); }
    to   { opacity: 1; transform: scale(1); }
  }
  @keyframes popIn {
    from { opacity: 0; transform: translateY(18px) scale(0.96); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }

  /* Pause non-essential transitions and heavy fluid orb animations during live
     window resize so cards/bars track the cursor without DWM flicker. */
  html.is-window-resizing *,
  html.is-window-resizing *::before,
  html.is-window-resizing *::after {
    transition-duration: 0s !important;
  }
  html.is-window-resizing .fluid-orb,
  html.is-window-resizing .fb-wave,
  html.is-window-resizing .fb-prism-piece,
  html.is-window-resizing .fb-nebula-blob {
    animation-play-state: paused !important;
  }
  @keyframes fluidMorph1 {
    0%   { transform: translate(-10%,-15%) rotate(0deg)   scale(1.15); }
    33%  { transform: translate(15%, 10%) rotate(120deg)  scale(1.35); }
    66%  { transform: translate(-5%, 20%) rotate(240deg)  scale(1.05); }
    100% { transform: translate(-10%,-15%) rotate(360deg) scale(1.15); }
  }
  @keyframes fluidMorph2 {
    0%   { transform: translate(10%, 15%) rotate(0deg)    scale(1.2); }
    33%  { transform: translate(-20%,-10%) rotate(-120deg) scale(0.95); }
    66%  { transform: translate(15%,-20%) rotate(-240deg)  scale(1.4); }
    100% { transform: translate(10%, 15%) rotate(-360deg)  scale(1.2); }
  }
  @keyframes fluidMorph3 {
    0%   { transform: translate(-15%, 10%) scale(1.1); opacity: 0.7; }
    50%  { transform: translate(10%,-15%)  scale(1.35); opacity: 1; }
    100% { transform: translate(-15%, 10%) scale(1.1); opacity: 0.7; }
  }
  @keyframes eqPulse { 0%,100% { height: 25%; } 50% { height: 100%; } }
  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes loadingPulse { 0%,100% { opacity: 0.4; } 50% { opacity: 1; } }

  .animate-spin { animation: spin 0.9s linear infinite; }
  .animate-pulse { animation: loadingPulse 1.4s ease-in-out infinite; }

  .view-fade { animation: fadeInSlide 0.28s cubic-bezier(0.16,1,0.3,1); }
  .row-in    { animation: rowIn 0.24s cubic-bezier(0.16,1,0.3,1) both; }
  .art-fade  { animation: artFade 0.3s  cubic-bezier(0.16,1,0.3,1); }

  .app-shell {
    display: flex; height: 100vh; width: 100vw;
    padding: calc(var(--titlebar-h, 0px) + var(--frame-gap, 8px)) var(--frame-gap, 8px) calc(82px + var(--frame-gap, 8px)) var(--frame-gap, 8px);
    gap: var(--frame-gap, 8px);
    --hairline: color-mix(in srgb, var(--text-primary) 7%, transparent);
    --surface-frame: color-mix(in srgb, var(--sidebar-bg) 86%, var(--bg));
    --surface-rail: color-mix(in srgb, var(--sidebar-bg) 92%, var(--card-bg));
    --surface-canvas: color-mix(in srgb, var(--bg) 64%, var(--card-bg));
    --surface-card: color-mix(in srgb, var(--card-bg) 76%, transparent);
    --art-accent: var(--accent);
    --art-tint: transparent;
    background: var(--surface-frame); color: var(--text-primary);
    font-family: var(--font); overflow: hidden; position: relative;

    /* ── Glass system (theme-derived, so every preset + custom theme adapts) ── */
    --glass-bg: var(--surface-card);
    --glass-bg-strong: color-mix(in srgb, var(--card-bg) 88%, transparent);
    --glass-panel: var(--surface-canvas);
    --glass-chrome: color-mix(in srgb, var(--surface-frame) 84%, transparent);
    --glass-edge: var(--hairline);
    --glass-sheen: color-mix(in srgb, var(--text-primary) 4%, transparent);
    --glass-rim: inset 0 1px 0 color-mix(in srgb, var(--text-primary) 10%, transparent), inset 0 0 0 1px var(--hairline);
    --glass-blur: 24px;
    --spring: cubic-bezier(0.34, 1.38, 0.64, 1);
    --spring-soft: cubic-bezier(0.22, 1.12, 0.36, 1);
  }
  .app-shell[data-theme-surface="solid"] {
    --surface-card: var(--card-bg);
    --glass-bg: var(--card-bg);
    --glass-bg-strong: var(--card-bg);
    --glass-chrome: var(--surface-frame);
    --glass-sheen: transparent;
  }
  .app-shell[data-theme-surface="minimal"] {
    --surface-card: color-mix(in srgb, var(--card-bg) 42%, transparent);
    --glass-bg-strong: color-mix(in srgb, var(--card-bg) 68%, transparent);
  }
  .app-shell[data-theme-border="none"] {
    --hairline: transparent;
    --glass-edge: transparent;
    --glass-rim: none;
  }
  .app-shell[data-theme-border="crisp"] {
    --hairline: color-mix(in srgb, var(--text-primary) 16%, transparent);
    --glass-edge: var(--hairline);
  }
  .app-shell[data-theme-bg-pattern="radial"] {
    background:
      radial-gradient(circle at 12% 0%, color-mix(in srgb, var(--art-accent, var(--accent)) 14%, transparent) 0%, transparent 52%),
      var(--surface-frame);
  }
  .app-shell[data-theme-bg-pattern="diagonal"] {
    background: linear-gradient(
      135deg,
      var(--bg) 0%,
      var(--surface-frame) 55%,
      color-mix(in srgb, var(--art-accent, var(--accent)) 10%, var(--card-bg)) 100%
    );
  }
  .app-shell[data-theme-radius="sharp"] .rail,
  .app-shell[data-theme-radius="sharp"] .content,
  .app-shell[data-theme-radius="sharp"] .dock-panel,
  .app-shell[data-theme-radius="sharp"] .ws-tabbar,
  .app-shell[data-theme-radius="sharp"] .settings-section,
  .app-shell[data-theme-radius="sharp"] .album-card,
  .app-shell[data-theme-radius="sharp"] .modal,
  .app-shell[data-theme-radius="sharp"] .theme-card,
  .app-shell[data-theme-radius="sharp"] .opt-card {
    border-radius: 6px;
  }
  .app-shell[data-theme-radius="sharp"] .discover-header,
  .app-shell[data-theme-radius="sharp"] .home-tile,
  .app-shell[data-theme-radius="sharp"] .tile-hero,
  .app-shell[data-theme-radius="sharp"] .dock-np-cover,
  .app-shell[data-theme-radius="sharp"] .dock-lyrics-preview,
  .app-shell[data-theme-radius="sharp"] .album-card-art {
    border-radius: 2px;
  }
  .app-shell[data-theme-radius="sharp"] .search-pill,
  .app-shell[data-theme-radius="sharp"] .seg,
  .app-shell[data-theme-radius="sharp"] .btn,
  .app-shell[data-theme-radius="sharp"] .track-row {
    border-radius: 4px;
  }
  .app-shell[data-theme-radius="pill"] .rail,
  .app-shell[data-theme-radius="pill"] .content,
  .app-shell[data-theme-radius="pill"] .dock-panel,
  .app-shell[data-theme-radius="pill"] .ws-tabbar {
    border-radius: 24px;
  }
  .app-shell[data-theme-radius="pill"] .settings-section,
  .app-shell[data-theme-radius="pill"] .album-card,
  .app-shell[data-theme-radius="pill"] .modal,
  .app-shell[data-theme-radius="pill"] .theme-card {
    border-radius: 22px;
  }
  .app-shell[data-theme-radius="pill"] .discover-header,
  .app-shell[data-theme-radius="pill"] .home-tile,
  .app-shell[data-theme-radius="pill"] .tile-hero,
  .app-shell[data-theme-radius="pill"] .dock-np-cover,
  .app-shell[data-theme-radius="pill"] .dock-lyrics-preview,
  .app-shell[data-theme-radius="pill"] .album-card-art {
    border-radius: 14px;
  }
  .app-shell[data-theme-radius="pill"] .opt-card,
  .app-shell[data-theme-radius="pill"] .track-row,
  .app-shell[data-theme-radius="pill"] .seg {
    border-radius: 14px;
  }

  /* Fluid Ambient Orbs */
  .fluid-bg-container {
    position: fixed; inset: -6%; pointer-events: none;
    z-index: 0; overflow: hidden; transition: opacity 0.8s ease;
    /* GPU containment: the blurred layer is huge and continuously animating.
       paint-containment caps its raster/repaint scope and isolation keeps it
       from blending with the page — both keep the compositor cost predictable
       (this layer is the known source of the "whole window goes black" crash
       on weaker Windows GPU stacks). */
    contain: paint; isolation: isolate;
  }
  .fluid-orb { position: absolute; border-radius: 50%; background-size: cover; background-position: center; will-change: transform, opacity; }
  .fluid-orb.orb-1 { top: 5%; left: 5%; width: 55vw; height: 55vw; }
  .fluid-orb.orb-2 { bottom: 5%; right: 5%; width: 58vw; height: 58vw; }
  .fluid-orb.orb-3 { top: 25%; left: 30%; width: 48vw; height: 48vw; }
  .fluid-scrim { position: fixed; inset: 0; pointer-events: none; z-index: 1; transition: background 0.4s ease; }
  .theme-bg-image {
    position: fixed; inset: -24px; pointer-events: none; z-index: 0;
    background-size: cover; background-position: center;
    will-change: opacity, filter;
    transition: opacity 0.35s ease;
  }

  /* Fluid background — extra ambient modes built from the album art.
     Each piece is a deformed, heavily-blurred crop of the cover (the container
     applies the blur), so they read as soft organic backdrops instead of flat
     color stripes. Without cover art they fall back to theme gradients. */
  .fb-waves { position: absolute; inset: -12%; overflow: hidden; }
  .fb-wave {
    position: absolute; width: 180%; height: 44%; border-radius: 50%; left: -40%;
    background-size: cover; background-position: center;
    will-change: transform;
  }
  .fb-wave-1 {
    top: -6%;
    background-image: linear-gradient(90deg, transparent, var(--accent), transparent);
    opacity: 0.5;
    animation: fbWaveDrift 20s ease-in-out infinite alternate;
  }
  .fb-wave-2 {
    top: 10%;
    background-image: linear-gradient(90deg, transparent, var(--sidebar-bg), transparent);
    opacity: 0.45;
    animation: fbWaveDrift 26s ease-in-out infinite alternate;
    animation-delay: -7s;
  }
  .fb-wave-3 {
    top: 26%;
    background-image: linear-gradient(90deg, transparent, var(--text-primary), transparent);
    opacity: 0.4;
    animation: fbWaveDrift 32s ease-in-out infinite alternate;
    animation-delay: -14s;
  }
  .fb-wave-4 {
    top: 42%;
    background-image: linear-gradient(90deg, transparent, var(--accent), transparent);
    opacity: 0.35;
    animation: fbWaveDrift 38s ease-in-out infinite alternate;
    animation-delay: -21s;
  }
  @keyframes fbWaveDrift {
    from { transform: translate3d(-10%, -2%, 0) rotate(-4deg) scaleY(0.96); }
    to   { transform: translate3d(10%, 3%, 0) rotate(4deg) scaleY(1.06); }
  }
  .fb-prism { position: absolute; inset: -18%; }
  .fb-prism-piece {
    position: absolute; border-radius: 46%;
    background-size: cover; background-position: center;
    will-change: transform;
  }
  .fb-prism-1 {
    width: 92%; height: 92%; top: -30%; left: 6%;
    background-image: linear-gradient(135deg, transparent, var(--accent), transparent);
    opacity: 0.5;
    animation: fbPrismSpin ease-in-out infinite alternate;
    animation-duration: 22s;
  }
  .fb-prism-2 {
    width: 78%; height: 78%; bottom: -30%; right: -2%;
    background-image: linear-gradient(135deg, transparent, var(--sidebar-bg), transparent);
    opacity: 0.55;
    animation: fbPrismSpin ease-in-out infinite alternate;
    animation-duration: 30s;
    animation-delay: -8s;
  }
  .fb-prism-3 {
    width: 60%; height: 60%; top: 24%; left: 28%;
    background-image: linear-gradient(135deg, transparent, var(--text-primary), transparent);
    opacity: 0.4;
    animation: fbPrismSpin ease-in-out infinite alternate;
    animation-duration: 38s;
    animation-delay: -14s;
  }
  @keyframes fbPrismSpin {
    from { transform: rotate(-8deg) scale(0.9); }
    to   { transform: rotate(8deg) scale(1.1); }
  }
  .fb-nebula { position: absolute; inset: -18%; }
  .fb-blob {
    position: absolute; border-radius: 50%;
    background-size: cover; background-position: center;
    animation: fbNebulaSwirl 18s ease-in-out infinite alternate;
    will-change: transform;
  }
  .fb-blob-1 {
    width: 90%; height: 90%; top: -35%; left: 0%;
    background-image: radial-gradient(circle, var(--accent) 0%, rgba(0,0,0,0) 70%);
    opacity: 0.55;
    animation-duration: 16s;
  }
  .fb-blob-2 {
    width: 78%; height: 78%; bottom: -35%; right: -5%;
    background-image: radial-gradient(circle, var(--sidebar-bg) 0%, rgba(0,0,0,0) 66%);
    opacity: 0.6;
    animation-duration: 22s;
    animation-delay: -8s;
  }
  .fb-blob-3 {
    width: 60%; height: 60%; top: 28%; left: 30%;
    background-image: radial-gradient(circle, var(--text-primary) 0%, rgba(0,0,0,0) 58%);
    opacity: 0.45;
    animation-duration: 28s;
    animation-delay: -14s;
  }
  @keyframes fbNebulaSwirl {
    from { transform: scale(0.85) translate3d(-4%, 3%, 0) rotate(-6deg); }
    to   { transform: scale(1.18) translate3d(4%, -3%, 0) rotate(6deg); }
}
  /* Left Rail */
  .rail {
    flex-shrink: 0; background: var(--surface-rail);
    border: 1px solid var(--hairline);
    border-radius: 18px;
    box-shadow: inset 0 1px 0 var(--glass-sheen), 0 6px 20px rgba(0,0,0,0.16);
    display: flex; flex-direction: column; align-items: center;
    padding: 12px 0; gap: 6px; z-index: 20; position: relative;
    transition: width 0.22s cubic-bezier(0.4, 0, 0.2, 1);
    overflow: hidden;
  }
  .rail.rail-resizing { transition: none; }
  /* Fluid-gated rail glass: with the ambient background enabled there is
     actually something animated behind the rail to melt into, so it gets a
     real backdrop blur. Without the fluid bg the rail keeps its solid elevation —
     a blur over a flat color is invisible and would only add a compositor
     layer for nothing. */
  .app-shell:has(.fluid-bg-container, .theme-bg-image) .rail {
    background: color-mix(in srgb, var(--surface-rail) 78%, transparent);
    backdrop-filter: blur(var(--glass-blur)) saturate(135%);
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(135%);
  }
  .rail-collapse-btn {
    width: 28px; height: 28px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    border: none; border-radius: 999px; cursor: pointer;
    background: transparent; color: var(--text-secondary);
    transition: var(--transition); font-family: var(--font);
    margin: 0 auto 10px;
  }
  .rail-collapse-btn:hover { background: rgba(128,128,128,0.14); color: var(--text-primary); }
  .rail-resizer {
    position: absolute; top: 0; right: -5px; bottom: 0;
    width: 12px; cursor: ew-resize; z-index: 30; touch-action: none;
  }
  .rail-resizer::after {
    content: ''; position: absolute; top: 0; bottom: 0; left: 5px;
    width: 2px; background: transparent; transition: background 0.15s ease;
    border-radius: 2px;
  }
  .rail-resizer:hover::after,
  .rail.rail-resizing .rail-resizer::after {
    background: var(--accent); opacity: 0.55;
  }
  /* Collapsed: slim icon-only rail */
  .rail.rail-collapsed { align-items: center; }
  .rail.rail-collapsed .rail-btn { width: 48px; }
  .rail.rail-collapsed .rail-btn .lbl { display: none; }
  .rail.rail-collapsed .rail-actions { padding: 0 10px; }
  /* Expanded wide mode (width >= 140px): labels inline, full-width rows */
  .rail.rail-wide { align-items: stretch; padding: 10px 10px 12px; }
  .rail.rail-wide .rail-collapse-btn { align-self: flex-start; margin: 0 0 10px 2px; }
  .rail.rail-wide .rail-nav { width: 100%; }
  .rail.rail-wide .rail-btn {
    width: 100%; height: 46px; flex-direction: row; justify-content: flex-start;
    gap: 10px; padding: 0 12px; border-radius: 8px;
  }
  .rail.rail-wide .rail-btn .lbl {
    font-size: 12.5px; font-weight: 700; letter-spacing: 0.2px;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .rail.rail-wide .rail-actions { padding: 0; }
  .rail.rail-wide .rail-fab { justify-content: center; }
  .rail-logo { width: max-content; height: max-content; background: transparent; margin-bottom: 16px; transition: transform 0.8s cubic-bezier(0.34,1.56,0.64,1); cursor: pointer; display: flex; align-items: center; justify-content: center; }
  .rail-logo:hover { transform: scale(1.06) rotate(-3deg); }
  .rail-logo img { width: 20px; height: 20px; display: block; }
  .rail-nav { display: flex; flex-direction: column; gap: 4px; flex: 1; }
  .rail-btn { width: 52px; height: 50px; border-radius: 12px; background: transparent; border: none;
    color: var(--text-secondary); cursor: pointer; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 4px; transition: var(--transition);
    font-family: var(--font); position: relative; }
  .rail-btn:hover { color: var(--text-primary); background: rgba(128,128,128,0.12); }
  .rail-btn[data-active="true"] { background: var(--glass-bg-strong); color: var(--text-primary); box-shadow: inset 0 1px 0 var(--glass-sheen); }
  .rail-btn[data-active="true"] svg { color: var(--accent); transform: scale(1.08); }
  .rail-btn .lbl { font-size: 10.5px; font-weight: 700; letter-spacing: 0.2px; }
  .rail-actions { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 0 10px; width: 100%; }
  .rail-fab { width: 42px; height: 42px; border-radius: 50%; border: none; cursor: pointer; font-size: 12.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px; transition: var(--transition); }
  .rail.rail-wide .rail-fab { width: 100%; height: 38px; border-radius: 10px; }
  .rail-fab.primary { background: var(--accent); color: var(--bg); }
  .rail-fab.primary:hover { filter: brightness(1.12); }
  .rail-fab.ghost { background: var(--glass-bg-strong); color: var(--text-primary); border: 1px solid var(--glass-edge); }
  .rail-fab.ghost:hover { background: rgba(128,128,128,0.1); }

  /* Main content */
  .content {
    flex: 1; overflow-y: auto; overflow-x: hidden; overflow-anchor: none; padding: 10px 16px 24px;
    min-width: 0; position: relative; z-index: 10;
    container-type: inline-size; container-name: content;
    border-radius: 18px;
    background: var(--surface-canvas);
    border: 1px solid var(--hairline);
    box-shadow: inset 0 1px 0 var(--glass-sheen), 0 6px 20px rgba(0,0,0,0.14);
    /* Reserve the scrollbar lane even on views that don't scroll, so switching
       between e.g. Home (fits) and Library (scrolls) never shifts the layout. */
    scrollbar-gutter: stable;
    -webkit-font-smoothing: antialiased; text-rendering: auto;
  }
  .app-shell:has(.fluid-bg-container) .content {
    background: color-mix(in srgb, var(--surface-canvas) 82%, transparent);
  }
  .app-shell:has(.theme-bg-image) .content {
    background: color-mix(in srgb, var(--surface-canvas) 74%, transparent);
  }
  .content > .view-fade {
    width: 100%;
  }
  .content-header { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 16px; flex-wrap: wrap; }
  .eyebrow { font-size: 12px; font-weight: 800; color: var(--text-secondary); letter-spacing: 0.8px; margin: 0 0 12px; text-transform: uppercase; }

  /* Search pill */
  .search-pill { display: flex; align-items: center; gap: 10px; background: var(--glass-bg);
    border: 1px solid var(--glass-edge); border-radius: 999px; padding: 10px 16px;
    max-width: 380px; flex: 1; min-width: 200px;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.04);
    transition: border-color 0.18s ease, box-shadow 0.22s ease, background 0.18s ease; }
  .search-pill:hover { border-color: color-mix(in srgb, var(--text-primary) 20%, transparent); }
  .search-pill:focus-within { border-color: var(--accent); box-shadow: 0 0 0 2px rgba(128,128,128,0.14); }
  .search-pill input { flex: 1; background: transparent; border: none; outline: none;
    color: var(--text-primary); font-size: 13.5px; font-family: var(--font); margin: 0; padding: 0; }
  .search-pill input::placeholder { color: var(--text-secondary); opacity: 0.75; }
  .search-pill svg { color: var(--text-secondary); flex-shrink: 0; }
  .search-pill svg:hover { color: var(--text-primary); }

  /* Segmented control — stretchy sliding active pill */
  .seg { position: relative; display: flex; width: fit-content; max-width: 100%; flex-wrap: wrap; gap: 2px; background: var(--glass-bg); padding: 4px; border-radius: 10px; border: 1px solid var(--glass-edge); box-shadow: inset 0 1px 0 var(--glass-sheen); isolation: isolate; }
  .seg-indicator {
    position: absolute; top: 0; left: 0; z-index: 0;
    border-radius: 6px;
    background: var(--accent);
    pointer-events: none;
    opacity: 0;
    transition:
      transform 0.34s cubic-bezier(0.22, 1.32, 0.36, 1),
      width 0.34s cubic-bezier(0.22, 1.32, 0.36, 1),
      height 0.28s cubic-bezier(0.22, 1, 0.36, 1),
      opacity 0.16s ease;
    will-change: transform, width;
  }
  .seg button { position: relative; z-index: 1; background: transparent; border: none; color: var(--text-secondary); padding: 7px 14px; border-radius: 6px; font-size: 12.5px; font-weight: 700; cursor: pointer; font-family: var(--font); transition: background 0.2s cubic-bezier(0.22, 1, 0.36, 1), color 0.18s ease, transform 0.18s cubic-bezier(0.22, 1.4, 0.36, 1); display: flex; align-items: center; gap: 6px; }
  .seg button:hover:not([data-active="true"]) { color: var(--text-primary); background: rgba(128,128,128,0.1); }
  .seg button:active { transform: scale(0.93); }
  .seg button[data-active="true"] { background: transparent; color: var(--bg); }
  .seg:not(:has(> .seg-indicator)) button[data-active="true"] { background: var(--accent); }

  /* Track Table */
  .track-table { width: 100%; border-collapse: collapse; }
  .track-head-row { display: grid; grid-template-columns: 32px minmax(0, 2.4fr) minmax(0, 1.3fr) minmax(0, 1.2fr) 56px 28px 28px; column-gap: 14px; padding: 0 14px 10px; color: var(--text-secondary); font-size: 11.5px; font-weight: 800; letter-spacing: 0.6px; border-bottom: 1px solid rgba(128,128,128,0.12); text-transform: uppercase; }
  .track-row { display: grid; grid-template-columns: 32px minmax(0, 2.4fr) minmax(0, 1.3fr) minmax(0, 1.2fr) 56px 28px 28px; column-gap: 14px; align-items: center; padding: 8px 14px; border-radius: 10px; cursor: pointer; font-size: 13.5px; transition: var(--transition); margin-bottom: 2px; contain: layout style; }
  .track-row:hover { background: rgba(128,128,128,0.08); }
  .track-row[data-active="true"] { background: color-mix(in srgb, var(--art-accent, var(--accent)) 10%, var(--glass-bg-strong)); box-shadow: inset 3px 0 0 var(--art-accent, var(--accent)), 0 0 0 1px var(--hairline); }
  .track-row .idx { color: var(--text-secondary); font-size: 12px; font-variant-numeric: tabular-nums; font-weight: 700; }
  .art-thumb { width: 36px; height: 36px; border-radius: 7px; overflow: hidden; background: rgba(128,128,128,0.14); flex-shrink: 0; }
  .art-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  /* Album covers are always displayed square (1:1) across the whole app —
     object-fit: cover simply crops non-square source art. Music-video frames
     are the intentional exception: they are <video> elements that keep their
     own aspect ratio (object-fit: contain), so this rule never touches them. */
  .art-thumb img, .track-card .art img, .sp-cover-wrap img,
  .pl-card-cover img, .pl-hero-cover img, .fullscreen-cover-wrap img,
  .tile-hero-art img, .tile-row-art img, .tile-new-art img, .tile-most-art img,
  .tile-album-art img, .tile-artist-avatar img, .tile-pl-mosaic img,
  .home-detail-art img, .gs-thumb img,
  .discover-art img, .discover-row-art img, .discover-pl-cover img,
  .dock-np-cover img, .dock-track-art img, .rail-pl-swatch img {
    aspect-ratio: 1 / 1;
    object-fit: cover;
    object-position: center;
  }
  .t-title { font-weight: 700; font-size: 13.5px; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 10px; }
  .t-title span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .t-sub { color: color-mix(in srgb, var(--text-secondary) 88%, var(--text-primary)); min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 12.5px; font-weight: 500; }
  .t-time { color: var(--text-secondary); font-size: 12px; font-variant-numeric: tabular-nums; font-weight: 600; }
  .row-action { background: transparent; border: none; color: var(--text-secondary); cursor: pointer; opacity: 0; transition: var(--transition); display: flex; align-items: center; justify-content: center; padding: 4px; border-radius: 6px; }
  .track-row:hover .row-action { opacity: 1; }
  .row-action:hover { background: rgba(128,128,128,0.14); color: var(--text-primary); }

  /* The per-row "Add to playlist" select is a utility control, not content —
     keep it visually quiet at rest so rows read as clean title/artist/album
     lines, and reveal it as a proper chip while the row is hovered. */
  .track-row select.field,
  .track-row > :nth-child(6) {
    opacity: 0; pointer-events: none;
    transition: opacity 0.18s ease, border-color 0.18s ease, color 0.18s ease;
  }
  .track-row select.field {
    background: transparent; border-color: rgba(128,128,128,0.18);
    color: var(--text-secondary); border-radius: 8px;
  }
  .track-row:hover select.field,
  .track-row select.field:focus,
  .track-row:hover > :nth-child(6),
  .track-row:focus-within > :nth-child(6) {
    opacity: 1; pointer-events: auto;
  }
  .track-row:hover select.field,
  .track-row select.field:focus {
    border-color: rgba(128,128,128,0.34); color: var(--text-primary);
  }

  /* Grouped library view — albums as rich, reorderable cards.
   Drag-over + dragging states use CSS classes so the per-event drag handler
   doesn't rebuild inline style objects for every row. */
  .library-groups { display: flex; flex-direction: column; gap: 14px; }
  .library-group {
    background: color-mix(in srgb, var(--card-bg) 90%, transparent);
    border: 1px solid rgba(128,128,128,0.12);
    border-radius: 14px;
    overflow: hidden;
  }
  .library-group-head {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 10px 14px;
    cursor: pointer;
    background: transparent;
    border-bottom: 1px solid rgba(128,128,128,0.1);
    transition: background 0.16s ease, border-color 0.16s ease, opacity 0.16s ease;
  }
  .library-group-head:hover {
    background: rgba(128,128,128,0.06);
  }
  .library-group-head[data-over="true"] { background: var(--glass-bg-strong); border-color: var(--accent); }
  .library-group-head[data-dragging="true"] { opacity: 0.5; }
  .library-group[data-collapsed="true"] .library-group-body { display: none; }

  /* Album cover thumbnail (click to play the album) */
  .lg-art {
    position: relative;
    width: 58px;
    height: 58px;
    border-radius: 9px;
    overflow: hidden;
    flex-shrink: 0;
    background: var(--bg);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .lg-art img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.2s ease; }
  .lg-art:hover img { transform: scale(1.06); }
  .lg-art-ph {
    display: flex;
    width: 100%;
    height: 100%;
    align-items: center;
    justify-content: center;
    background: var(--card-bg);
  }
  .lg-playing {
    position: absolute;
    top: 3px;
    right: 3px;
    background: rgba(0, 0, 0, 0.75);
    border-radius: 5px;
    padding: 2px;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2;
  }
  .lg-play-overlay {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.55);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 0.16s ease;
    z-index: 3;
  }
  .lg-art:hover .lg-play-overlay { opacity: 1; }

  /* Album meta */
  .lg-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .lg-title {
    font-weight: 800;
    font-size: 14px;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .lg-sub {
    font-size: 12px;
    color: var(--text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-weight: 600;
  }

  /* Add-all-to-playlist + collapse + drag controls */
  .lg-add-pl {
    font-size: 11px;
    padding: 4px 8px;
    height: 28px;
    border-radius: 8px;
    color: var(--text-primary);
    background: rgba(128, 128, 128, 0.07);
    border: 1px solid rgba(128, 128, 128, 0.12);
    flex-shrink: 0;
  }
  .lg-btn {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.16s ease, color 0.16s ease, transform 0.16s ease;
  }
  .lg-btn:hover { background: rgba(128, 128, 128, 0.12); color: var(--text-primary); }
  .lg-btn:active { transform: scale(0.9); }
  .lg-grip {
    color: var(--text-secondary);
    cursor: grab;
    flex-shrink: 0;
    opacity: 0.65;
    transition: opacity 0.16s ease;
  }
  .lg-grip:hover { opacity: 1; }

  /* Expanded rows panel */
  .library-group-body {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 2px 6px;
  }
  .library-group-row {
    display: grid;
    grid-template-columns: 28px 1fr 90px;
    align-items: center;
    padding: 7px 12px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 13px;
    background: transparent;
    border: 1px solid transparent;
    transition: background 0.12s ease, border-color 0.12s ease, opacity 0.12s ease;
  }
  .library-group-row[data-over="true"] { background: var(--glass-bg-strong); border-color: var(--accent); }
  .library-group-row[data-dragging="true"] { opacity: 0.5; }

  [data-density="compact"] .track-row { padding: 5px 14px; font-size: 12.5px; }
  [data-density="compact"] .art-thumb { width: 28px; height: 28px; }
  [data-density="compact"] .t-sub { font-size: 11.5px; }

  /* Grid cards */
  .track-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 18px; }
  .album-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(176px, 1fr)); gap: 18px; }
  .album-card { cursor: pointer; background: var(--glass-bg); padding: 10px; border-radius: 18px; border: 1px solid rgba(255,255,255,0.06); position: relative; transition: var(--transition); overflow: hidden; contain: layout style; }
  .album-card:hover { transform: translateY(-4px); border-color: var(--glass-edge); background: var(--glass-bg-strong); }
  .album-card:active { transform: scale(0.98); }
  .album-card[data-over="true"] { border-color: var(--accent); background: var(--glass-bg-strong); }
  .album-card[data-dragging="true"] { opacity: 0.5; }
  .album-card-art { position: relative; width: 100%; aspect-ratio: 1/1; background: rgba(128,128,128,0.14); border-radius: 8px; margin-bottom: 11px; overflow: hidden; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 20px rgba(0,0,0,0.28); }
  .album-card-art img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.25s ease; }
  .album-card:hover .album-card-art img { transform: scale(1.04); }
  .album-card-play { position: absolute; right: 10px; bottom: 10px; width: 38px; height: 38px; border-radius: 50%; border: none; background: var(--accent); color: var(--accent-fg); display: flex; align-items: center; justify-content: center; cursor: pointer; opacity: 0; transform: translateY(6px) scale(0.92); transition: var(--transition); box-shadow: 0 8px 20px rgba(0,0,0,0.42); }
  .album-card:hover .album-card-play { opacity: 1; transform: translateY(0) scale(1); }
  .album-card-play:hover { transform: scale(1.08); }
  .album-card-playing { position: absolute; left: 10px; bottom: 10px; background: rgba(0,0,0,0.65); backdrop-filter: blur(8px); padding: 4px 7px; border-radius: 8px; display: flex; align-items: center; }
  .album-card-title { font-weight: 800; font-size: 13.5px; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -0.15px; }
  .album-card-sub { font-size: 12px; color: var(--text-secondary); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 3px; }
  .track-card { cursor: pointer; background: var(--glass-bg); padding: 10px; border-radius: 18px; border: 1px solid transparent; position: relative; transition: var(--transition); overflow: hidden; contain: layout style; }
  .track-card:hover { transform: translateY(-4px); border-color: var(--glass-edge); }
  .track-card:active { transform: scale(0.98); }
  .track-card .art { width: 100%; aspect-ratio: 1/1; background: rgba(128,128,128,0.14); border-radius: 8px; margin-bottom: 10px; overflow: hidden; }
  .track-card .art img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .card-x { position: absolute; top: 20px; right: 20px; background: rgba(0,0,0,0.55); color: #fff; border: none; border-radius: 50%; width: 24px; height: 24px; cursor: pointer; opacity: 0; transition: var(--transition); display: flex; align-items: center; justify-content: center; }
  .track-card:hover .card-x { opacity: 1; }

  /* ============================================================
     UNIFIED BUTTON SYSTEM — every interactive button in the app
     uses one of these base classes so every view feels consistent.
     Modifiers stack: .btn + .btn-primary + .btn-sm + .btn-pill
     ============================================================ */
  .btn, .btn-primary, .btn-ghost, .btn-plain, .icon-btn, .switch-label, .rail-btn { font-family: var(--font); }
  button:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--card-bg), 0 0 0 4px color-mix(in srgb, var(--accent) 70%, transparent);
  }
  /* Base button — glass outline, for secondary actions */
  .btn {
    border: none;
    cursor: pointer;
    border-radius: 10px;
    font-weight: 700;
    font-size: 12px;
    transition: var(--transition);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    user-select: none;
    line-height: 1;
    white-space: nowrap;
    padding: 9px 16px;
    background: transparent;
    color: var(--text-primary);
    border: 1px solid var(--glass-edge);
    box-shadow: inset 0 1px 0 var(--glass-sheen);
  }
  .btn:hover { background: rgba(128,128,128,0.1); border-color: var(--accent); }
  .btn:active { transform: scale(0.97); }
  .btn:disabled { opacity: 0.45; cursor: not-allowed; filter: none; transform: none; }

  /* Primary — accent fill, for the main action on a page / modal */
.btn-primary {
  background: var(--accent, #2563eb);
  color: var(--btn-primary-fg, #111827);
  border: 1px solid color-mix(in srgb, var(--accent, #2563eb) 78%, #000000);
}

.btn-primary:hover {
  background: color-mix(in srgb, var(--accent, #2563eb) 88%, #000000);
  color: var(--btn-primary-fg, #111827);
}

.btn-primary:active {
  background: color-mix(in srgb, var(--accent, #2563eb) 76%, #000000);
  color: var(--btn-primary-fg, #111827);
}
  .btn-primary:disabled { opacity: 0.45; cursor: not-allowed; box-shadow: none; filter: none; }

  /* Ghost — glass fill, subtle secondary action */
  .btn-ghost {
    background: var(--glass-bg);
    color: var(--text-primary);
    border: 1px solid var(--glass-edge);
    box-shadow: inset 0 1px 0 var(--glass-sheen);
  }
  .btn-ghost:hover {
    background: rgba(128,128,128,0.14);
    border-color: var(--accent);
  }
  .btn-ghost:active { transform: scale(0.97); }
  .btn-ghost:disabled { opacity: 0.45; cursor: not-allowed; }

  /* Plain — no fill / no border, for text-like actions in rows & toolbars */
  .btn-plain {
    background: transparent;
    border: none;
    color: var(--text-secondary);
    padding: 6px 10px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 12px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    transition: var(--transition);
  }
  .btn-plain:hover { color: var(--text-primary); background: rgba(128,128,128,0.1); }
  .btn-plain:active { transform: scale(0.97); }
  .btn-plain:disabled { opacity: 0.45; cursor: not-allowed; }

  /* Sizes — stack on .btn / .btn-primary / .btn-ghost / .btn-plain */
  .btn-sm { padding: 7px 14px; font-size: 12px; border-radius: 9px; }
  .btn-xs { padding: 7px 11px; font-size: 12px; border-radius: 9px; font-weight: 700; }
  .btn-lg { padding: 12px 24px; font-size: 13px; border-radius: 11px; }
  .btn-pill { border-radius: 999px; }
  .btn-accent-glow {
    box-shadow: 0 4px 16px color-mix(in srgb, var(--accent) 30%, transparent);
  }
  .btn-accent-glow:hover {
    box-shadow: 0 6px 22px color-mix(in srgb, var(--accent) 45%, transparent);
  }

  /* Option chip size modifier */
  .pl-opt-chip-sm { padding: 5px 12px; font-size: 12px; border-radius: 8px; }

  /* Icon button — square icon-only controls (transport, toggle, etc.) */
  .icon-btn {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    color: var(--text-primary);
    cursor: pointer;
    transition: var(--transition);
    padding: 0;
    flex-shrink: 0;
  }
  .icon-btn:hover { background: rgba(128,128,128,0.14); transform: scale(1.06); color: var(--text-primary); }
  .icon-btn:active { transform: scale(0.92); }
  .icon-btn:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
  .icon-btn.sm { width: 34px; height: 34px; color: var(--text-secondary); position: relative; }
  .icon-btn.sm:hover { color: var(--text-primary); background: rgba(128,128,128,0.12); }
  .icon-btn.sm[data-active="true"] { color: var(--accent); background: rgba(128,128,128,0.14); }
  .icon-btn.sm[data-active="true"]::after { content:''; position: absolute; bottom: 3px; left: 50%; transform: translateX(-50%); width: 4px; height: 4px; border-radius: 50%; background: var(--accent); }
  .icon-btn.xs { width: 28px; height: 28px; color: var(--text-secondary); }
  .icon-btn.xs:hover { color: var(--text-primary); background: rgba(128,128,128,0.12); }

  /* Icon button with accent fill (primary icon actions) */
  .icon-btn.accent {
    background: var(--accent);
    color: var(--bg);
    box-shadow: 0 4px 14px color-mix(in srgb, var(--accent) 35%, transparent);
  }
  .icon-btn.accent:hover { filter: brightness(1.12); transform: scale(1.06); }

  /* Immunity guards against generic button animations that would distort delicate controls.
     row-action / queue-btn now use .icon-btn (which has its own controlled transforms), so they
     are intentionally NOT in this guard any more. */
  .title-bar-btn, .title-bar-close, .seg button, .switch-label, .pl-opt-row {
    transform: none !important;
    filter: none !important;
    box-shadow: none !important;
  }

  /* Liquid Glass floating context menu & unified menu options */
  .context-menu {
    position: fixed;
    z-index: 1060;
    min-width: 212px;
    padding: 8px;
    border-radius: 18px;
    background: color-mix(in srgb, var(--card-bg) 62%, transparent);
    border: 1px solid color-mix(in srgb, var(--text-primary) 22%, transparent);
    box-shadow: var(--glass-rim), 0 20px 50px rgba(0,0,0,0.48);
    backdrop-filter: blur(var(--glass-blur)) saturate(180%);
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
    animation: fadeInSlide 0.15s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .menu-divider {
    height: 1px;
    background: color-mix(in srgb, var(--text-primary) 14%, transparent);
    margin: 6px 4px;
  }
  .menu-opt {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 9px 12px;
    border-radius: 10px;
    border: none;
    background: transparent;
    color: var(--text-primary);
    font-size: 13px;
    font-weight: 600;
    font-family: var(--font);
    cursor: pointer;
    text-align: left;
    transition: var(--transition);
  }
  .menu-opt:hover {
    background: color-mix(in srgb, var(--text-primary) 12%, transparent);
    color: var(--text-primary);
  }
  .menu-opt:active { transform: scale(0.98); }
  .menu-opt.danger { color: #f87171; }
  .menu-opt.danger:hover { background: rgba(239,68,68,0.14); color: #f87171; }
  .opt-icon { display: inline-flex; align-items: center; width: 18px; }

  /* Form elements */
  .field {
    background: var(--glass-bg-strong);
    border: 1px solid var(--glass-edge);
    color: var(--text-primary);
    padding: 10px 13px;
    border-radius: 10px;
    width: 100%;
    outline: none;
    font-size: 13px;
    font-family: var(--font);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
    transition: border-color 0.18s ease, box-shadow 0.22s ease, background 0.18s ease;
  }
  .field:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--text-primary) 22%, transparent);
  }
  .field:focus {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px rgba(128, 128, 128, 0.14);
    outline: none;
  }
  .field:disabled { opacity: 0.5; cursor: not-allowed; }
  .lbl-caps { font-size: 12px; color: var(--text-secondary); font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; display: block; margin-bottom: 6px; }

  /* Toggles */
.switch-track {
  width: 38px;
  height: 22px;
  border-radius: 999px;
  position: relative;
  flex-shrink: 0;
  background: rgba(128, 128, 128, 0.28);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition: background 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;
}
.switch-track[data-active='true'] {
  background: var(--accent);
  border-color: transparent;
}

.switch-knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 999px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
  transition: transform 0.28s var(--spring), width 0.16s ease, background 0.2s ease;
}

/* Turn the knob dark when active so it contrasts against a white accent */
.switch-track[data-active='true'] .switch-knob {
  transform: translateX(16px);
  background: var(--bg-main, #000);
}
.switch-label:active .switch-knob {
  width: 20px;
}
.switch-label:active .switch-track[data-active='true'] .switch-knob {
  transform: translateX(12px);
  width: 20px;
}

.switch-label { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; background: transparent; border: none; padding: 6px 0; color: var(--text-secondary); font-size: 12px; font-weight: 700; font-family: var(--font); transition: var(--transition); }
.switch-label:hover { color: var(--text-primary); }

  /* ============================================================
     CUSTOM SLIDERS — every <input type="range"> gets the same
     polished look: slim rounded track with an accent fill up to
     the thumb (driven by the --fill custom property that the
     <NiceSlider> component sets) and a smooth scaling thumb.
     ============================================================ */
  input[type='range'] {
    appearance: none;
    -webkit-appearance: none;
    height: 5px;
    border-radius: 999px;
    background: linear-gradient(
      to right,
      var(--accent) var(--fill, 0%),
      rgba(128, 128, 128, 0.25) var(--fill, 0%)
    );
    outline: none;
    cursor: pointer;
  }
  input[type='range']::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: var(--text-primary);
    border: none;
    box-shadow: 0 1px 6px rgba(0, 0, 0, 0.5);
    transition: transform 0.15s ease, background 0.15s ease;
  }
  input[type='range']:hover::-webkit-slider-thumb {
    transform: scale(1.2);
    background: var(--accent);
  }
  input[type='range']:active::-webkit-slider-thumb {
    transform: scale(1.3);
  }
  input[type='range']:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  /* Custom stretch-ball horizontal slider with live value inside thumb */
  .nice-slider-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
    height: 24px;
    min-width: 72px;
    cursor: pointer;
    user-select: none;
    vertical-align: middle;
    outline: none;
  }
  .nice-slider-wrap:focus-visible .nice-slider-track {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .nice-slider-wrap.compact {
    height: 18px;
    min-width: 56px;
  }
  .nice-slider-input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    margin: 0;
    pointer-events: none;
    z-index: 1;
  }
  .nice-slider-track {
    position: relative;
    width: 100%;
    height: 5px;
    border-radius: 999px;
    background: rgba(128, 128, 128, 0.25);
    overflow: hidden;
    transition: height 0.2s cubic-bezier(0.22, 1, 0.36, 1), background 0.15s ease;
  }
  .nice-slider-wrap:hover .nice-slider-track,
  .nice-slider-wrap.dragging .nice-slider-track {
    height: 7px;
  }
  .nice-slider-wrap.compact .nice-slider-track {
    height: 4px;
  }
  .nice-slider-wrap.compact:hover .nice-slider-track,
  .nice-slider-wrap.compact.dragging .nice-slider-track {
    height: 5px;
  }
  .nice-slider-fill {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    height: 100%;
    border-radius: 999px;
    background: var(--accent);
    transition:
      left 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      right 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      width 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      top 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      bottom 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      height 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      background-color 0.15s ease,
      filter 0.15s ease;
  }
  .nice-slider-wrap.dragging .nice-slider-fill {
    transition: filter 0.12s ease;
  }
  .nice-slider-ball {
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
    min-width: 14px;
    height: 14px;
    padding: 0;
    border-radius: 999px;
    background: var(--text-primary);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.48);
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    z-index: 2;
    transition:
      left 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      bottom 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      min-width 0.22s cubic-bezier(0.22, 1, 0.36, 1),
      height 0.22s cubic-bezier(0.22, 1, 0.36, 1),
      padding 0.22s cubic-bezier(0.22, 1, 0.36, 1),
      background 0.16s ease,
      box-shadow 0.18s ease,
      transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .nice-slider-wrap.dragging .nice-slider-ball {
    transition:
      min-width 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      height 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      padding 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      background 0.15s ease,
      box-shadow 0.16s ease,
      transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .nice-slider-wrap.compact .nice-slider-ball {
    min-width: 11px;
    height: 11px;
  }
  .nice-slider-val {
    opacity: 0;
    max-width: 0;
    overflow: hidden;
    font-size: 10.5px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    line-height: 1;
    color: var(--bg);
    transition:
      opacity 0.15s ease,
      max-width 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .nice-slider-wrap:hover .nice-slider-ball,
  .nice-slider-wrap.dragging .nice-slider-ball {
    min-width: 26px;
    height: 21px;
    padding: 0 7px;
    background: var(--accent);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
    transform: translate(-50%, -50%) scale(1.04);
  }
  .nice-slider-wrap.dragging .nice-slider-ball {
    transform: translate(-50%, -50%) scaleX(1.1) scaleY(0.95);
  }
  .nice-slider-wrap.compact:hover .nice-slider-ball,
  .nice-slider-wrap.compact.dragging .nice-slider-ball {
    min-width: 22px;
    height: 17px;
    padding: 0 5px;
  }
  .nice-slider-wrap.compact .nice-slider-val {
    font-size: 9.5px;
  }
  .nice-slider-wrap:hover .nice-slider-val,
  .nice-slider-wrap.dragging .nice-slider-val {
    opacity: 1;
    max-width: 56px;
  }
  /* Vertical variants (EQ bands/preamp) fill bottom → top */
  .nice-slider-wrap.vertical {
    width: 24px;
    min-width: 24px;
    height: 100%;
    justify-content: center;
  }
  .nice-slider-wrap.vertical .nice-slider-track {
    width: 5px;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    transition: width 0.2s cubic-bezier(0.22, 1, 0.36, 1), background 0.15s ease;
  }
  .nice-slider-wrap.vertical:hover .nice-slider-track,
  .nice-slider-wrap.vertical.dragging .nice-slider-track {
    width: 7px;
  }
  .nice-slider-wrap.vertical .nice-slider-fill {
    top: auto;
    bottom: 0;
    left: 0;
    right: 0;
    width: 100%;
    height: 0%;
  }
  .nice-slider-wrap.vertical .nice-slider-ball {
    top: auto;
    left: 50%;
    transform: translate(-50%, 50%);
  }
  .nice-slider-wrap.vertical:hover .nice-slider-ball,
  .nice-slider-wrap.vertical.dragging .nice-slider-ball {
    transform: translate(-50%, 50%) scale(1.04);
  }
  .nice-slider-wrap.vertical.dragging .nice-slider-ball {
    transform: translate(-50%, 50%) scaleX(1.08) scaleY(0.95);
  }

  /* Blocky snapping slider variant (for precise settings: sync offset, speed) */
  .nice-slider-wrap.blocky {
    height: 30px;
    padding: 0 2px;
  }
  .nice-slider-wrap.blocky .nice-slider-track {
    height: 24px;
    border-radius: 7px;
    background: var(--glass-bg);
    border: 1px solid var(--hairline);
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.22);
    overflow: hidden;
  }
  .nice-slider-wrap.blocky:hover .nice-slider-track,
  .nice-slider-wrap.blocky.dragging .nice-slider-track {
    height: 24px;
    border-color: color-mix(in srgb, var(--text-primary) 16%, transparent);
  }
  .nice-slider-wrap.blocky .nice-slider-fill {
    border-radius: 5px;
    background: color-mix(in srgb, var(--accent) 26%, transparent);
    box-shadow: none;
  }
  .nice-slider-ticks {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 1;
  }
  .nice-slider-tick {
    position: absolute;
    top: 50%;
    width: 1px;
    height: 6px;
    border-radius: 1px;
    transform: translate(-50%, -50%);
    background: color-mix(in srgb, var(--text-primary) 16%, transparent);
  }
  .nice-slider-tick.major {
    height: 12px;
    width: 2px;
    background: color-mix(in srgb, var(--text-primary) 34%, transparent);
  }
  .nice-slider-wrap.blocky .nice-slider-ball {
    min-width: 44px;
    width: auto;
    height: 20px;
    padding: 0 7px;
    border-radius: 5px;
    background: var(--accent);
    color: var(--bg);
    border: 1px solid rgba(255, 255, 255, 0.2);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2;
    transition:
      transform 0.16s cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 0.16s ease;
  }
  .nice-slider-wrap.blocky:hover .nice-slider-ball,
  .nice-slider-wrap.blocky.dragging .nice-slider-ball {
    transform: translate(-50%, -50%) scale(1.04);
    height: 22px;
  }
  .nice-slider-wrap.blocky.dragging .nice-slider-ball {
    transform: translate(-50%, -50%) scaleX(1.06) scaleY(0.96);
  }
  .nice-slider-wrap.blocky .nice-slider-val {
    opacity: 1;
    transform: none;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: -0.1px;
    color: var(--bg);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .nice-slider-wrap.resetting .nice-slider-fill {
    transition:
      width 0.28s cubic-bezier(0.22, 1, 0.36, 1),
      left 0.28s cubic-bezier(0.22, 1, 0.36, 1),
      height 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .nice-slider-wrap.resetting .nice-slider-ball {
    transition:
      left 0.28s cubic-bezier(0.22, 1, 0.36, 1),
      bottom 0.28s cubic-bezier(0.22, 1, 0.36, 1),
      transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 0.16s ease;
  }

  /* EQ band grid (settings + modal) */
  .eq-bands-grid {
    display: grid;
    grid-template-columns: repeat(10, 1fr);
    gap: 8px;
    background: var(--glass-bg);
    padding: 14px 12px;
    border-radius: 10px;
    border: 1px solid var(--hairline);
    min-width: 0;
  }
  .eq-band-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .eq-band-val {
    font-size: 10px;
    color: var(--text-secondary);
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }
  .eq-band-label {
    font-size: 10px;
    font-weight: 700;
    color: var(--text-primary);
    line-height: 1;
    white-space: nowrap;
  }
  /* EQ animation bars */
  .eq { display: flex; align-items: flex-end; gap: 2px; height: 14px; width: 14px; flex-shrink: 0; }
  .eq span { width: 3px; background: var(--accent); border-radius: 1px; animation: eqPulse 0.9s ease-in-out infinite; }
  .eq span:nth-child(1) { animation-delay: 0s; }
  .eq span:nth-child(2) { animation-delay: 0.2s; }
  .eq span:nth-child(3) { animation-delay: 0.4s; }

  /* Settings — clean tabbed categories with grouped cards & hairline row dividers */
  .settings-section {
    background: var(--glass-bg);
    border: 1px solid var(--glass-edge);
    border-radius: 14px;
    padding: 16px 18px;
    margin-top: 12px;
    margin-bottom: 16px;
    box-shadow: inset 0 1px 0 var(--glass-sheen);
  }
  .settings-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 13px 0; }
  .settings-row:first-child { padding-top: 0; }
  .settings-row:last-child { padding-bottom: 0; }
  .settings-row + .settings-row { border-top: 1px solid var(--hairline); }
  .settings-row-text { min-width: 0; }
  .settings-row-title { font-size: 13.5px; font-weight: 700; margin-bottom: 2px; color: var(--text-primary); }
  .settings-row-desc { font-size: 12.5px; line-height: 1.45; color: var(--text-secondary); }
  .settings-override-badge {
    display: inline-flex; align-items: center; gap: 5px;
    font-size: 11px; font-weight: 700; line-height: 1;
    padding: 4px 9px; border-radius: 999px;
    background: color-mix(in srgb, var(--accent) 13%, transparent);
    color: var(--accent);
    border: 1px solid color-mix(in srgb, var(--accent) 24%, transparent);
    white-space: nowrap;
  }
  .settings-disabled-block { opacity: 0.45; pointer-events: none; user-select: none; }

  /* Settings sidebar categories */
  .settings-layout { display: grid; grid-template-columns: 196px minmax(0, 1fr); gap: 20px; align-items: start; width: 100%; max-width: 1120px; }
  .settings-top-bar { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin-bottom: 18px; }
  .settings-page-title { font-size: 22px; font-weight: 900; letter-spacing: -0.4px; margin: 0; }
  .settings-search-pill { max-width: 280px; padding: 7px 14px; }
  .settings-nav { position: sticky; top: 8px; display: flex; flex-direction: column; gap: 2px; padding: 4px; background: var(--glass-bg); border: 1px solid var(--glass-edge); border-radius: 10px; box-shadow: inset 0 1px 0 var(--glass-sheen); isolation: isolate; }
  .settings-nav-indicator {
    position: absolute; top: 0; left: 0; z-index: 0;
    border-radius: 6px;
    background: var(--glass-bg-strong);
    pointer-events: none;
    opacity: 0;
    transition:
      transform 0.32s cubic-bezier(0.22, 1.32, 0.36, 1),
      width 0.28s cubic-bezier(0.22, 1, 0.36, 1),
      height 0.32s cubic-bezier(0.22, 1.32, 0.36, 1),
      opacity 0.16s ease;
    will-change: transform, height;
  }
  .settings-nav-btn { position: relative; z-index: 1; display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 12px; border-radius: 6px; border: none; background: transparent; color: var(--text-secondary); font-size: 13px; font-weight: 700; font-family: var(--font); cursor: pointer; text-align: left; transition: background 0.16s ease, color 0.16s ease, transform 0.16s cubic-bezier(0.22, 1.4, 0.36, 1); }
  .settings-nav-btn:hover:not([data-active="true"]) { color: var(--text-primary); background: rgba(128,128,128,0.09); }
  .settings-nav-btn:active { transform: scale(0.97); }
  .settings-nav-btn[data-active="true"] { color: var(--text-primary); background: transparent; }
  .settings-nav:not(:has(> .settings-nav-indicator)) .settings-nav-btn[data-active="true"] { background: var(--glass-bg-strong); }
  .settings-nav-btn[data-active="true"] svg { color: var(--accent); transform: scale(1.1); }
  .settings-nav-btn svg { flex-shrink: 0; transition: color 0.18s ease, transform 0.24s cubic-bezier(0.22, 1.4, 0.36, 1); }
  .settings-content { min-width: 0; padding-top: 4px; }
  .settings-cat { margin-bottom: 24px; padding-top: 20px; border-top: 1px solid var(--hairline); }
  .settings-cat:first-of-type { padding-top: 0; border-top: none; }
  @keyframes settingsTabInDown {
    0% { opacity: 0; transform: translateY(14px) scale(0.992); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes settingsTabInUp {
    0% { opacity: 0; transform: translateY(-14px) scale(0.992); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes settingsCardPop {
    0% { opacity: 0; transform: translateY(8px); }
    100% { opacity: 1; transform: translateY(0); }
  }
  .settings-content[data-searching="false"] .settings-cat:not(.active-cat) { display: none; }
  .settings-content[data-searching="false"] .settings-cat.active-cat {
    display: block;
    padding-top: 0;
    border-top: none;
    animation: settingsTabInDown 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
    will-change: transform, opacity;
  }
  .settings-content[data-searching="false"][data-cat-dir="up"] .settings-cat.active-cat {
    animation-name: settingsTabInUp;
  }
  .settings-content[data-searching="false"] .settings-cat.active-cat .settings-section {
    animation: settingsCardPop 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .settings-content[data-searching="false"] .settings-cat.active-cat .settings-section:nth-of-type(2) { animation-delay: 28ms; }
  .settings-content[data-searching="false"] .settings-cat.active-cat .settings-section:nth-of-type(3) { animation-delay: 56ms; }
  .settings-content[data-searching="false"] .settings-cat.active-cat .settings-section:nth-of-type(4) { animation-delay: 84ms; }
  .sidebar-order-list { display: flex; flex-direction: column; gap: 6px; }
  .sidebar-order-item { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; border-radius: 10px; background: var(--glass-bg); border: 1px solid var(--glass-edge); transition: var(--transition); }
  .sidebar-order-item:hover { border-color: rgba(255,255,255,0.16); }
  .sidebar-order-item[data-hidden="true"] { opacity: 0.5; }
  .sidebar-order-label { font-size: 13px; font-weight: 600; color: var(--text-primary); }
  .sidebar-order-actions { display: flex; align-items: center; gap: 6px; }
  .settings-search {
    position: sticky;
    top: 12px;
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 8px;
    background: var(--bg);
    padding: 10px;
    border-radius: 12px;
    border: 1px solid var(--glass-edge);
    margin-bottom: 18px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  }
  .settings-search > svg { color: var(--text-secondary); flex-shrink: 0; }
  .settings-search input {
    flex: 1;
    background: transparent;
    border: none;
    outline: none;
    color: var(--text-primary);
    font-family: var(--font);
    font-size: 13px;
  }
  .settings-search input::placeholder { color: var(--text-secondary); opacity: 0.6; }
  .settings-cat[data-search-hide="true"] { display: none; }
  .settings-row[data-search-hide="true"] { display: none !important; }

  @media (max-width: 900px) {
    .settings-layout { grid-template-columns: 1fr; }
    .settings-nav { position: static; flex-direction: row; overflow-x: auto; gap: 4px; }
    .settings-nav-btn { width: auto; white-space: nowrap; }
  }

  /* Theme & anim cards */
  .theme-grid, .anim-grid, .font-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; }
  .theme-card { padding: 16px; border-radius: 14px; cursor: pointer; text-align: left; border: 1px solid rgba(128,128,128,0.16); font-family: var(--font); transition: var(--transition); position: relative; }
  .theme-card:hover { transform: translateY(-2px); }
  .theme-card-wrap { position: relative; }
  .theme-card-wrap .theme-card { width: 100%; height: 100%; }
  .theme-card-actions {
    position: absolute; top: 8px; right: 8px;
    display: flex; gap: 4px; opacity: 0; transition: opacity 0.16s ease; z-index: 2;
  }
  .theme-card-wrap:hover .theme-card-actions,
  .theme-card-wrap:focus-within .theme-card-actions { opacity: 1; }
  .theme-card-act {
    width: 24px; height: 24px; border-radius: 7px;
    border: 1px solid rgba(255,255,255,0.14);
    background: rgba(0,0,0,0.45); color: #fff;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; padding: 0; transition: background 0.15s ease, transform 0.15s ease;
  }
  .theme-card-act:hover { background: rgba(255,255,255,0.22); transform: scale(1.06); }
  .theme-card-act.danger:hover { background: rgba(239,68,68,0.8); border-color: #ef4444; }
  .theme-card-badge {
    display: inline-block; font-size: 9.5px; font-weight: 700; letter-spacing: 0.4px;
    text-transform: uppercase; padding: 2px 6px; border-radius: 999px;
    background: rgba(255,255,255,0.1); color: inherit; opacity: 0.78; margin-top: 6px;
  }
  .theme-card-add {
    padding: 16px; border-radius: 14px; cursor: pointer; text-align: center;
    border: 1.5px dashed rgba(128,128,128,0.3); background: transparent;
    color: var(--text-secondary); font-family: var(--font);
    display: flex; flex-direction: row; align-items: center; justify-content: center; gap: 7px;
    min-height: 0; height: 100%; transition: var(--transition);
  }
  .theme-card-add:hover { border-color: var(--accent); color: var(--text-primary); background: var(--glass-bg); transform: translateY(-2px); }
  .theme-dots { display: flex; gap: 6px; margin-top: 10px; }
  .theme-dot { width: 15px; height: 15px; border-radius: 50%; }

  /* Theme Studio full-window screen */
  @keyframes studioIn {
    from { opacity: 0; transform: translateY(14px) scale(0.99); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }
  .theme-studio-screen {
    position: fixed; top: var(--titlebar-h, 0px); left: 0; right: 0; bottom: 0;
    z-index: 950; background: var(--bg);
    display: flex; flex-direction: column; overflow: hidden;
    animation: studioIn 0.3s var(--spring-soft);
  }
  .theme-studio-header {
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    padding: 14px 24px; border-bottom: 1px solid var(--hairline);
    background: var(--surface-frame); flex-shrink: 0; flex-wrap: wrap;
  }
  .studio-stepper {
    display: flex; align-items: center; gap: 6px;
    padding: 4px; border-radius: 12px;
    background: var(--glass-bg); border: 1px solid var(--hairline);
  }
  .studio-step-pill {
    display: inline-flex; align-items: center; gap: 7px;
    padding: 6px 12px; border-radius: 8px; border: none;
    background: transparent; color: var(--text-secondary);
    font-family: var(--font); font-size: 12px; font-weight: 700;
    cursor: pointer; transition: var(--transition);
  }
  .studio-step-pill:hover { color: var(--text-primary); background: rgba(128,128,128,0.1); }
  .studio-step-pill[data-active="true"] {
    background: var(--glass-bg-strong); color: var(--text-primary);
    box-shadow: inset 0 1px 0 var(--glass-sheen);
  }
  .studio-step-num {
    width: 18px; height: 18px; border-radius: 50%;
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 10.5px; font-weight: 800;
    background: rgba(128,128,128,0.2); color: var(--text-secondary);
    transition: var(--transition);
  }
  .studio-step-pill[data-active="true"] .studio-step-num {
    background: var(--accent); color: var(--bg);
  }
  .theme-studio-body {
    flex: 1; min-height: 0;
    display: grid; grid-template-columns: minmax(380px, 1.15fr) minmax(360px, 1fr);
    overflow: hidden;
  }
  .theme-studio-left {
    padding: 24px 28px; border-right: 1px solid var(--hairline);
    display: flex; flex-direction: column; justify-content: center; gap: 14px;
    background: color-mix(in srgb, var(--bg) 62%, transparent);
    overflow-y: auto;
  }
  .theme-studio-right {
    display: flex; flex-direction: column; min-height: 0;
    background: var(--surface-canvas);
  }
  .theme-studio-step-scroll {
    flex: 1; min-height: 0; overflow-y: auto;
    padding: 24px 28px;
  }
  .theme-studio-footer {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 14px 28px; border-top: 1px solid var(--hairline);
    background: var(--surface-frame); flex-shrink: 0;
  }
  .theme-live-shell {
    position: relative; width: 100%; min-height: 410px;
    display: flex; flex-direction: column; overflow: hidden;
    user-select: none; box-shadow: 0 20px 50px rgba(0,0,0,0.42);
    transition: background 0.25s ease, border-radius 0.25s var(--spring-soft), border-color 0.2s ease;
  }
  .theme-live-shell * {
    transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease, border-radius 0.22s var(--spring-soft);
  }
  .studio-eq {
    display: inline-flex; align-items: flex-end; gap: 2px; height: 11px; flex-shrink: 0;
  }
  .studio-eq span {
    width: 2.5px; border-radius: 1px;
    animation: eqPulse 0.85s ease-in-out infinite;
  }
  .studio-eq span:nth-child(1) { height: 55%; }
  .studio-eq span:nth-child(2) { height: 100%; animation-delay: 0.2s; }
  .studio-eq span:nth-child(3) { height: 70%; animation-delay: 0.4s; }
  .studio-preview-btn {
    transition: transform 0.16s var(--spring), background-color 0.2s ease, opacity 0.16s ease !important;
  }
  .studio-preview-btn:hover { transform: translateY(-1px); }
  .studio-preview-btn:active { transform: scale(0.94); }
  .studio-preview-card {
    transition: transform 0.22s var(--spring), border-color 0.2s ease, background-color 0.2s ease !important;
  }
  .studio-preview-card:hover { transform: translateY(-2px); }
  .studio-preview-card:active { transform: scale(0.97); }
  .studio-preview-row {
    transition: transform 0.16s ease, background-color 0.16s ease !important;
  }
  .studio-preview-row:hover { transform: translateX(2px); }
  .studio-preview-row:active { transform: scale(0.99); }
  .studio-preview-heart { transition: transform 0.2s var(--spring), color 0.18s ease !important; }
  .studio-preview-heart:hover { transform: scale(1.18); }
  .studio-preview-heart.liked svg { animation: heartPop 0.44s var(--spring) forwards; }
  .studio-preview-orb {
    position: absolute; border-radius: 50%; pointer-events: none; z-index: 0;
    filter: blur(42px); opacity: 0.34;
    animation: fluidMorph1 18s ease-in-out infinite;
  }
  .studio-lyric-line {
    transition: transform 0.38s var(--spring-soft), opacity 0.35s ease, filter 0.35s ease, color 0.25s ease !important;
  }
  .theme-dropzone {
    display: flex; align-items: center; gap: 14px;
    padding: 16px 18px; border-radius: 14px;
    border: 1.5px dashed var(--hairline);
    background: var(--glass-bg); cursor: pointer;
    transition: border-color 0.16s ease, background 0.16s ease, transform 0.16s ease;
  }
  .theme-dropzone:hover { border-color: var(--accent); background: var(--glass-bg-strong); transform: translateY(-1px); }
  @media (max-width: 860px) {
    .theme-studio-body { grid-template-columns: 1fr; overflow-y: auto; }
    .theme-studio-left { border-right: none; border-bottom: 1px solid var(--hairline); overflow-y: visible; justify-content: flex-start; }
    .theme-studio-right { overflow-y: visible; }
    .theme-studio-step-scroll { overflow-y: visible; }
  }
  .theme-color-grid {
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px;
  }
  @media (max-width: 560px) {
    .theme-color-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .theme-color-cell {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 10px; border-radius: 11px;
    background: var(--glass-bg); border: 1px solid var(--hairline);
    cursor: pointer; transition: border-color 0.15s ease;
  }
  .theme-color-cell:hover { border-color: var(--accent); }
  .theme-color-cell input[type="color"] {
    width: 24px; height: 24px; border: none; padding: 0;
    background: transparent; cursor: pointer; flex-shrink: 0;
  }
  .opt-card { padding: 13px 14px; border-radius: 12px; cursor: pointer; text-align: left; border: 1px solid rgba(128,128,128,0.16); background: transparent; color: var(--text-secondary); font-family: var(--font); transition: border-color 0.18s ease, background 0.18s ease, color 0.18s ease, box-shadow 0.2s ease, transform 0.15s ease; font-size: 13px; }
  .opt-card:hover { border-color: color-mix(in srgb, var(--accent) 60%, transparent); color: var(--text-primary); }
  .opt-card:active { transform: scale(0.97); }
  .opt-card[data-active="true"] { background: var(--glass-bg-strong); border-color: var(--accent); color: var(--text-primary); }

  /* Bottom player bar — anchored 3-column desktop transport strip */
  .spotify-player {
    position: fixed; bottom: 0; left: 0; right: 0; height: 82px;
    background: var(--surface-frame);
    border-top: 1px solid var(--hairline);
    box-shadow: inset 0 1px 0 var(--glass-sheen);
    display: grid; grid-template-columns: minmax(0, 1fr) minmax(320px, 540px) minmax(0, 1fr);
    align-items: center; gap: 16px; padding: 0 20px; z-index: 100; user-select: none;
    transition: background 0.3s ease; transform: translateZ(0); backface-visibility: hidden;
  }
  .app-shell:has(.fluid-bg-container, .theme-bg-image) .spotify-player {
    background: var(--glass-chrome);
    backdrop-filter: blur(var(--glass-blur)) saturate(160%);
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(160%);
  }
  .sp-left { display: flex; align-items: center; gap: 12px; min-width: 0; justify-self: start; width: 100%; }
  .sp-cover-wrap { position: relative; width: 52px; height: 52px; border-radius: 7px; overflow: hidden;
    background: var(--card-bg); flex-shrink: 0; box-shadow: 0 4px 12px rgba(0,0,0,0.28);
    cursor: pointer; border: 1px solid var(--hairline); }
  .sp-cover-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.3s ease; }
  .sp-cover-wrap:hover img { transform: scale(1.08); }
  .sp-cover-hover-icon { position: absolute; inset: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.2s ease; color: #fff; }
  .sp-cover-wrap:hover .sp-cover-hover-icon { opacity: 1; }
  .sp-info { display: flex; flex-direction: column; min-width: 0; gap: 2px; }
  .sp-title { font-size: 14px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text-primary); letter-spacing: -0.2px; }
  .sp-video-badge { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; width: 20px; height: 20px; border-radius: 6px; background: rgba(128,128,128,0.18); color: var(--text-secondary); }
  .sp-artist { font-size: 12.5px; font-weight: 600; color: color-mix(in srgb, var(--text-secondary) 88%, var(--text-primary)); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sp-actions-left { display: flex; align-items: center; gap: 6px; margin-left: 4px; }
  .sp-heart-btn { position: relative; background: transparent; border: none; cursor: pointer; color: var(--text-secondary); display: flex; align-items: center; justify-content: center; padding: 6px; border-radius: 50%; transition: all 0.2s var(--spring); }
  .sp-heart-btn:hover { color: var(--accent); transform: scale(1.15); }
  .sp-heart-btn:active { transform: scale(0.86); }
  .sp-heart-btn.liked { color: var(--accent); }
  .sp-heart-btn.liked svg { animation: heartPop 0.48s var(--spring) forwards; }
  .sp-heart-btn.liked::after { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 2px solid var(--accent); opacity: 0; pointer-events: none; animation: heartRing 0.52s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
  @keyframes heartPop {
    0% { transform: scale(0.8); }
    40% { transform: scale(1.42) rotate(-8deg); }
    72% { transform: scale(0.92) rotate(4deg); }
    100% { transform: scale(1) rotate(0deg); }
  }
  @keyframes heartRing {
    0% { transform: scale(0.6); opacity: 0.75; }
    100% { transform: scale(1.85); opacity: 0; }
  }
  .sp-center { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; width: 100%; max-width: 540px; justify-self: center; padding: 0 8px; }
  .sp-controls { display: flex; align-items: center; gap: 14px; }
  .sp-btn-icon { background: transparent; border: none; color: var(--text-secondary); cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 7px; border-radius: 50%; position: relative; transition: var(--transition); }
  .sp-btn-icon:hover { color: var(--text-primary); transform: scale(1.08); }
  .sp-btn-icon[data-active="true"] { color: var(--accent); }
  .sp-btn-icon[data-active="true"]::after { content:''; position: absolute; bottom: 2px; left: 50%; transform: translateX(-50%); width: 4px; height: 4px; border-radius: 50%; background: var(--accent); }
  .sp-play-btn { width: 40px; height: 40px; border-radius: 50%; background: var(--accent); color: var(--bg); border: none; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: transform 0.2s cubic-bezier(0.34,1.56,0.64,1); padding: 0; }
  .sp-play-btn:hover { transform: scale(1.08); }
  .sp-play-btn:active { transform: scale(0.95); }
  .sp-play-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .sp-timeline { display: flex; align-items: center; gap: 10px; width: 100%; }
  .sp-time { font-size: 11.5px; font-weight: 700; color: var(--text-secondary); font-variant-numeric: tabular-nums; min-width: 38px; text-align: center; }
  .sp-scrub-track { position: relative; flex: 1; height: 14px; display: flex; align-items: center; cursor: pointer; }
  .sp-scrub-bg { width: 100%; height: 4px; border-radius: 4px; background: rgba(128,128,128,0.24); position: relative; overflow: visible; }
  .sp-scrub-fill { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; background: var(--art-accent, var(--accent)); border-radius: 4px; transform: scaleX(0); transform-origin: left center; will-change: transform; transition: transform 0.08s linear, background-color 0.45s ease; }
  .sp-scrub-thumb-rail { position: absolute; inset: 0; pointer-events: none; transform: translateX(0); will-change: transform; transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1); }
  .sp-scrub-thumb { position: absolute; left: 0; top: 50%; transform: translate(-50%,-50%) scale(0); width: 12px; height: 12px; border-radius: 50%; background: var(--text-primary); transition: transform 0.15s cubic-bezier(0.34,1.56,0.64,1); }
  .sp-scrub-track:hover .sp-scrub-thumb { transform: translate(-50%,-50%) scale(1); }
  .sp-scrub-tooltip { position: absolute; bottom: 22px; transform: translateX(-50%); background: var(--glass-bg-strong); border: 1px solid var(--glass-edge); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); color: var(--text-primary); padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 800; font-variant-numeric: tabular-nums; pointer-events: none; white-space: nowrap; }
  .sp-right { display: flex; align-items: center; justify-content: flex-end; gap: 8px; justify-self: end; }
  .sp-btn-lyrics { display: flex; align-items: center; gap: 6px; padding: 6px 13px; border-radius: 999px; background: var(--glass-bg-strong); border: 1px solid var(--glass-edge); color: var(--text-secondary); font-size: 12px; font-weight: 800; cursor: pointer; font-family: var(--font); transition: var(--transition); }
  .sp-btn-lyrics:hover { color: var(--text-primary); border-color: var(--accent); transform: translateY(-1px); }
  .sp-btn-lyrics[data-active="true"] { background: var(--accent); color: var(--bg); border-color: var(--accent); }
  .watched-folder-list { display: flex; flex-direction: column; gap: 6px; margin: 4px 0 10px; }
  .watched-folder-item { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 12px; border-radius: 10px; background: rgba(128,128,128,0.08); border: 1px solid var(--glass-edge); }
  .watched-folder-path { font-size: 12px; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; font-family: monospace; }
  .watched-folder-empty { font-size: 12px; color: var(--text-secondary); opacity: 0.78; padding: 2px 0 10px; }
  .sp-vol-group { display: flex; align-items: center; gap: 8px; margin-left: 6px; position: relative; }
  .sp-vol-slider { width: 90px; height: 4px; }

  /* Loading indicator in player bar */
  .sp-loading-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); animation: loadingPulse 0.8s ease-in-out infinite; }

  /* Playlists */
  .pl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 18px; }
  .pl-card { cursor: pointer; background: var(--glass-bg); padding: 14px 14px 12px; border-radius: 14px; border: 1px solid transparent; transition: var(--transition); position: relative; overflow: hidden; contain: layout style; }
  .pl-card:hover { transform: translateY(-4px); border-color: var(--glass-edge); box-shadow: 0 10px 25px -10px rgba(0,0,0,0.5); }
  .pl-card:active { transform: scale(0.98); }
  .pl-card-cover { width: 100%; aspect-ratio: 1/1; border-radius: 10px; overflow: hidden; margin-bottom: 12px; position: relative; background: rgba(128,128,128,0.14); }
  .pl-card-cover.gradient { display: flex; align-items: center; justify-content: center; }
  .pl-card-cover svg.note { color: rgba(255,255,255,0.55); }
  .pl-hero-cover svg.note { color: rgba(255,255,255,0.7); }
  .pl-card .pl-name { font-weight: 700; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pl-card .pl-count { font-size: 12px; color: var(--text-secondary); margin-top: 4px; }
  .pl-card-x { position: absolute; top: 20px; right: 20px; background: rgba(0,0,0,0.55); color: #fff; border: none; border-radius: 50%; width: 24px; height: 24px; cursor: pointer; opacity: 0; transition: var(--transition); display: flex; align-items: center; justify-content: center; }
  .pl-card:hover .pl-card-x { opacity: 1; }
  .pl-hero {
    display: flex; gap: 22px; align-items: flex-end; margin-bottom: 18px; flex-wrap: wrap;
    padding: 20px 22px; border-radius: 12px;
    background: linear-gradient(155deg, color-mix(in srgb, var(--accent) 18%, var(--glass-bg-strong)), var(--glass-bg));
    border: 1px solid var(--glass-edge);
    box-shadow: inset 0 1px 0 var(--glass-sheen);
  }
  .pl-hero-cover { width: 200px; height: 200px; max-width: 100%; border-radius: 12px; overflow: hidden; flex-shrink: 0; box-shadow: 0 18px 40px rgba(0,0,0,0.45); position: relative; }
  .pl-hero-cover.collage { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; }
  .pl-hero-cover.collage img { width: 100%; height: 100%; object-fit: cover; }
  .pl-hero-cover.gradient { display: flex; align-items: center; justify-content: center; }
  .pl-hero-type { font-size: 12px; font-weight: 700; color: var(--text-secondary); letter-spacing: 1px; text-transform: uppercase; }
  .pl-hero-title { font-size: clamp(24px, 4vw, 38px); font-weight: 900; letter-spacing: -0.5px; line-height: 1.05; margin: 6px 0 10px; overflow-wrap: anywhere; }
  .pl-hero-meta { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-secondary); }
  .pl-hero-actions { display: flex; align-items: center; gap: 12px; margin: 18px 0 8px; }
  .pl-hero-title-row { display: flex; align-items: center; gap: 8px; }
  .pl-hero-title-btn { background: transparent; border: none; color: var(--text-secondary); padding: 6px; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; opacity: 0.55; transition: var(--transition); }
  .pl-hero-title-btn:hover { color: var(--text-primary); opacity: 1; }
  .pl-hero-title-input { font-size: clamp(20px, 3.2vw, 30px); font-weight: 900; letter-spacing: -0.5px; background: rgba(128,128,128,0.1); border: 1px solid var(--accent); border-radius: 8px; color: var(--text-primary); padding: 2px 10px; outline: none; font-family: var(--font); }
  .pl-card-cover.image img, .pl-hero-cover.image img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pl-card-cover.collage { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 2px; }
  .pl-card-cover.collage img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pl-options-wrap { position: relative; }
  .pl-options-backdrop { position: fixed; inset: 0; z-index: 55; }
  .pl-options-menu { position: absolute; right: 0; top: calc(100% + 8px); width: 288px; background: color-mix(in srgb, var(--card-bg) 62%, transparent); border: 1px solid color-mix(in srgb, var(--text-primary) 22%, transparent); border-radius: 18px; padding: 8px; box-shadow: var(--glass-rim), 0 20px 50px rgba(0,0,0,0.48); z-index: 60; backdrop-filter: blur(var(--glass-blur)) saturate(180%); -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%); max-height: 70vh; overflow-y: auto; }
  .pl-opt-label { font-size: 11px; font-weight: 800; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; padding: 8px 10px 4px; }
  .pl-opt-row { display: flex; align-items: center; gap: 10px; width: 100%; background: transparent; border: none; color: var(--text-primary); font-family: var(--font); font-size: 13px; font-weight: 600; padding: 9px 12px; border-radius: 10px; cursor: pointer; text-align: left; transition: var(--transition); }
  .pl-opt-row:hover { background: color-mix(in srgb, var(--text-primary) 12%, transparent); }
  .pl-opt-row.danger { color: #f87171; }
  .pl-opt-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 8px 8px; }
  .pl-opt-chip {
    background: transparent;
    border: 1px solid rgba(128,128,128,0.2);
    color: var(--text-secondary);
    font-size: 11px;
    font-weight: 600;
    font-family: var(--font);
    padding: 4px 9px;
    border-radius: 999px;
    cursor: pointer;
    transition:
      background 0.16s ease,
      border-color 0.16s ease,
      color 0.16s ease,
      transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .pl-opt-chip:hover {
    color: var(--text-primary);
    background: rgba(128,128,128,0.12);
    border-color: rgba(128,128,128,0.34);
  }
  .pl-opt-chip:active {
    transform: scale(0.94);
  }
  .pl-opt-chip[data-active='true'] {
    border-color: var(--accent);
    color: var(--text-primary);
    background: color-mix(in srgb, var(--accent) 14%, transparent);
  }
  .pl-gradient-sw { width: 26px; height: 26px; border-radius: 8px; border: 2px solid transparent; cursor: pointer; padding: 0; }
  .pl-gradient-sw[data-active='true'] { border-color: var(--accent); transform: scale(1.08); }
  .pl-opt-divider { height: 1px; background: color-mix(in srgb, var(--text-primary) 14%, transparent); margin: 6px 4px; }
  .play-lg { width: 52px; height: 52px; border-radius: 50%; border: none; background: var(--accent); color: var(--bg); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: var(--transition); }
  .play-lg:hover { transform: scale(1.08); }
  .pl-empty { padding: 44px 36px; text-align: center; color: var(--text-secondary); border: 1.5px dashed rgba(128,128,128,0.24); border-radius: 16px; font-size: 13.5px; background: rgba(128,128,128,0.045); }
  .pl-track-head { display: grid; grid-template-columns: 26px 2.2fr 1.4fr 1.4fr 70px 32px; padding: 0 14px 10px; color: var(--text-secondary); font-size: 12px; font-weight: 700; letter-spacing: 0.5px; border-bottom: 1px solid rgba(128,128,128,0.12); }
  .pl-track-row { display: grid; grid-template-columns: 26px 2.2fr 1.4fr 1.4fr 70px 32px; align-items: center; padding: 9px 14px; border-radius: 10px; cursor: pointer; font-size: 13px; transition: var(--transition); }
  .pl-track-row:hover { background: rgba(128,128,128,0.08); }
  .pl-track-row[data-active="true"] { background: var(--glass-bg-strong); }
  .pl-topbar { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; }

  /* Add-to-playlist modal */
  .add-grid { display: grid; grid-template-columns: 26px 2.2fr 1.4fr 1.4fr; gap: 12px; align-items: center; padding: 9px 12px; border-radius: 10px; cursor: pointer; font-size: 13px; transition: var(--transition); }
  .add-grid:hover { background: rgba(128,128,128,0.08); }
  .add-grid[data-active="true"] { background: var(--glass-bg-strong); }
  .add-check { width: 18px; height: 18px; border-radius: 6px; border: 1.5px solid rgba(128,128,128,0.45); background: transparent; display: flex; align-items: center; justify-content: center; color: var(--bg); flex-shrink: 0; transition: background 0.18s ease, border-color 0.18s ease, transform 0.24s var(--spring), box-shadow 0.2s ease; }
  .add-check.on { background: var(--accent); border-color: var(--accent); animation: checkPop 0.26s var(--spring); }
  @keyframes checkPop {
    0% { transform: scale(0.8); }
    60% { transform: scale(1.12); }
    100% { transform: scale(1); }
  }

  /* Queue */
  .queue-card { display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; border-radius: 12px; background: var(--glass-bg); border: 1px solid transparent; margin-bottom: 6px; transition: background 0.16s ease, border-color 0.16s ease, transform 0.16s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.16s ease, box-shadow 0.16s ease; cursor: pointer; }
  .queue-card:hover { background: var(--glass-bg-strong); border-color: var(--glass-edge); }
  .queue-card[data-active="true"] { background: var(--glass-bg-strong); box-shadow: inset 3px 0 0 var(--accent); }
  .queue-card[data-dragging="true"], .dock-track-row[data-dragging="true"] { opacity: 0.42; transform: scale(0.985); }
  .queue-card[data-over="true"], .dock-track-row[data-over="true"] { background: color-mix(in srgb, var(--accent) 12%, var(--glass-bg-strong)); box-shadow: inset 0 2px 0 var(--accent); }
  .queue-grip { color: var(--text-secondary); opacity: 0.32; cursor: grab; display: inline-flex; align-items: center; flex-shrink: 0; transition: opacity 0.15s ease, color 0.15s ease; }
  .queue-grip:active { cursor: grabbing; }
  .queue-card:hover .queue-grip, .dock-track-row:hover .queue-grip { opacity: 0.85; color: var(--text-primary); }
  .queue-actions { display: flex; align-items: center; gap: 6px; }
  .queue-btn { background: transparent; border: none; color: var(--text-secondary); cursor: pointer; padding: 4px; border-radius: 6px; display: flex; align-items: center; justify-content: center; transition: var(--transition); }
  .queue-btn:hover { background: rgba(128,128,128,0.12); color: var(--text-primary); }
  .queue-btn:disabled { opacity: 0.3; cursor: not-allowed; }

  /* Lyrics */
  .lyrics-container-view { height: 100%; display: flex; flex-direction: column; position: relative; z-index: 10; }
  .lyrics-header-clean { display: flex; justify-content: space-between; align-items: center; padding-bottom: 20px; margin-bottom: 12px; border-bottom: 1px solid rgba(128,128,128,0.14); flex-wrap: wrap; gap: 12px; }
  /* The viewport clips + fades the lyrics; the inner .lyrics-track is what
     actually glides (GPU transform) so line changes are buttery smooth and the
     first/last lines always stay fully visible (dynamic padding keeps them out
     of the fade mask). */
  .lyrics-scroll { flex: 1; overflow: hidden; overflow-x: hidden; padding: 0 28px; position: relative; mask-image: linear-gradient(to bottom, transparent 0%, black 7%, black 93%, transparent 100%); -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 7%, black 93%, transparent 100%); }
  /* The 28px side padding is the slide budget: the 'slide' animation moves
     past/upcoming lines by ±14–18px, which must stay inside the viewport. */
  .lyrics-track { position: relative; will-change: transform; transition: transform 0.75s cubic-bezier(0.22, 1, 0.36, 1); }
  /* Lyrics animation modes */
  /* Word-by-word (karaoke) highlighting.
     Deliberately flicker-proof: the word colours are plain color transitions
     and the "being sung" highlight is a ::after PILL wiped with transform only.
     Never paint the karaoke fill with background-clip/text-fill or a gradient
     inside the active line — that combination sits on a will-change'd,
     transition-animated line and makes Chromium re-rasterise the glyphs every
     tick (the fill visibly shimmers/steps). The pill grows behind the text, so
     the text itself is never touched between word changes.
     Only the active line carries word colours (the selectors require
     [data-active="true"]) — past lines' words keep inheriting the line colour,
     so their dim/blur/scale animation is completely untouched. */
  @property --lyric-word-progress {
    syntax: '<number>';
    inherits: false;
    initial-value: 0.35;
  }
  .lyric-words { display: inline; }
  /* Colour-only transition: cheap, no layout, no raster churn. */
  .lyric-word { transition: color 0.18s ease; }
  /* Backing-vocal / ad-lib text inside (brackets) — smaller, quieter, less distracting. */
  .lyric-bracket {
    font-size: 0.75em;
    opacity: 0.7;
    font-weight: 600;
    letter-spacing: 0.02em;
    transition: color 0.18s ease;
  }
  .lyric-line[data-active="true"] .lyric-word[data-state="upcoming"] { color: var(--text-secondary); }
  .lyric-line[data-active="true"] .lyric-bracket { color: var(--text-secondary); opacity: 0.55; }
  .lyric-line[data-active="true"] .lyric-word[data-state="sung"] { color: var(--text-primary); }
  .lyric-line[data-active="true"] .lyric-word[data-state="active"] {
    color: var(--accent);
    /* Own stacking context so the pill below stays behind THIS word's text. */
    position: relative;
    z-index: 0;
    transition: color 0.18s ease, --lyric-word-progress 0.3s linear;
  }
  .lyric-line[data-active="true"] .lyric-word[data-state="active"]::after {
    content: '';
    position: absolute;
    /* Negative insets: the pill never affects the line's layout, so nothing
       reflows when the highlight moves from word to word. */
    inset: -0.02em -0.16em -0.06em -0.16em;
    border-radius: 0.4em;
    background: var(--accent);
    opacity: 0.16;
    transform: scaleX(var(--lyric-word-progress, 0.35));
    transform-origin: left center;
    z-index: -1;
    pointer-events: none;
    /* One-shot fade-in per word — compositor-only (opacity). */
    animation: lyricWordPill 0.18s ease-out both;
  }
  @keyframes lyricWordPill {
    from { opacity: 0; }
    to   { opacity: 0.16; }
  }
  /* Compositor-friendly only (transform/opacity) + cheap text-shadow/color.
     NEVER transition filter: blur() — it re-rasterizes the whole line per
     frame and causes the stutter. */
  .lyric-line {
    font-weight: 800; line-height: 1.25; cursor: pointer;
    transition: opacity 0.45s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
    overflow-wrap: anywhere;
    /* Scale-aware width budget: each line wraps at 100%/scale, so when the
       active line is transformed by scale(s) it visually spans EXACTLY 100%
       of the text column — it can never bleed past the viewport edge, at any
       font size or scale. Inactive lines render at 0.96 inside the same
       narrower column, so nothing reflows when a line becomes active. The
       viewports set --lyric-active-scale (settings: Active line size). */
    max-width: calc(100% / var(--lyric-active-scale, 1));
  }
  /* GPU-promote only the active line (keeps memory low while one layer exists). */
  .lyric-line[data-active="true"],
  .lyric-anim-scale[data-active="true"],
  .lyric-anim-slide[data-active="true"],
  .lyric-anim-glow[data-active="true"],
  .lyric-anim-fade[data-active="true"],
  .lyric-anim-wave[data-active="true"] {
    will-change: transform, opacity;
  }
  .lyric-wave { animation: lyricWave 1.5s ease-in-out infinite; }
  @keyframes lyricWave {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-6px); }
  }
  .lyrics-offset-badge { font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 999px; background: rgba(128,128,128,0.14); color: var(--text-secondary); cursor: default; }
  .lyrics-options-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 2px 8px 10px; }
  .lyrics-options-row .lyrics-offset-badge { min-width: 70px; text-align: center; }

  /* Modals — overlay melts the app behind; the panel itself is glass on top. */
  .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.6); backdrop-filter: blur(14px) saturate(120%); -webkit-backdrop-filter: blur(14px) saturate(120%); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 32px; animation: fadeIn 0.15s ease; }
  .modal { width: 100%; max-width: 920px; background: var(--glass-panel); border: 1px solid color-mix(in srgb, var(--text-primary) 22%, transparent); border-radius: 18px; overflow: hidden; display: flex; flex-direction: column; max-height: 88vh; animation: popIn 0.26s var(--spring); box-shadow: var(--glass-rim), 0 20px 50px rgba(0,0,0,0.48); backdrop-filter: blur(var(--glass-blur)) saturate(180%); -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%); position: relative; z-index: 1001; }
  .modal-head { padding: 20px 24px; border-bottom: 1px solid rgba(128,128,128,0.1); display: flex; justify-content: space-between; align-items: center; }
  .modal-body { display: grid; grid-template-columns: 260px 1fr; flex: 1; overflow: hidden; }
  .modal-list { border-right: 1px solid rgba(128,128,128,0.1); overflow-y: auto; padding: 10px; }
  .modal-list-item { padding: 10px; border-radius: 8px; cursor: pointer; margin-bottom: 3px; font-size: 13px; display: flex; justify-content: space-between; align-items: center; transition: var(--transition); }
  .modal-list-item[data-active="true"] { background: var(--glass-bg-strong); font-weight: 700; }
  .modal-edit { padding: 24px; overflow-y: auto; }
  .modal-foot { padding: 16px 24px; border-top: 1px solid rgba(128,128,128,0.1); display: flex; justify-content: flex-end; gap: 12px; }

  /* Fullscreen */
  @keyframes fullscreenRise {
    0% {
      opacity: 0;
      transform: translateY(100%) scale(0.985);
      border-radius: 26px 26px 0 0;
    }
    55% {
      opacity: 1;
    }
    100% {
      opacity: 1;
      transform: translateY(0) scale(1);
      border-radius: 0;
    }
  }
  .fullscreen-visualizer { position: fixed; inset: 0; z-index: 999; background: var(--bg); display: flex; flex-direction: column; padding: 36px 48px 24px; animation: fullscreenRise 460ms cubic-bezier(0.16, 1, 0.3, 1) both; transform-origin: bottom center; backface-visibility: hidden; will-change: transform, opacity; overflow: hidden; }
  .fullscreen-body { display: grid; grid-template-columns: 1fr 1.2fr; grid-template-rows: minmax(0, 1fr); gap: 56px; flex: 1; align-items: center; min-height: 0; }
  .fullscreen-body-nolyrics { grid-template-columns: 1fr; justify-items: center; gap: 0; }
  .fullscreen-body-nolyrics .fullscreen-cover-side { max-height: none; }
  /* Auto-hiding "chrome" (top close bar, visualizer, bottom playback controls)
     in the fullscreen view. Hidden at rest so only the cover + info + lyrics
     remain; any cursor movement slides the chrome back in for a few seconds.
     Expects a fullscreen-visualizer.fs-ui-visible class toggle on the container. */
  .fullscreen-visualizer .fs-chrome { opacity: 0; pointer-events: none; transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.16,1,0.3,1); will-change: opacity, transform; }
  .fullscreen-visualizer .fs-chrome-top { transform: translateY(-52px); }
  .fullscreen-visualizer .fs-chrome-bottom { transform: translateY(52px); }
  .fullscreen-visualizer .fs-chrome-fade { transform: none; }
  .fullscreen-visualizer.fs-ui-visible .fs-chrome { opacity: 1; transform: none; pointer-events: auto; }
  .fullscreen-cover-side { display: flex; flex-direction: column; align-items: center; justify-content: center; justify-content: safe center; height: 100%; max-height: 72vh; }
  /* The cover stays a rigid 1:1 square (flex-shrink: 0 — flex boxes would
     otherwise shrink only the height and squash the art). In Full (not
     Minimalistic) mode the artwork column only exists in the wide side-by-side
     layout — the moment the layout stacks (<=880px) or the window is short
     (<=700px) the cover is hidden entirely and only the track info + lyrics
     remain — see the media query below. "safe center" is a fallback: in any
     overflowing edge case the column top-aligns so the cover is never cut off. */
  .fullscreen-cover-wrap { width: 100%; max-width: 520px; flex-shrink: 0; aspect-ratio: 1/1; border-radius: 24px; overflow: hidden; box-shadow: 0 25px 70px rgba(0,0,0,0.6); background: var(--card-bg); border: 1px solid rgba(128,128,128,0.2); margin-bottom: 24px; position: relative; transition: transform 0.4s cubic-bezier(0.16,1,0.3,1); }
  .fullscreen-cover-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
  /* Stacked / short window: below this point the side-by-side layout has no
     room, so it stacks into a single column AND the album art is hidden — only
     track info + lyrics remain. Minimalistic (Cover only) mode is untouched —
     there the cover IS the view. Must match the stacking breakpoint here (the
     @media (max-width: 880px) block below), so the cover never appears in the
     stacked layout. */
  @media (max-height: 700px), (max-width: 880px) {
    .fullscreen-body { grid-template-columns: 1fr; gap: 24px; }
    .fullscreen-visualizer:not(.fs-cover-only) .fullscreen-cover-wrap { display: none; }
    .fullscreen-video-wrap { max-width: 320px; margin-bottom: 12px; }
  }
  /* Music-video frame in fullscreen. The <video> is a muted, picture-only
     mirror of the audio engine, so it threads volume/EQ/visualizer through the
     existing pipeline. object-fit keeps the frame letterboxed (never distorted)
     and the height cap stops it eating into the lyrics / controls. */
  .fullscreen-video-wrap { width: 100%; max-width: 760px; border-radius: 18px; overflow: hidden; box-shadow: 0 25px 70px rgba(0,0,0,0.6); background: #000; border: 1px solid rgba(128,128,128,0.25); margin-bottom: 24px; display: flex; align-items: center; justify-content: center; }
  .fullscreen-video-wrap video { width: 100%; height: auto; max-height: 56vh; object-fit: contain; display: block; cursor: pointer; }
  /* Fullscreen mode variants — Cover Only enlarges the artwork; Ambience lets
     the fluid background show through behind the view. */
  .fullscreen-visualizer.fs-ambience { background: var(--bg); }
  /* Keep the ambient layer behind the artwork/chrome: the direct layout children
     get their own stacking layer above the z-0 orb container. */
  .fullscreen-visualizer > .fullscreen-body,
  .fullscreen-visualizer > .fs-chrome,
  .fullscreen-visualizer > .fullscreen-controls-bar { position: relative; z-index: 1; }
  .fullscreen-visualizer.fs-cover-only .fullscreen-cover-side { max-height: none; }
  .fullscreen-visualizer.fs-cover-only .fullscreen-cover-wrap { max-width: min(76vh, 84vw); }
  .fullscreen-visualizer.fs-cover-only .fullscreen-video-wrap { max-width: 900px; }
  .fullscreen-visualizer.fs-cover-only .fullscreen-video-wrap video { max-height: 72vh; }
  /* Nice ease-in when switching to a new track in fullscreen */
  @keyframes nowPlayingEnter {
    from { opacity: 0; transform: scale(0.86) rotate(-1.2deg); }
    to { opacity: 1; transform: scale(1) rotate(0deg); }
  }
  .now-playing-enter { animation: nowPlayingEnter 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
  .fullscreen-lyrics-scroll { height: 100%; min-width: 0; min-height: 0; max-height: 100%; align-self: stretch; justify-self: stretch; overflow: hidden; overflow-x: hidden; padding: 0 28px; scrollbar-gutter: stable; overscroll-behavior: contain; mask-image: linear-gradient(to bottom, transparent 0%, black 7%, black 93%, transparent 100%); -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 7%, black 93%, transparent 100%); }
  .fullscreen-lyrics-empty { color: var(--text-secondary); opacity: 0.85; font-size: 17px; line-height: 1.5; max-width: 420px; min-height: 240px; height: 100%; display: flex; align-items: center; justify-content: center; text-align: center; margin: 0 auto; }
  .fullscreen-controls-bar { display: flex; align-items: center; justify-content: space-between; padding-top: 14px; border-top: 1px solid rgba(128,128,128,0.14); gap: 20px; }
  .lyrics-preview-box { background: var(--glass-bg); border: 1px solid var(--glass-edge); border-radius: 14px; padding: 24px; margin-top: 16px; overflow: hidden; position: relative; box-shadow: inset 0 1px 0 var(--glass-sheen); }
  .pl-track { padding: 10px 12px; background: var(--glass-bg); border: 1px solid var(--glass-edge); border-radius: 12px; margin-bottom: 7px; display: flex; align-items: center; justify-content: space-between; cursor: pointer; }
  .pl-track-info { display: flex; align-items: center; gap: 12px; }

  /* Home — Clean Music-First Layout */
  .home-view { padding-bottom: 36px; }
  .home-header {
    display: flex; align-items: center; justify-content: space-between;
    gap: 16px; margin-bottom: 22px; flex-wrap: wrap;
  }
  .home-header-left { min-width: 0; }
  .home-greeting {
    font-size: clamp(24px, 2.8vw, 32px);
    font-weight: 900;
    letter-spacing: -0.7px;
    line-height: 1.1;
    color: var(--text-primary);
  }
  .home-subtitle {
    font-size: 13px;
    color: color-mix(in srgb, var(--text-secondary) 90%, var(--text-primary));
    margin-top: 5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .home-header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  /* Bento Grid Layout */
  .home-grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 18px;
    width: 100%;
  }

  /* Home Section Base — clean elevation card with 1px hairline border */
  .home-tile {
    background: var(--surface-card);
    border: 1px solid var(--hairline);
    border-radius: 8px;
    padding: 20px 22px;
    position: relative;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    transition:
      background 0.2s ease,
      border-color 0.22s ease,
      transform 0.22s cubic-bezier(0.16,1,0.3,1);
  }
  .home-tile:hover {
    background: color-mix(in srgb, var(--card-bg) 86%, transparent);
    border-color: color-mix(in srgb, var(--text-primary) 12%, transparent);
  }

  .tile-hero {
    grid-column: 1 / -1;
    flex-direction: row;
    align-items: center;
    gap: 16px;
    overflow: hidden;
    background: linear-gradient(125deg, color-mix(in srgb, var(--art-accent, var(--accent)) 10%, var(--surface-card)), var(--surface-card) 62%);
    border: 1px solid var(--hairline);
    border-radius: 8px;
    padding: 14px 18px;
  }
  .tile-hero:hover {
    border-color: color-mix(in srgb, var(--art-accent, var(--accent)) 28%, var(--hairline));
    transform: none;
  }

  .tile-recent, .tile-new, .tile-most, .tile-albums,
  .tile-artists, .tile-pl { grid-column: span 3; }

  .tile-recent .tile-row { padding: 7px 10px; gap: 11px; }
  .tile-recent .tile-row-art { width: 38px; height: 38px; border-radius: 7px; }

  .tile-new-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
    gap: 12px;
    flex: 1;
    align-content: start;
  }
  .tile-new-card {
    min-width: 0;
    cursor: pointer;
    border-radius: 10px;
    padding: 6px;
    transition: background 0.16s ease, transform 0.18s cubic-bezier(0.16,1,0.3,1);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .tile-new-card:hover { background: rgba(128,128,128,0.09); transform: translateY(-2px); }
  .tile-new-card[data-active="true"] .tile-new-title { color: var(--art-accent, var(--accent)); }
  .tile-new-art {
    position: relative;
    aspect-ratio: 1 / 1;
    width: 100%;
    border-radius: 8px;
    overflow: hidden;
    background: var(--bg);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .tile-new-art img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.22s ease; }
  .tile-new-card:hover .tile-new-art img { transform: scale(1.04); }
  .tile-new-title { font-size: 12.5px; font-weight: 700; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile-new-sub { font-size: 11.5px; font-weight: 600; color: color-mix(in srgb, var(--text-secondary) 88%, var(--text-primary)); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: -2px; }

  /* Section Header */
  .tile-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
    flex-shrink: 0;
  }
  .tile-head svg { color: var(--text-secondary); flex-shrink: 0; }
  .tile-head h3 {
    font-size: 15.5px;
    font-weight: 800;
    letter-spacing: -0.3px;
    color: var(--text-primary);
  }
  .tile-head .home-see-all { margin-left: auto; }

  /* Home Empty Library State */
  .home-empty-drop {
    display: flex; align-items: center; justify-content: space-between; gap: 18px;
    padding: 20px 22px; border-radius: 16px; cursor: pointer; width: 100%;
    text-align: left; font-family: var(--font);
    background:
      radial-gradient(90% 140% at 0% 50%, color-mix(in srgb, var(--accent) 11%, transparent), transparent 60%),
      var(--glass-bg);
    border: 1px dashed color-mix(in srgb, var(--text-primary) 18%, transparent);
    transition: var(--transition);
    margin-bottom: 14px;
  }
  .home-empty-drop:hover {
    border-color: var(--accent);
    background:
      radial-gradient(90% 140% at 0% 50%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 60%),
      var(--glass-bg-strong);
  }
  .home-empty-drop-left { display: flex; align-items: center; gap: 14px; min-width: 0; }
  .home-empty-badge {
    width: 44px; height: 44px; border-radius: 12px; flex-shrink: 0;
    background: var(--accent); color: var(--bg);
    display: flex; align-items: center; justify-content: center;
  }
  .home-empty-grid {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px;
  }
  .home-empty-card {
    display: flex; align-items: center; gap: 13px; padding: 15px 16px;
    border-radius: 14px; cursor: pointer; text-align: left; font-family: var(--font);
    background: var(--glass-bg);
    border: 1px solid var(--glass-edge);
    transition: var(--transition);
  }
  .home-empty-card:hover {
    border-color: color-mix(in srgb, var(--accent) 45%, var(--glass-edge));
    background: var(--glass-bg-strong);
    transform: translateY(-1px);
  }
  .home-empty-ico {
    width: 36px; height: 36px; border-radius: 10px; flex-shrink: 0;
    background: color-mix(in srgb, var(--accent) 14%, transparent);
    color: var(--accent);
    display: flex; align-items: center; justify-content: center;
  }
  .home-empty-card-body { flex: 1; min-width: 0; }
  .home-empty-card-title { font-size: 17px; font-weight: 800; color: var(--text-primary); }
  .home-empty-card-desc { font-size: 15px; color: var(--text-secondary); margin-top: 1px; line-height: 1.4; }
  .home-empty-chevron { color: var(--text-secondary); opacity: 0.6; flex-shrink: 0; transition: transform 0.16s ease; }
  .home-empty-card:hover .home-empty-chevron { transform: translateX(2px); opacity: 1; color: var(--accent); }

  /* Hero Spotlight — artwork focus with a very subtle blurred album-art backdrop */
  .tile-hero-art-wrap {
    position: relative;
    flex-shrink: 0;
  }
  .tile-hero-bg {
    position: absolute;
    inset: 0;
    background-size: cover;
    background-position: center;
    filter: blur(26px) saturate(120%);
    transform: scale(1.12);
    opacity: 0.1;
    pointer-events: none;
  }
  .tile-hero::after {
    content: '';
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.35);
    pointer-events: none;
  }
  .tile-hero-art {
    width: 84px;
    height: 84px;
    border-radius: 8px;
    overflow: hidden;
    position: relative;
    z-index: 1;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.36);
    background: var(--bg);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .tile-hero-art img {
    width: 100%; height: 100%; object-fit: cover; display: block;
    transition: transform 0.3s ease;
  }
  .tile-hero:hover .tile-hero-art { transform: scale(1.02); }
  .tile-hero-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    z-index: 2;
  }
  .tile-hero-tag {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--art-accent, var(--accent));
    margin-bottom: 4px;
  }
  .tile-hero-info h2 {
    font-size: clamp(17px, 1.7vw, 22px);
    font-weight: 900;
    letter-spacing: -0.4px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.15;
  }
  .tile-hero-info p {
    font-size: 13px;
    color: color-mix(in srgb, var(--text-secondary) 88%, var(--text-primary));
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-top: 3px;
  }
  .tile-hero-actions {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 10px;
    flex-wrap: wrap;
  }

  /* Library Stats — quiet stat items with a pill hover */
  .tile-stats-head {
    font-size: 12px;
    font-weight: 800;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.8px;
    margin-bottom: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .tile-stats-list {
    display: flex;
    align-items: baseline;
    gap: 14px;
    flex-wrap: wrap;
    flex: 1;
  }
  .tile-stat {
    display: inline-flex;
    align-items: baseline;
    gap: 5px;
    background: none;
    border: none;
    padding: 4px 10px;
    margin: -4px -10px;
    border-radius: 9px;
    cursor: pointer;
    font-family: var(--font);
    transition:
      background 0.18s ease,
      color 0.18s ease,
      transform 0.18s cubic-bezier(0.16,1,0.3,1);
  }
  .tile-stat b {
    font-size: 17px;
    font-weight: 800;
    letter-spacing: -0.2px;
    line-height: 1;
    color: var(--text-primary);
  }
  .tile-stat span {
    font-size: 11px;
    font-weight: 700;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .tile-stat:hover { background: rgba(128,128,128,0.09); transform: translateY(-1px); }
  .tile-stat:hover b { color: var(--accent); }
  .tile-stat:active { transform: translateY(0) scale(0.98); }

  /* Liked Songs Shortcut — one quiet row + chips, no nested containers */
  .tile-quick-mix {
    justify-content: flex-start;
    gap: 10px;
  }
  .quick-mix-row {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    min-width: 0;
  }
  .quick-mix-row:active { transform: scale(0.98); }
  .quick-mix-icon { flex-shrink: 0; color: var(--accent); }
  .quick-mix-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .quick-mix-title {
    font-weight: 800;
    font-size: 13.5px;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .quick-mix-sub {
    font-size: 11.5px;
    color: var(--text-secondary);
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .quick-actions-row {
    display: flex;
    gap: 8px;
    margin-top: 10px;
    flex-wrap: wrap;
  }
  .quick-chip {
    padding: 5px 12px;
    border-radius: 999px;
    background: rgba(128,128,128,0.08);
    border: 1px solid rgba(128,128,128,0.14);
    color: var(--text-primary);
    font-size: 11px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    transition:
      background 0.16s ease,
      color 0.16s ease,
      border-color 0.16s ease,
      transform 0.16s cubic-bezier(0.16,1,0.3,1),
      box-shadow 0.16s ease;
    font-family: var(--font);
  }
  .quick-chip:hover {
    background: var(--accent);
    color: var(--bg);
    border-color: var(--accent);
    transform: translateY(-1px);
    box-shadow: 0 4px 12px -2px color-mix(in srgb, var(--accent) 45%, transparent);
  }
  .quick-chip:active { transform: scale(0.96); }

  /* Section Track Lists */
  .tile-list {
    display: flex; flex-direction: column; gap: 4px; flex: 1;
    min-height: 0;
  }
  .tile-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 10px;
    border-radius: 12px;
    cursor: pointer;
    transition: background 0.18s ease;
    min-width: 0;
  }
  .tile-row:hover { background: rgba(128,128,128,0.09); }
  .tile-row:hover .tile-row-title { color: var(--text-primary); }
  .tile-row[data-active="true"] {
    background: color-mix(in srgb, var(--art-accent, var(--accent)) 11%, rgba(128,128,128,0.06));
    box-shadow: inset 3px 0 0 var(--art-accent, var(--accent));
  }
  .tile-row-art {
    width: 40px;
    height: 40px;
    border-radius: 6px;
    overflow: hidden;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg);
    position: relative;
  }
  .tile-row-art img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.2s ease; }
  .tile-row:hover .tile-row-art img { transform: scale(1.07); }
  .tile-row-playing-icon {
    position: absolute;
    inset: 0;
    background: rgba(0,0,0,0.65);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .tile-row-idx { width: 20px; font-size: 12px; color: var(--text-secondary); text-align: center; flex-shrink: 0; font-weight: 700; font-variant-numeric: tabular-nums; }
  .tile-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .tile-row-title { font-weight: 700; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text-primary); }
  .tile-row[data-active="true"] .tile-row-title { color: var(--art-accent, var(--accent)); }
  .tile-row-sub { font-size: 12px; color: color-mix(in srgb, var(--text-secondary) 88%, var(--text-primary)); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 600; }
  .tile-row-time { font-size: 12px; color: var(--text-secondary); flex-shrink: 0; font-variant-numeric: tabular-nums; font-weight: 600; }

  /* Heavy Rotation Grid — artwork focused cells */
  .tile-most-grid,
  .tile-albums-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
    gap: 12px;
    flex: 1;
    align-content: start;
  }
  .tile-most-cell {
    min-width: 0;
    cursor: pointer;
    border-radius: 15px;
    padding: 8px;
    background: rgba(128,128,128,0.04);
    border: 1px solid rgba(128,128,128,0.08);
    transition:
      background 0.18s ease,
      border-color 0.18s ease,
      transform 0.18s cubic-bezier(0.16,1,0.3,1);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .tile-most-cell:hover {
    background: rgba(128,128,128,0.09);
    border-color: color-mix(in srgb, var(--accent) 24%, rgba(128,128,128,0.18));
    transform: translateY(-2px);
  }
  .tile-most-art {
    position: relative;
    aspect-ratio: 1/1;
    width: 100%;
    border-radius: 7px;
    overflow: hidden;
    background: var(--bg);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .tile-most-art img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.2s ease; }
  .tile-most-cell:hover .tile-most-art img,
  .tile-album:hover .tile-album-art img,
  .tile-row:hover .tile-pl-mosaic img { transform: scale(1.05); }
  .tile-most-rank {
    position: absolute;
    top: 6px;
    left: 6px;
    background: rgba(0,0,0,0.72);
    color: #fff;
    font-size: 11px;
    font-weight: 900;
    padding: 2px 6px;
    border-radius: 999px;
    backdrop-filter: blur(4px);
  }
  .tile-most-rank.rank-1 { background: #eab308; color: #000; }
  .tile-most-rank.rank-2 { background: #94a3b8; color: #000; }
  .tile-most-rank.rank-3 { background: #b45309; color: #fff; }
  .tile-most-count {
    position: absolute;
    bottom: 6px;
    right: 6px;
    background: rgba(0,0,0,0.72);
    color: #fff;
    font-size: 11px;
    font-weight: 800;
    padding: 2px 7px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    backdrop-filter: blur(4px);
  }
  .tile-most-title {
    display: block;
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--text-primary);
  }

  /* Albums Grid — same visual language as Heavy Rotation */
  .tile-albums-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
    gap: 12px;
    flex: 1;
    align-content: start;
  }
  .tile-album {
    min-width: 0;
    cursor: pointer;
    border-radius: 15px;
    padding: 8px;
    background: rgba(128,128,128,0.04);
    border: 1px solid var(--hairline);
    transition:
      background 0.18s ease,
      border-color 0.18s ease,
      transform 0.18s cubic-bezier(0.16,1,0.3,1);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .tile-album:hover {
    background: rgba(128,128,128,0.09);
    border-color: color-mix(in srgb, var(--accent) 24%, rgba(128,128,128,0.18));
    transform: translateY(-2px);
  }
  .tile-album-art {
    position: relative;
    aspect-ratio: 1/1;
    width: 100%;
    border-radius: 7px;
    overflow: hidden;
    background: var(--bg);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .tile-album-art img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.2s ease; }
  .tile-album-name {
    display: block;
    font-size: 12.5px;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--text-primary);
  }
  .tile-album-sub {
    display: block;
    font-size: 11.5px;
    color: color-mix(in srgb, var(--text-secondary) 88%, var(--text-primary));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-weight: 600;
  }

  /* Top Artists — full-bleed 1:1 artwork cards matching Recently Added & Albums */
  .tile-artists-row {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
    gap: 12px;
    flex: 1;
    align-content: start;
  }
  .tile-artist {
    min-width: 0;
    display: flex;
    flex-direction: column;
    cursor: pointer;
    border-radius: 12px;
    padding: 8px;
    background: rgba(128,128,128,0.04);
    border: 1px solid rgba(128,128,128,0.08);
    transition:
      background 0.16s ease,
      border-color 0.16s ease,
      transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tile-artist:hover {
    background: rgba(128,128,128,0.09);
    border-color: color-mix(in srgb, var(--accent) 26%, rgba(128,128,128,0.18));
    transform: translateY(-2px);
  }
  .tile-artist-art {
    position: relative;
    width: 100%;
    aspect-ratio: 1;
    margin-bottom: 9px;
  }
  .tile-artist-circle {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg);
  }
  .tile-artist-circle img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1); }
  .tile-artist:hover .tile-artist-circle img { transform: scale(1.04); }
  .tile-artist-rank {
    position: absolute;
    top: 2px;
    left: 2px;
    padding: 2px 7px;
    border-radius: 999px;
    background: rgba(12, 12, 16, 0.78);
    backdrop-filter: blur(8px);
    color: var(--accent);
    font-size: 10.5px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    border: 1px solid rgba(255, 255, 255, 0.14);
  }
  .tile-artist-name {
    font-size: 12.5px;
    font-weight: 700;
    text-align: center;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--text-primary);
  }
  .tile-artist-count {
    font-size: 11px;
    text-align: center;
    color: var(--text-secondary);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    margin-top: 2px;
  }

  /* Playlists Tile */
  .tile-pl-mosaic {
    width: 42px;
    height: 42px;
    border-radius: 9px;
    overflow: hidden;
    flex-shrink: 0;
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    gap: 1px;
    background: var(--bg);
  }
  .tile-pl-mosaic img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.2s ease; }

  /* In-Home Album/Artist Details */
  .home-detail { animation: fadeInSlide 0.25s ease; }
  .home-detail-hero { display: flex; align-items: center; gap: 26px; margin-bottom: 24px; flex-wrap: wrap; }
  .home-detail-art { width: 176px; height: 176px; border-radius: 16px; overflow: hidden; flex-shrink: 0; box-shadow: 0 20px 44px rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; background: var(--bg); }
  .home-detail-art img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .home-detail-info { flex: 1; min-width: 0; }
  .home-detail-type { font-size: 12px; font-weight: 800; letter-spacing: 1.2px; text-transform: uppercase; color: var(--accent); margin-bottom: 4px; }
  .home-detail-title { font-size: clamp(26px, 4vw, 40px); font-weight: 900; letter-spacing: -0.8px; line-height: 1.05; overflow-wrap: anywhere; }
  .home-detail-sub { font-size: 13px; color: var(--text-secondary); font-weight: 600; margin: 6px 0 0; }
  .home-detail-actions { display: flex; align-items: center; gap: 12px; margin-top: 16px; }
  .home-detail-hint { font-size: 12px; font-weight: 700; color: var(--text-secondary); }
  .home-detail-list { display: flex; flex-direction: column; gap: 2px; }
  .home-detail-album { margin-bottom: 22px; }
  .home-detail-album-head { margin-bottom: 8px; }
  .home-detail-album-name { font-size: 15px; font-weight: 800; letter-spacing: -0.2px; }
  .home-detail-album-count { font-size: 11px; color: var(--text-secondary); }

  /* Responsive Bento Breakpoints */
  @media (min-width: 1200px) and (max-width: 1400px) {
    .tile-hero-art { width: 84px; height: 84px; }
    .tile-most-cell, .tile-album { padding: 9px; }
  }

  @media (min-width: 1500px) {
    .tile-hero-art { width: 92px; height: 92px; }
    .tile-most-cell, .tile-album { padding: 10px; }
  }

  /* Medium screens (861px - 1199px): 4-column balanced bento grid */
  @media (max-width: 1199px) and (min-width: 861px) {
    .home-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
    }
    .tile-hero {
      gap: 16px;
    }
    .tile-hero-art { width: 82px; height: 82px; }
    .tile-stats, .tile-quick-mix, .tile-recent, .tile-new,
    .tile-most, .tile-albums, .tile-artists, .tile-pl { grid-column: span 2; }
  }

  /* Narrow (680px - 860px): 2-column, comfortable card rows */
  @media (max-width: 860px) and (min-width: 681px) {
    .home-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }
    .tile-hero {
      grid-column: span 2;
      flex-direction: row-reverse;
      gap: 14px;
    }
    .tile-hero-art { width: 80px; height: 80px; }
    .tile-stats, .tile-quick-mix, .tile-recent, .tile-new,
    .tile-most, .tile-albums, .tile-artists, .tile-pl {
      grid-column: span 1;
    }
  }

  /* Compact windows (<= 1400px): make the bottom player bar fit comfortably.
     The big "Lyrics" pill collapses to a plain round icon button (the same
     treatment as its transport neighbors) and the mini visualizer drops out via
     [data-compact-hide] so the bar never overflows into the scrubber. The two
     smaller extras (fluid background, sleep timer) use the softer
     [data-compact-soft-hide] cutoff at 1240px instead — see below. The
     transport cluster stays perfectly centered at every width because the two
     outer grid tracks are equal (minmax(0,1fr) and the middle track is
     content-sized. The wide volume slider collapses to a vertical popover that
     appears on hover above the mute icon. */
  @media (max-width: 1400px) {
    .spotify-player { padding: 0 14px; }
    .sp-btn-lyrics { width: 32px; height: 32px; padding: 0; border-radius: 50%; justify-content: center; gap: 0; }
    .sp-btn-lyrics .lbl { display: none; }
    .sp-vol-group .sp-vol-slider {
      position: absolute; left: 50%; bottom: calc(100% + 10px);
      transform: translateX(-50%) translateY(4px);
      width: 96px; height: 28px; padding: 0 10px;
      background: var(--glass-panel);
      border: 1px solid var(--glass-edge);
      border-radius: 999px;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
      backdrop-filter: blur(var(--glass-blur)) saturate(160%);
      -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(160%);
      opacity: 0; pointer-events: none;
      transition: opacity 0.16s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .sp-vol-group:hover .sp-vol-slider,
    .sp-vol-group:focus-within .sp-vol-slider {
      opacity: 1;
      pointer-events: auto;
      transform: translateX(-50%) translateY(0);
    }
    /* Bridge so the popover doesn't vanish while moving the cursor toward it. */
    .sp-vol-group::after {
      content: ''; position: absolute; bottom: 100%; left: 50%;
      transform: translateX(-50%); width: 100%; height: 12px;
    }
    [data-compact-hide] { display: none !important; }
    .content { padding: 10px 16px 24px; }
  }

  /* Soft-compact extras (fluid-background + sleep-timer buttons): they're small
     (≈34px each) and measured to fit down to ~1160px, so they stay available on
     the default 1320px window — they only drop out on genuinely tight widths.
     The mini visualizer keeps the harder 1400px cutoff (it's 52px+ wide). */
  @media (max-width: 1240px) {
    [data-compact-soft-hide] { display: none !important; }
  }

  /* Tablet / Compact screens (<= 1300px): tighten chrome, keep the bento grid.
     The home grid keeps its responsive column ladder (6 → 4 → 2 → 1, see the
     blocks above/below) — collapsing it to a single column here made Home look
     broken on the default window size (1320px) and on 125% DPI displays. */
  @media (max-width: 1300px) {
    .spotify-player { padding: 0 10px; }
    .sp-actions-left { display: none; }
    .sp-title { font-size: 13px; }
    .sp-btn-lyrics .lbl { display: none; }
    .content { padding: 20px 16px 24px; }
    .fullscreen-body { gap: 24px; }
    /* Still the side-by-side cover + lyrics layout — just tighter: a smaller
       art square keeps both columns readable down to the 880px stacking point
       (below that the cover drops entirely — see the Fullscreen section). */
    .fullscreen-cover-wrap { max-width: 360px; }
    .fullscreen-video-wrap { max-width: 420px; }
  }

  @media (max-width: 680px) {
    .rail, .rail.rail-collapsed { width: 54px !important; }
    .rail-btn { width: 42px; }
    .rail-btn .lbl { display: none; }
    .content { padding: 14px 12px 20px; }
    .home-header { margin-bottom: 16px; gap: 12px; }
    .home-header-actions { width: 100%; gap: 8px; }
    .home-tile { padding: 16px; }
    .spotify-player { padding: 0 10px; gap: 8px; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); }
    .sp-left { gap: 8px; }
    .sp-cover-wrap { width: 42px; height: 42px; }
    .sp-center { width: clamp(190px, 42vw, 380px); padding: 0 4px; }
    .sp-controls { gap: 8px; }
    .sp-play-btn { width: 36px; height: 36px; }
    .sp-right { gap: 4px; }
    .sp-vol-slider { display: none; }
    /* Single-column bento only on genuinely tiny windows. */
    .home-grid { grid-template-columns: 1fr; gap: 14px; }
    .tile-hero, .tile-stats, .tile-quick-mix, .tile-recent, .tile-new,
    .tile-most, .tile-albums, .tile-artists, .tile-pl {
      grid-column: span 1 !important;
      grid-row: auto !important;
    }
    .tile-hero {
      flex-direction: column;
      align-items: flex-start;
      gap: 16px;
    }
    .tile-hero-art { width: 108px; height: 108px; }
    .tile-stats-list { gap: 10px; }
    .tile-new-grid, .tile-most-grid, .tile-albums-grid {
      grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
      gap: 10px;
    }
  }

  /* When conditional tiles (recently played / heavy rotation / playlists) make
     the bento tile count odd, the final row would be half-empty. The last
     rendered tile gets .tile-wide and stretches across the whole row instead.
     Must stay AFTER the ladder blocks above so it overrides their spans. */
  .tile-wide { grid-column: 1 / -1 !important; }


  /* Custom frameless window title bar — anchored frame strip */
  .title-bar {
    position: fixed; top: 0; left: 0; right: 0; height: var(--titlebar-h, 0px);
    z-index: 100000; display: flex; align-items: center;
    justify-content: space-between;
    background: var(--surface-frame);
    border-bottom: 1px solid var(--hairline);
    box-shadow: inset 0 1px 0 var(--glass-sheen);
    -webkit-app-region: drag; user-select: none; flex-shrink: 0; transform: translateZ(0); backface-visibility: hidden;
  }
  .app-shell:has(.fluid-bg-container) .title-bar {
    background: var(--glass-chrome);
    backdrop-filter: blur(var(--glass-blur)) saturate(160%);
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(160%);
  }
  .title-bar-divider {
    width: 1px; height: 16px; align-self: center;
    background: var(--hairline); margin: 0 2px;
  }
  .title-bar-center {
    flex: 1; min-width: 0; height: 100%;
    display: flex; align-items: center; justify-content: center;
    padding: 0 12px; -webkit-app-region: drag;
  }
  .title-bar-logo {
    display: flex; align-items: center; gap: 6px; height: 100%;
    min-width: 0; padding: 0 14px 0 10px;
    background: transparent; border: none; color: inherit; font: inherit;
    cursor: pointer; outline: none; -webkit-app-region: no-drag;
    transition: background 0.12s ease, transform 0.12s ease;
  }
  .title-bar-logo:hover { background: rgba(128,128,128,0.12); }
  .title-bar-logo:active { transform: scale(0.98); }
  .title-bar-logo img { height: 20px; width: auto; display: block; flex-shrink: 0; }
  .title-bar-logo span { font-size: 16px; font-weight: 800; color: var(--text-primary); font-family: var(--font); }
  .title-bar-controls { display: flex; align-items: stretch; height: 100%; -webkit-app-region: no-drag; }
  .title-bar-btn {
    width: 46px; height: 100%; display: flex; align-items: center; justify-content: center;
    background: transparent; border: none; color: var(--text-secondary);
    font-family: var(--font); transition: background 0.12s ease, color 0.12s ease; outline: none;
  }
  .title-bar-btn:hover { background: rgba(128,128,128,0.16); color: var(--text-primary); }
  .title-bar-close:hover { background: #e81123; color: #fff; }

  /* Global Search (title-bar center) */
  .gs-root { position: relative; width: min(440px, 42vw); min-width: 200px; -webkit-app-region: no-drag; }
  .gs-input {
    display: flex; align-items: center; gap: 8px;
    height: 30px; padding: 0 10px;
    background: rgba(128,128,128,0.08);
    border: 1px solid rgba(128,128,128,0.14);
    border-radius: 9px;
    transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
  }
  .gs-input:focus-within,
  .gs-input[data-active="true"] {
    border-color: var(--accent);
    background: rgba(128,128,128,0.12);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 18%, transparent);
  }
  .gs-input svg { color: var(--text-secondary); flex-shrink: 0; }
  .gs-input input {
    flex: 1; min-width: 0; background: transparent; border: none; outline: none;
    color: var(--text-primary); font-size: 12.5px; font-family: var(--font); padding: 0;
  }
  .gs-input input::placeholder { color: var(--text-secondary); opacity: 0.75; }
  .gs-kbd {
    font-size: 10px; font-weight: 700; color: var(--text-secondary);
    border: 1px solid rgba(128,128,128,0.28); border-radius: 5px;
    padding: 1px 5px; font-family: inherit; white-space: nowrap; flex-shrink: 0;
  }
  .gs-clear {
    display: flex; align-items: center; justify-content: center;
    width: 18px; height: 18px; flex-shrink: 0;
    border: none; border-radius: 50%; cursor: pointer; padding: 0;
    background: rgba(128,128,128,0.15); color: var(--text-secondary);
    transition: var(--transition);
  }
  .gs-clear:hover { background: rgba(128,128,128,0.3); color: var(--text-primary); }
  .gs-dropdown {
    position: absolute; top: calc(100% + 10px); left: 50%;
    width: min(520px, 92vw);
    transform: translateX(-50%);
    background: color-mix(in srgb, var(--bg) 93%, transparent);
    border: 1px solid color-mix(in srgb, var(--text-primary) 16%, transparent);
    border-radius: 20px;
    box-shadow: 0 24px 60px rgba(0,0,0,0.62), inset 0 1px 0 rgba(255,255,255,0.12);
    backdrop-filter: blur(36px) saturate(180%);
    -webkit-backdrop-filter: blur(36px) saturate(180%);
    padding: 8px; z-index: 100001;
    overflow-y: auto; max-height: min(520px, 68vh);
    overscroll-behavior: contain;
    animation: gsDropIn 0.18s var(--spring);
  }
  @keyframes gsDropIn {
    from { opacity: 0; transform: translateX(-50%) translateY(-6px) scale(0.98); }
    to   { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
  }
  .gs-group + .gs-group { margin-top: 6px; }
  .gs-label {
    font-size: 10px; font-weight: 800; letter-spacing: 1px;
    text-transform: uppercase; color: var(--text-secondary);
    padding: 7px 12px 5px;
  }
  .gs-item {
    display: flex; align-items: center; gap: 10px; width: 100%;
    padding: 6px 10px; border-radius: 12px; cursor: pointer;
    border: none; background: transparent; color: inherit; text-align: left;
    font-family: var(--font);
    transition: background 0.1s ease, box-shadow 0.1s ease;
  }
  .gs-item:hover,
  .gs-item[data-active="true"] { background: rgba(128,128,128,0.1); }
  .gs-item[data-active="true"] { box-shadow: inset 2px 0 0 var(--accent); }
  .gs-thumb {
    width: 36px; height: 36px; border-radius: 6px; overflow: hidden;
    flex-shrink: 0; background: var(--bg);
    display: flex; align-items: center; justify-content: center;
    color: var(--text-secondary);
  }
  .gs-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .gs-item-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.gs-item-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gs-item-sub {
  font-size: 11.5px;
  color: var(--text-secondary);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
  .gs-empty {
    padding: 18px 12px; text-align: center; font-size: 12.5px; color: var(--text-secondary);
  }
  .gs-footer {
    display: flex; align-items: center; gap: 8px; width: 100%;
    margin-top: 3px; padding: 9px 12px; cursor: pointer;
    border: none; background: transparent; border-radius: 10px;
    color: var(--accent); font-size: 11.5px; font-weight: 700; font-family: var(--font);
    transition: background 0.1s ease;
  }
  .gs-footer:hover { background: rgba(128,128,128,0.08); }
  .gs-footer svg { flex-shrink: 0; }

  /* ============================================================
     MINI PLAYER MODE
     Sleek always-on-top corner bar (368x116 compact, 368x186 with
     live lyrics). Background is draggable; controls opt out cleanly.
     ============================================================ */
  .mini-player {
    position: fixed; inset: 0; z-index: 9999;
    background: var(--bg);
    border: 1px solid rgba(255,255,255,0.14);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 16px 40px rgba(0,0,0,0.6);
    display: flex; flex-direction: column; justify-content: space-between;
    padding: 12px 14px 16px; gap: 10px;
    overflow: hidden; user-select: none;
  }
  .mini-bg-blur {
    position: absolute; inset: -24px;
    background-size: cover; background-position: center;
    filter: blur(28px) saturate(140%);
    opacity: 0.42; pointer-events: none; z-index: 0;
    transition: opacity 0.25s ease;
  }
  .mini-player.show .mini-bg-blur { opacity: 0.56; }
  .mini-bg-scrim {
    position: absolute; inset: 0;
    background: linear-gradient(155deg, rgba(12,12,16,0.78), rgba(7,7,10,0.94));
    pointer-events: none; z-index: 1;
  }

  .mini-main, .mini-bar, .mini-lyrics-box, .mini-scrub {
    position: relative; z-index: 2;
  }

  .mini-main {
    display: flex; align-items: center; gap: 12px;
    height: 48px; flex-shrink: 0; min-width: 0;
    -webkit-app-region: drag; cursor: grab;
    transition: gap 0.22s var(--spring-soft);
  }
  .mini-main:active { cursor: grabbing; }
  .mini-player.blend:not(.show):not(.has-lyrics) {
    gap: 0;
  }
  .mini-player.blend:not(.show):not(.has-lyrics) .mini-main {
    flex: 1; height: auto; gap: 14px;
  }

  .mini-art {
    -webkit-app-region: no-drag; cursor: pointer;
    width: 48px; height: 48px; border-radius: 10px; overflow: hidden;
    flex-shrink: 0; position: relative;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.16);
    box-shadow: 0 4px 14px rgba(0,0,0,0.4);
    transition: width 0.24s var(--spring-soft), height 0.24s var(--spring-soft), border-radius 0.24s ease, transform 0.16s ease;
  }
  .mini-player.blend:not(.show):not(.has-lyrics) .mini-art {
    width: 78px; height: 78px; border-radius: 12px;
  }
  .mini-art:hover { transform: scale(1.04); }
  .mini-art img { width: 100%; height: 100%; object-fit: cover; object-position: center; display: block; }
  .mini-no-cover {
    width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
    color: rgba(255,255,255,0.6);
  }
  .mini-eq {
    position: absolute; right: 3px; bottom: 3px;
    display: flex; align-items: flex-end; gap: 2px; height: 10px;
    background: rgba(0,0,0,0.68); padding: 2px 3px; border-radius: 4px;
  }
  .mini-eq span { width: 2px; background: var(--accent); border-radius: 1px; animation: eqPulse 0.9s ease-in-out infinite; }
  .mini-eq span:nth-child(1) { height: 50%; }
  .mini-eq span:nth-child(2) { height: 100%; animation-delay: 0.2s; }
  .mini-eq span:nth-child(3) { height: 70%; animation-delay: 0.4s; }
  .mini-loading-dot {
    position: absolute; right: 4px; bottom: 4px; width: 7px; height: 7px;
    border-radius: 50%; background: var(--accent);
    animation: loadingPulse 0.8s ease-in-out infinite;
    box-shadow: 0 0 8px rgba(0,0,0,0.6);
  }

  .mini-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; }
  .mini-title {
    font-size: 14.5px; font-weight: 800; color: #fff; letter-spacing: -0.2px;
    line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    transition: font-size 0.22s var(--spring-soft);
  }
  .mini-artist {
    font-size: 12px; font-weight: 600; color: rgba(255,255,255,0.68);
    line-height: 1.25; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    transition: font-size 0.22s var(--spring-soft), margin-top 0.22s ease;
  }
  .mini-player.blend:not(.show):not(.has-lyrics) .mini-title {
    font-size: 17px;
    white-space: normal;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
  }
  .mini-player.blend:not(.show):not(.has-lyrics) .mini-artist {
    font-size: 13.5px; margin-top: 4px;
  }

  .mini-bar {
    display: flex; align-items: center; justify-content: space-between;
    height: 30px; flex-shrink: 0; overflow: hidden;
    transition: height 0.22s var(--spring-soft), opacity 0.18s ease, transform 0.22s var(--spring-soft);
  }
  .mini-player.blend:not(.show) .mini-bar {
    height: 0;
    opacity: 0;
    transform: translateY(6px);
    pointer-events: none;
  }
  .mini-utility-row {
    -webkit-app-region: no-drag;
    display: flex; align-items: center; gap: 5px;
    opacity: 0.88; transition: opacity 0.18s ease;
  }
  .mini-player.show .mini-utility-row { opacity: 1; }
  .mini-chip {
    width: 24px; height: 24px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.1);
    background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.82);
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; padding: 0; transition: var(--transition);
  }
  .mini-chip:hover { background: rgba(255,255,255,0.22); color: #fff; }
  .mini-chip[data-active="true"] {
    background: color-mix(in srgb, var(--accent) 26%, rgba(255,255,255,0.1));
    border-color: color-mix(in srgb, var(--accent) 60%, transparent);
    color: var(--accent);
  }

  .mini-transport {
    -webkit-app-region: no-drag;
    display: flex; align-items: center; gap: 8px;
  }
  .mini-btn {
    -webkit-app-region: no-drag;
    width: 26px; height: 26px; border-radius: 50%;
    background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.08);
    color: #fff; display: flex; align-items: center; justify-content: center;
    cursor: pointer; padding: 0; flex-shrink: 0;
    transition: background 0.15s ease, transform 0.15s ease, filter 0.15s ease;
  }
  .mini-btn:hover { background: rgba(255,255,255,0.22); transform: scale(1.07); }
  .mini-btn:active { transform: scale(0.93); }
  .mini-play {
    width: 28px; height: 28px;
    background: var(--accent); color: var(--bg); border-color: transparent;
    box-shadow: 0 3px 10px rgba(0,0,0,0.4);
  }
  .mini-play:hover { background: var(--accent); filter: brightness(1.14); }

  .mini-volwrap { display: flex; align-items: center; -webkit-app-region: no-drag; position: relative; }
  .mini-volslider {
    width: 0; margin-right: 0; overflow: hidden;
    opacity: 0; pointer-events: none;
    transition: width 0.2s ease, opacity 0.18s ease, margin-right 0.2s ease;
  }
  .mini-volslider.open { width: 68px; margin-right: 5px; opacity: 1; pointer-events: auto; }
  .mini-volslider input[type='range'] {
    display: block; width: 100%; height: 4px; border-radius: 2px;
  }

  .mini-lyrics-box {
    flex: 1; min-height: 0;
    display: flex; flex-direction: column; justify-content: center; gap: 5px;
    padding: 10px 12px; border-radius: 10px;
    background: rgba(255,255,255,0.07);
    border: 1px solid rgba(255,255,255,0.1);
    overflow: hidden;
  }
  .mini-lyric-active {
    font-size: 13.5px; font-weight: 800; color: #fff;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
    overflow: hidden; line-height: 1.35;
    transition: font-size 0.2s ease;
  }
  .mini-lyric-next {
    font-size: 11.5px; font-weight: 600; color: rgba(255,255,255,0.58);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    line-height: 1.3;
  }
  .mini-player.blend.has-lyrics:not(.show) .mini-lyric-active {
    font-size: 14.5px;
    -webkit-line-clamp: 3;
  }
  .mini-player.blend.has-lyrics:not(.show) .mini-lyric-next {
    font-size: 12px;
  }
  .mini-lyric-empty {
    font-size: 11.5px; font-weight: 600; color: rgba(255,255,255,0.55);
    text-align: center;
  }

  .mini-scrub {
    position: absolute; left: 0; right: 0; bottom: 0; height: 8px;
    display: flex; align-items: flex-end; cursor: pointer;
    -webkit-app-region: no-drag;
  }
  .mini-scrub::before {
    content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 3px;
    background: rgba(255,255,255,0.18); transition: height 0.15s ease;
  }
  .mini-scrub:hover::before { height: 5px; }
  .mini-scrub-fill {
    position: relative; width: 100%; height: 3px;
    background: var(--accent); transform-origin: left;
    transition: height 0.15s ease;
  }
  .mini-scrub:hover .mini-scrub-fill { height: 5px; }

  /* ============================================================
     MOTION SYSTEM — consistent, compositor-safe animation.
     • Every page slides+fades in on switch (.view-fade replays because
       each view root has a React key and remounts).
     • Every clickable control dips slightly while pressed (:active).
     • Transform/opacity only — never layout properties or filters.
     ============================================================ */
  @keyframes viewIn {
    from { opacity: 0; transform: translateY(4px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .view-fade { animation: viewIn 0.15s cubic-bezier(0.22, 1, 0.36, 1); }
  .context-menu, .pl-options-menu { animation: popIn 0.18s var(--spring); }
[data-compact-rows="true"] .track-row { padding-top: 5px; padding-bottom: 5px; min-height: 44px; }
[data-compact-rows="true"] .track-row .track-art { width: 34px; height: 34px; }
  .switch-knob { transition: transform 0.28s var(--spring), width 0.16s ease, background 0.2s ease; }

  /* Crisp tactile press feedback. Small controls dip cleanly on press with fast 75ms
     attack and spring release; list rows & cards dip subtly. */
  .btn:active, .btn-ghost:active, .btn-plain:active, .btn-primary:active,
  .ws-tab:active, .dock-pill:active, .rail-btn:active, .rail-collapse-btn:active,
  .rail-fab:active, .settings-nav-btn:active, .gs-item:active,
  .pl-opt-chip:active, .modal-list-item:active, .theme-card:active,
  .sp-btn-lyrics:active {
    transition-duration: 75ms;
    transform: scale(0.95);
  }
  .icon-btn:active, .ws-tab-add:active, .ws-dock-chip:active, .ws-dock-toggle:active,
  .gs-clear:active, .sp-btn-icon:active, .album-card-play:active,
  .card-x:active, .pl-card-x:active {
    transition-duration: 75ms;
    transform: scale(0.91);
  }
  .tile-row:active, .track-row:active, .pl-track-row:active, .add-grid:active,
  .queue-card:active, .tile-album:active, .tile-artist:active, .tile-most-cell:active {
    transition-duration: 75ms;
    transform: scale(0.985);
  }

  /* Keyboard focus ring — only shows for keyboard navigation, never mouse. */
  button:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--accent) 70%, transparent);
    outline-offset: 2px;
  }
  .field:focus-visible { outline: none; }

  /* OS-level reduced motion (Windows "animation effects" off): everything
     calms down instantly, including the fluid background and the EQ bars. */
  @keyframes skeletonShimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
  .skeleton-box {
    background: linear-gradient(
      90deg,
      color-mix(in srgb, var(--text-primary) 6%, transparent) 25%,
      color-mix(in srgb, var(--text-primary) 13%, transparent) 50%,
      color-mix(in srgb, var(--text-primary) 6%, transparent) 75%
    );
    background-size: 200% 100%;
    animation: skeletonShimmer 1.45s ease-in-out infinite;
    border-radius: 8px;
  }
  .skeleton-line { height: 12px; border-radius: 999px; }
  .skeleton-line.sm { height: 10px; }
  .skeleton-line.lg { height: 15px; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }

  /* ============================================================
     GLASS FALLBACKS & ACCESSIBILITY — must stay LAST in this
     stylesheet so they win the cascade over every glass surface.
     1) Without compositor backdrop-filter support (never expected
        in Electron, but cheap insurance for custom themes/forks)
        every glass surface falls back to its opaque theme surface.
     2) prefers-reduced-transparency (e.g. Windows "transparency
        effects" turned off in OS settings) restores the same opaque
        surfaces — text contrast always beats the effect.
     The home tiles are tint-only and don't depend on backdrop-filter,
     so they stay translucent either way (solid app bg sits behind
     them when the fluid background is off).
     ============================================================ */
  @supports not (backdrop-filter: blur(2px)) {
    .title-bar, .spotify-player, .modal, .gs-dropdown, .pl-options-menu,
    .context-menu, .sp-scrub-tooltip, .ws-tabbar, .dock-panel, .dl-queue-widget,
    .app-shell:has(.fluid-bg-container, .theme-bg-image) .rail {
      backdrop-filter: none; -webkit-backdrop-filter: none;
    }
    .title-bar, .spotify-player, .ws-tabbar, .dock-panel,
    .app-shell:has(.fluid-bg-container, .theme-bg-image) .rail { background: var(--sidebar-bg); }
    .modal { background: var(--bg); }
    .gs-dropdown, .pl-options-menu, .context-menu, .sp-scrub-tooltip, .dl-queue-widget { background: var(--card-bg); }
  }
  @media (prefers-reduced-transparency: reduce) {
    .title-bar, .spotify-player, .modal, .gs-dropdown, .pl-options-menu,
    .context-menu, .sp-scrub-tooltip, .ws-tabbar, .dock-panel, .dl-queue-widget,
    .app-shell:has(.fluid-bg-container, .theme-bg-image) .rail {
      backdrop-filter: none; -webkit-backdrop-filter: none;
    }
    .title-bar, .spotify-player, .ws-tabbar, .dock-panel,
    .app-shell:has(.fluid-bg-container, .theme-bg-image) .rail { background: var(--sidebar-bg); }
    .modal { background: var(--bg); }
    .gs-dropdown, .pl-options-menu, .context-menu, .sp-scrub-tooltip, .dl-queue-widget { background: var(--card-bg); }
  }

  /* Discover & Download view */
  .discover-header {
    display: flex; flex-direction: column; gap: 12px; margin-bottom: 18px;
    padding: 18px 20px; border-radius: 8px; position: relative; z-index: 2;
    background: radial-gradient(circle at top left, color-mix(in srgb, var(--accent) 9%, transparent), var(--glass-bg));
    border: 1px solid var(--glass-edge); box-shadow: inset 0 1px 0 var(--glass-sheen);
  }
  .discover-title-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .discover-count-pill { font-size: 12px; font-weight: 700; color: var(--text-secondary); background: var(--glass-bg); border: 1px solid var(--glass-edge); padding: 4px 10px; border-radius: 999px; font-variant-numeric: tabular-nums; }
  .discover-search-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .discover-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .discover-sources { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .discover-sources .btn { background: var(--glass-bg); border: 1px solid var(--glass-edge); color: var(--text-secondary); }
  .discover-sources .btn[data-active="true"] { background: color-mix(in srgb, var(--accent) 18%, transparent); color: var(--accent); border-color: var(--accent); }
  .discover-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 14px; }
  .discover-card { background: var(--glass-bg); border: 1px solid var(--glass-edge); border-radius: 18px; padding: 10px; display: flex; flex-direction: column; gap: 10px; transition: var(--transition); box-shadow: inset 0 1px 0 var(--glass-sheen); contain: layout style; }
  .discover-card:hover { transform: translateY(-3px); border-color: var(--accent); }
  .discover-art { width: 100%; aspect-ratio: 1 / 1; border-radius: 8px; overflow: hidden; background: rgba(128,128,128,0.14); display: flex; align-items: center; justify-content: center; color: var(--text-secondary); position: relative; }
  .discover-art img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .discover-owned-pill { position: absolute; top: 8px; right: 8px; width: 22px; height: 22px; border-radius: 50%; background: var(--accent); color: var(--bg); display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.45); }
  .discover-meta { min-width: 0; }
  .discover-title { font-size: 14px; font-weight: 700; line-height: 1.3; color: var(--text-primary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .discover-artist { font-size: 12.5px; color: var(--text-secondary); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .discover-progress-track { width: 100%; height: 4px; border-radius: 999px; background: rgba(128,128,128,0.2); overflow: hidden; }
  .discover-progress-fill { height: 100%; background: var(--accent); border-radius: 999px; transition: width 0.2s ease; }
  .discover-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 2px; }
  .discover-badge { font-size: 11px; color: var(--text-secondary); background: rgba(128,128,128,0.14); padding: 3px 8px; border-radius: 999px; max-width: 104px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .discover-list { display: flex; flex-direction: column; gap: 8px; }
  .discover-row { display: flex; align-items: center; gap: 14px; padding: 8px 12px; border-radius: 14px; background: var(--glass-bg); border: 1px solid var(--glass-edge); transition: var(--transition); }
  .discover-row:hover { border-color: var(--accent); }
  .discover-row-art { width: 46px; height: 46px; border-radius: 6px; overflow: hidden; background: rgba(128,128,128,0.14); flex-shrink: 0; display: flex; align-items: center; justify-content: center; color: var(--text-secondary); }
  .discover-row-art img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .discover-row-main { flex: 1; min-width: 0; }
  .discover-row-title { font-size: 14px; font-weight: 700; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .discover-row-sub { font-size: 12.5px; color: var(--text-secondary); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .discover-empty { padding: 32px 20px; text-align: center; color: var(--text-secondary); font-size: 13.5px; background: var(--glass-bg); border: 1px solid var(--glass-edge); border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .discover-pl-hero { display: flex; align-items: center; gap: 20px; padding: 8px; border-radius: 8px; background: var(--glass-bg); border: 1px solid var(--glass-edge); margin-bottom: 16px; flex-wrap: wrap; }
  .discover-pl-cover { width: 120px; height: 120px; border-radius: 4px; overflow: hidden; flex-shrink: 0; background: rgba(128,128,128,0.14); display: flex; align-items: center; justify-content: center; color: var(--text-secondary); }
  .discover-pl-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }

  /* Workspace column, browser-style tabs & snappable right dock */
  .workspace-col { flex: 1; min-width: 0; display: flex; flex-direction: column; height: 100%; gap: var(--frame-gap, 8px); overflow: hidden; position: relative; z-index: 10; }
  .workspace-split { flex: 1; min-height: 0; display: flex; gap: var(--frame-gap, 8px); overflow: hidden; position: relative; }

  .ws-tabbar {
    height: 38px; flex-shrink: 0; display: flex; align-items: center; justify-content: space-between;
    gap: 10px; padding: 0 8px; background: var(--surface-rail);
    border: 1px solid var(--hairline); border-radius: 18px;
  }
  .app-shell:has(.fluid-bg-container, .theme-bg-image) .ws-tabbar {
    background: color-mix(in srgb, var(--surface-rail) 78%, transparent);
    backdrop-filter: blur(var(--glass-blur)) saturate(140%);
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(140%);
  }
  .ws-tabs-scroll {
    display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0; overflow-x: auto; scrollbar-width: none;
    -webkit-mask-image: linear-gradient(to right, #000 0%, #000 calc(100% - 18px), transparent 100%);
    mask-image: linear-gradient(to right, #000 0%, #000 calc(100% - 18px), transparent 100%);
  }
  .ws-tabs-scroll::-webkit-scrollbar { display: none; }
  .ws-tab {
    display: inline-flex; align-items: center; gap: 7px; max-width: 180px; min-width: 84px;
    height: 28px; padding: 0 10px; border-radius: 13px; cursor: pointer;
    font-size: 12px; font-weight: 700; color: var(--text-secondary);
    background: transparent; border: 1px solid transparent; transition: var(--transition);
    user-select: none; flex-shrink: 0; animation: tabIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  }
  @keyframes tabIn {
    from { opacity: 0; transform: translateY(3px) scale(0.96); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .ws-tab:hover { background: rgba(128,128,128,0.12); color: var(--text-primary); }
  .ws-tab[data-active="true"] {
    background: var(--glass-bg-strong); color: var(--text-primary);
    border-color: var(--hairline); box-shadow: inset 0 1px 0 var(--glass-sheen);
  }
  .ws-tab[data-active="true"] .ws-tab-ico { color: var(--art-accent, var(--accent)); }
  .ws-tab-ico { display: inline-flex; align-items: center; flex-shrink: 0; }
  .ws-tab-lbl { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ws-tab-close {
    width: 16px; height: 16px; border-radius: 50%; border: none; background: transparent;
    color: var(--text-secondary); display: inline-flex; align-items: center; justify-content: center;
    cursor: pointer; opacity: 0; transition: var(--transition); padding: 0; flex-shrink: 0;
  }
  .ws-tab:hover .ws-tab-close, .ws-tab[data-active="true"] .ws-tab-close { opacity: 0.75; }
  .ws-tab-close:hover { opacity: 1 !important; background: rgba(128,128,128,0.22); color: var(--text-primary); }
  .ws-tab-add {
    width: 26px; height: 26px; border-radius: 8px; border: none; background: transparent;
    color: var(--text-secondary); display: inline-flex; align-items: center; justify-content: center;
    cursor: pointer; transition: var(--transition); flex-shrink: 0;
  }
  .ws-tab-add:hover { background: rgba(128,128,128,0.14); color: var(--text-primary); }

  .ws-dock-right { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .ws-dock-shortcuts {
    position: relative;
    isolation: isolate;
    display: flex; align-items: center; gap: 2px; padding: 2px;
    border-radius: 9px;
    background: color-mix(in srgb, var(--card-bg) 52%, transparent);
    border: 1px solid var(--hairline);
    flex-shrink: 0;
  }
  .ws-dock-indicator {
    position: absolute; top: 0; left: 0; z-index: 0;
    border-radius: 7px;
    background: color-mix(in srgb, var(--art-accent, var(--accent)) 18%, transparent);
    border: 1px solid color-mix(in srgb, var(--art-accent, var(--accent)) 38%, transparent);
    pointer-events: none;
    opacity: 0;
    transition:
      transform 0.32s cubic-bezier(0.22, 1.32, 0.36, 1),
      width 0.32s cubic-bezier(0.22, 1.32, 0.36, 1),
      height 0.26s cubic-bezier(0.22, 1, 0.36, 1),
      opacity 0.16s ease;
    will-change: transform, width;
  }
  .ws-dock-chip {
    position: relative; z-index: 1;
    display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 24px;
    border-radius: 7px; border: 1px solid transparent; background: transparent;
    color: var(--text-secondary); cursor: pointer;
    font-family: var(--font); transition: color 0.16s ease, background 0.16s ease, transform 0.16s cubic-bezier(0.22, 1.4, 0.36, 1);
  }
  .ws-dock-chip:hover:not([data-active="true"]) { color: var(--text-primary); background: rgba(128,128,128,0.14); }
  .ws-dock-chip:active { transform: scale(0.92); }
  .ws-dock-chip[data-active="true"] {
    background: transparent;
    color: var(--art-accent, var(--accent)); border-color: transparent;
  }
  .ws-dock-shortcuts:not(:has(> .ws-dock-indicator)) .ws-dock-chip[data-active="true"] {
    background: color-mix(in srgb, var(--art-accent, var(--accent)) 18%, transparent);
    border-color: color-mix(in srgb, var(--art-accent, var(--accent)) 38%, transparent);
  }
  .ws-dock-toggle {
    width: 28px; height: 28px; border-radius: 8px; border: 1px solid transparent; background: transparent;
    color: var(--text-secondary); display: inline-flex; align-items: center; justify-content: center;
    cursor: pointer; transition: var(--transition);
  }
  .ws-dock-toggle:hover { background: rgba(128,128,128,0.14); color: var(--text-primary); border-color: var(--hairline); }

  /* Expanded Left Sidebar Quick Playlists */
  .rail-playlists {
    flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column;
    border-top: 1px solid rgba(128,128,128,0.14); padding-top: 10px; margin-top: 6px;
  }
  .rail-pl-head {
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 6px 6px; font-size: 10.5px; font-weight: 800; letter-spacing: 0.7px;
    text-transform: uppercase; color: var(--text-secondary);
  }
  .rail-pl-list {
    flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; padding-right: 2px; padding-bottom: 12px;
    -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 calc(100% - 18px), transparent 100%);
    mask-image: linear-gradient(to bottom, #000 0%, #000 calc(100% - 18px), transparent 100%);
  }
  .rail-pl-item {
    display: flex; align-items: center; gap: 9px; width: 100%; padding: 6px 8px;
    border: none; border-radius: 9px; background: transparent; color: var(--text-secondary);
    cursor: pointer; font-family: var(--font); text-align: left; transition: var(--transition);
  }
  .rail-pl-item:hover { background: rgba(128,128,128,0.12); color: var(--text-primary); }
  .rail-pl-item[data-active="true"] { background: var(--glass-bg-strong); color: var(--text-primary); font-weight: 700; }
  .rail-pl-swatch {
    width: 24px; height: 24px; border-radius: 6px; overflow: hidden; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center; position: relative;
  }
  .rail-pl-swatch img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .rail-pl-name { font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; flex: 1; }

  /* Snappable Right Dock Panel */
  .dock-panel {
    flex-shrink: 0; height: 100%; display: flex; flex-direction: column; position: relative;
    background: var(--surface-rail); border: 1px solid var(--hairline); border-radius: 18px;
    padding-bottom: 0; overflow: hidden; transition: width 0.22s cubic-bezier(0.16, 1, 0.3, 1);
    box-shadow: inset 0 1px 0 var(--glass-sheen), 0 6px 20px rgba(0,0,0,0.16);
    animation: dockSlideIn 0.24s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .app-shell:has(.fluid-bg-container, .theme-bg-image) .dock-panel {
    background: color-mix(in srgb, var(--surface-rail) 78%, transparent);
    backdrop-filter: blur(var(--glass-blur)) saturate(140%);
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(140%);
  }
  @keyframes dockSlideIn {
    from { opacity: 0; transform: translateX(16px); }
    to { opacity: 1; transform: translateX(0); }
  }
  .dock-panel.dock-resizing { transition: none; }
  .dock-resizer { position: absolute; top: 0; left: -5px; bottom: 0; width: 10px; cursor: ew-resize; z-index: 30; touch-action: none; }
  .dock-resizer::after { content: ''; position: absolute; top: 0; bottom: 0; left: 4px; width: 2px; background: transparent; transition: background 0.15s ease; }
  .dock-resizer:hover::after, .dock-panel.dock-resizing .dock-resizer::after { background: var(--accent); opacity: 0.6; }

  .dock-header {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 10px 14px; border-bottom: 1px solid var(--glass-edge); flex-shrink: 0;
  }
  .dock-panel-title { font-size: 13px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.1px; }
  .dock-lyrics-preview {
    --lp-color: var(--album-color, var(--accent));
    position: relative; overflow: hidden; flex-shrink: 0;
    height: 112px; width: 100%;
    background: linear-gradient(145deg, color-mix(in srgb, var(--lp-color) 42%, #111), color-mix(in srgb, var(--lp-color) 18%, #0a0a0e));
    border: 1px solid color-mix(in srgb, var(--lp-color) 45%, rgba(255,255,255,0.14)); border-radius: 8px;
    padding: 14px 16px; text-align: left; cursor: pointer; font-family: var(--font);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.2), 0 10px 26px rgba(0,0,0,0.28);
    transition: border-color 0.25s ease, transform 0.22s ease, background 0.5s ease;
    display: flex; flex-direction: column; justify-content: space-between; gap: 6px;
  }
  .dock-lyrics-preview:hover { border-color: var(--lp-color); transform: translateY(-2px); }
  .dock-lyrics-preview-bg {
    position: absolute; inset: -24px;
    background-size: cover; background-position: center;
    filter: blur(22px) saturate(165%);
    opacity: 0.34; pointer-events: none; z-index: 0;
    animation: dockLyricsBgDrift 12s ease-in-out infinite alternate;
  }
  @keyframes dockLyricsBgDrift {
    from { transform: scale(1.06) translate3d(-4%, -2%, 0); }
    to   { transform: scale(1.14) translate3d(4%, 3%, 0); }
  }
  .dock-lyrics-preview-lbl, .dock-lyrics-preview-lines { position: relative; z-index: 1; }
  .dock-lyrics-preview-lbl { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.7px; color: rgba(255,255,255,0.72); flex-shrink: 0; }
  .dock-lyrics-preview-lines {
    display: flex; flex-direction: column; gap: 3px; min-height: 0; flex: 1; justify-content: center;
    animation: dockLyricLineIn 0.32s cubic-bezier(0.16, 1, 0.3, 1);
  }
  @keyframes dockLyricLineIn {
    from { opacity: 0; transform: translateY(7px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .dock-lyrics-preview-line {
    font-size: 13.5px; font-weight: 800; color: #fff; line-height: 1.3;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .dock-lyrics-preview-next {
    font-size: 11.5px; font-weight: 600; color: rgba(255,255,255,0.68); line-height: 1.25;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .dock-head-actions { display: flex; align-items: center; gap: 4px; }

  .dock-body {
    flex: 1; min-height: 0; overflow-y: auto; padding: 10px 10px 24px; display: flex; flex-direction: column; gap: 12px; animation: dockBodyIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 10px, #000 calc(100% - 20px), transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0, #000 10px, #000 calc(100% - 20px), transparent 100%);
  }
  @keyframes dockBodyIn {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .dock-subhead { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .dock-subhead-title { font-size: 14px; font-weight: 800; color: var(--text-primary); }
  .dock-subhead-meta { font-size: 11.5px; color: var(--text-secondary); margin-top: 1px; }
  .dock-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: var(--text-secondary); font-size: 13px; text-align: center; padding: 24px 12px; }

  .dock-np-cover {
    width: 100%; aspect-ratio: 1 / 1; border-radius: 8px; overflow: hidden;
    background: rgba(128,128,128,0.14); display: flex; align-items: center; justify-content: center;
    color: var(--text-secondary); position: relative; cursor: pointer;
    box-shadow: 0 8px 24px rgba(0,0,0,0.32);
  }
  .dock-np-cover img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1); }
  .dock-np-cover:hover img { transform: scale(1.03); }
  .dock-np-expand {
    position: absolute; top: 10px; right: 10px; width: 28px; height: 28px; border-radius: 50%;
    border: none; background: rgba(0,0,0,0.55); color: #fff; display: flex; align-items: center;
    justify-content: center; cursor: pointer; opacity: 0; transition: var(--transition);
  }
  .dock-np-cover:hover .dock-np-expand { opacity: 1; }
  .dock-np-info { display: flex; align-items: flex-start; gap: 10px; }
  .dock-np-title { font-size: 16px; font-weight: 800; color: var(--text-primary); line-height: 1.25; }
  .dock-np-artist { font-size: 13px; color: var(--text-secondary); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dock-np-album { font-size: 11.5px; color: var(--text-secondary); opacity: 0.75; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dock-np-vis { display: flex; justify-content: center; padding: 4px 0; }
  .dock-np-actions { display: flex; align-items: center; gap: 8px; }

  .dock-list { display: flex; flex-direction: column; gap: 4px; }
  .dock-track-row {
    display: flex; align-items: center; gap: 10px; padding: 4px 8px; border-radius: 8px;
    cursor: pointer; transition: var(--transition); border: 1px solid transparent;
  }
  .dock-track-row:hover { background: rgba(128,128,128,0.1); }
  .dock-track-row[data-active="true"] {
    background: color-mix(in srgb, var(--art-accent, var(--accent)) 14%, transparent);
    border-color: color-mix(in srgb, var(--art-accent, var(--accent)) 35%, transparent);
  }
  .dock-track-art { width: 38px; height: 38px; border-radius: 4px; overflow: hidden; background: rgba(128,128,128,0.14); flex-shrink: 0; display: flex; align-items: center; justify-content: center; color: var(--text-secondary); }
  .dock-track-art img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .dock-track-info { flex: 1; min-width: 0; }
  .dock-now-tag { font-size: 9.5px; font-weight: 800; letter-spacing: 0.6px; color: var(--art-accent, var(--accent)); margin-bottom: 1px; }
  .dock-track-title { font-size: 12.5px; font-weight: 700; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dock-track-sub { font-size: 11.5px; color: color-mix(in srgb, var(--text-secondary) 88%, var(--text-primary)); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dock-track-rm { opacity: 0; transition: var(--transition); }
  .dock-track-row:hover .dock-track-rm { opacity: 1; }

  .dock-lyrics-list {
    display: flex; flex-direction: column; padding: 6px 4px 24px; overflow-x: hidden;
  }
  .dock-lyrics-list .lyric-line {
    border-radius: 8px;
    transition: transform 0.55s cubic-bezier(0.22,1,0.36,1), opacity 0.55s ease, color 0.55s ease, background 0.2s ease;
  }
  .dock-lyrics-list .lyric-line:hover {
    opacity: 0.95 !important; filter: none !important; background: rgba(128,128,128,0.08);
  }
  .dock-lyrics-list .lyric-line[data-active="true"] {
    color: var(--accent) !important;
  }

  @media (max-width: 960px) {
    .ws-dock-chip span { display: none; }
  }
  @media (max-width: 820px) {
    .dock-panel { display: none; }
  }

  .add-online-card {
    width: 100%; display: flex; align-items: center; gap: 14px; padding: 14px 16px;
    border-radius: 12px; border: 1px solid var(--glass-edge); background: var(--glass-bg);
    cursor: pointer; font-family: var(--font); margin-bottom: 14px; transition: var(--transition);
  }
  .add-online-card:hover { border-color: var(--accent); transform: translateY(-1px); }
  .add-online-ico {
    width: 38px; height: 38px; border-radius: 10px; flex-shrink: 0;
    background: color-mix(in srgb, var(--accent) 18%, transparent); color: var(--accent);
    display: flex; align-items: center; justify-content: center;
  }

  .empty-hero-card {
    margin: 24px auto 0; max-width: 520px; padding: 36px 28px; border-radius: 20px;
    text-align: center; background: radial-gradient(circle at top, color-mix(in srgb, var(--accent) 10%, transparent), var(--glass-bg));
    border: 1px solid var(--glass-edge); box-shadow: inset 0 1px 0 var(--glass-sheen);
    display: flex; flex-direction: column; align-items: center; gap: 10px;
    animation: dockBodyIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .empty-hero-ico {
    width: 56px; height: 56px; border-radius: 50%; margin-bottom: 4px;
    background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--accent);
    border: 1px solid color-mix(in srgb, var(--accent) 32%, transparent);
    display: flex; align-items: center; justify-content: center;
  }

  .dl-queue-widget {
    position: fixed; right: 16px; bottom: 94px; width: 310px; z-index: 60;
    background: color-mix(in srgb, var(--card-bg) 62%, transparent);
    border: 1px solid color-mix(in srgb, var(--text-primary) 22%, transparent); border-radius: 18px;
    box-shadow: var(--glass-rim), 0 20px 50px rgba(0,0,0,0.48);
    backdrop-filter: blur(var(--glass-blur)) saturate(180%);
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
    overflow: hidden; animation: dockBodyIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .dl-queue-head {
    display: flex; align-items: center; justify-content: space-between;
    padding: 9px 12px; font-size: 12px; font-weight: 800; color: var(--text-primary);
    border-bottom: 1px solid var(--glass-edge);
  }
  .dl-queue-list { max-height: 210px; overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 6px; }
  .dl-queue-item {
    display: flex; align-items: center; gap: 9px; padding: 5px 8px; border-radius: 10px;
    background: rgba(128,128,128,0.08);
  }
  .dl-queue-thumb {
    width: 32px; height: 32px; border-radius: 5px; overflow: hidden; flex-shrink: 0;
    background: rgba(128,128,128,0.16); display: flex; align-items: center; justify-content: center;
    color: var(--text-secondary);
  }
  .dl-queue-thumb img { width: 100%; height: 100%; object-fit: cover; object-position: center; display: block; }

  /* ───────────────────────────────────────────────────────────────────────────
     Responsive layer — small windows & high UI zoom.
     UI zoom uses webFrame.setZoomFactor, so these viewport breakpoints react to
     zoom too (150% zoom on a 1280px window behaves like an ~850px window).
     Order matters: these come last so they win over the base rules above.
     ─────────────────────────────────────────────────────────────────────────── */

  /* Dock becomes a slide-over panel instead of squeezing the main content on narrow/zoomed windows. */
  @media (max-width: 960px) {
    .dock-panel {
      position: absolute; top: 0; right: 0; bottom: 0; z-index: 40;
      width: min(340px, 88%) !important;
      background: color-mix(in srgb, var(--bg) 94%, var(--card-bg));
      box-shadow: inset 0 1px 0 var(--glass-sheen), -14px 0 40px rgba(0, 0, 0, 0.45);
    }
    .dock-resizer { display: none; }
  }
  @media (max-width: 1100px) {
    .home-greeting { font-size: clamp(22px, 3vw, 30px); }
  }
  @media (max-width: 820px) {
    .dock-panel { display: flex; }
  }

  /* Container-aware layouts: respond to the actual .content pane width so
     small windows, high UI zoom, and open side docks all stay balanced. */
  @container content (max-width: 720px) {
    .settings-layout { grid-template-columns: minmax(0, 1fr); gap: 12px; }
    .settings-nav {
      position: static; flex-direction: row; overflow-x: auto; padding: 5px; gap: 4px;
      scrollbar-width: none;
    }
    .settings-nav::-webkit-scrollbar { display: none; }
    .settings-nav-btn { width: auto; flex-shrink: 0; white-space: nowrap; padding: 7px 11px; }
    .settings-top-bar { gap: 10px; margin-bottom: 14px; }
    .settings-search-pill { max-width: none; flex: 1 1 200px; }
    .home-header { flex-wrap: wrap; gap: 10px; margin-bottom: 16px; }
    .home-header-actions { flex-wrap: wrap; gap: 8px; }
  }

  @container content (max-width: 620px) {
    .home-grid { grid-template-columns: 1fr; gap: 14px; }
    .tile-hero, .tile-stats, .tile-quick-mix, .tile-recent, .tile-new,
    .tile-most, .tile-albums, .tile-artists, .tile-pl {
      grid-column: span 1 !important;
      grid-row: auto !important;
    }
    .tile-new-grid, .tile-most-grid, .tile-albums-grid {
      grid-template-columns: repeat(auto-fill, minmax(126px, 1fr));
      gap: 12px;
    }
    .album-grid {
      grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
      gap: 12px;
    }
    .discover-grid {
      grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
      gap: 12px;
    }
  }

  @container content (max-width: 520px) {
    .settings-row { flex-direction: column; align-items: stretch; gap: 10px; }
    .settings-row .nice-slider-wrap { width: 100%; }
    .tile-hero { flex-direction: column; align-items: flex-start; gap: 14px; }
    .tile-hero-art { width: 92px; height: 92px; }
    .home-detail-hero { gap: 16px; }
    .home-detail-art { width: 104px; height: 104px; }
    .home-detail-title { font-size: clamp(20px, 5vw, 28px); }
  }

  /* Library / playlist tables: drop the lowest-value columns first,
     reacting both to narrow windows and narrow split-pane .content widths. */
  @media (max-width: 1000px) {
    .track-head-row, .track-row {
      grid-template-columns: 28px minmax(0, 2.4fr) minmax(0, 1.1fr) 48px 26px 26px;
      column-gap: 10px;
    }
    .track-head-row > :nth-child(4), .track-row > :nth-child(4) { display: none; }
    .pl-track-head, .pl-track-row { grid-template-columns: 26px minmax(0, 2.2fr) minmax(0, 1.4fr) 60px 32px; }
    .pl-track-head > :nth-child(4), .pl-track-row > :nth-child(4) { display: none; }
  }
  @container content (max-width: 820px) {
    .track-head-row, .track-row {
      grid-template-columns: 28px minmax(0, 2.4fr) minmax(0, 1.1fr) 48px 26px 26px;
      column-gap: 10px;
    }
    .track-head-row > :nth-child(4), .track-row > :nth-child(4) { display: none; }
    .pl-track-head, .pl-track-row { grid-template-columns: 26px minmax(0, 2.2fr) minmax(0, 1.4fr) 60px 32px; }
    .pl-track-head > :nth-child(4), .pl-track-row > :nth-child(4) { display: none; }
  }
  @container content (max-width: 560px) {
    .track-head-row, .track-row {
      grid-template-columns: minmax(0, 1fr) 44px 26px 26px;
      column-gap: 8px;
      padding-left: 10px;
      padding-right: 10px;
    }
    .track-head-row > :nth-child(1), .track-row > :nth-child(1),
    .track-head-row > :nth-child(3), .track-row > :nth-child(3) { display: none; }
    .pl-track-head, .pl-track-row { grid-template-columns: minmax(0, 1fr) 50px 28px; column-gap: 8px; }
    .pl-track-head > :nth-child(1), .pl-track-row > :nth-child(1),
    .pl-track-head > :nth-child(3), .pl-track-row > :nth-child(3) { display: none; }
  }

  /* Left rail locks to icon-only; settings nav turns into a horizontal strip. */
  @media (max-width: 900px) {
    .rail, .rail.rail-collapsed { width: 60px !important; }
    .rail-playlists, .rail-resizer { display: none; }
    .settings-layout { grid-template-columns: minmax(0, 1fr); gap: 10px; }
    .settings-nav {
      position: static; flex-direction: row; overflow-x: auto; padding: 6px;
      scrollbar-width: none;
    }
    .settings-nav::-webkit-scrollbar { display: none; }
    .settings-nav-btn { width: auto; flex-shrink: 0; white-space: nowrap; padding: 7px 11px; }
    .pl-hero { padding: 16px; gap: 16px; }
    .pl-hero-cover { width: 160px; height: 160px; }
  }

  /* Compact player bar: transport stays centered, secondary controls shrink. */
  @media (max-width: 800px) {
    .spotify-player { padding: 0 10px; }
    .sp-center { width: clamp(190px, 42vw, 460px); padding: 0 8px; }
    .sp-controls { gap: 6px; }
    .sp-btn-icon { padding: 5px; }
    .sp-info { max-width: 130px; }
    .sp-vol-group { display: none; }
    .sp-time { min-width: 30px; font-size: 11px; }
    .ws-tab { min-width: 64px; max-width: 130px; }
    .discover-grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  }

  @media (max-width: 640px) {
    .app-shell { padding: calc(var(--titlebar-h, 0px) + var(--frame-gap, 8px)) var(--frame-gap, 8px) calc(78px + var(--frame-gap, 8px)) var(--frame-gap, 8px); gap: var(--frame-gap, 8px); }
    .workspace-col, .workspace-split { gap: var(--frame-gap, 8px); }
    .spotify-player { grid-template-columns: minmax(0, 1fr) auto; height: 72px; }
    .sp-right { display: none; }
    .sp-info { max-width: 90px; }
    .sp-cover-wrap { width: 46px; height: 46px; }
    .sp-center { width: clamp(170px, 56vw, 360px); }
    .dl-queue-widget { right: 8px; bottom: 80px; width: min(310px, calc(100vw - 16px)); }
    .home-header-actions { width: 100%; }
    .modal-overlay { padding: 10px; }
    .modal { max-height: 94vh; }
    .modal div[style*="repeat(3, minmax(0, 1fr))"],
    .modal div[style*="repeat(3, 1fr)"] { grid-template-columns: minmax(0, 1fr) !important; }
    .modal div[style*="display: flex"][style*="gap: 24px"] { flex-wrap: wrap; }
    .onb-themes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .onb-body { padding: 20px 18px 16px; }
    .onb-foot { padding: 12px 18px 16px; }
  }

  /* Short windows (high zoom or small displays): trade height for content. */
  @media (max-height: 640px) {
    .app-shell { padding-bottom: 74px; }
    .spotify-player { height: 68px; }
    .sp-cover-wrap { width: 44px; height: 44px; }
    .sp-title { font-size: 13px; }
    .content { padding-top: 14px; padding-bottom: 16px; }
    .home-header { margin-bottom: 12px; }
    .dl-queue-widget { bottom: 76px; }
    .onb-body { min-height: 0; }
  }

  [data-window-hidden="true"] .fluid-orb,
  [data-window-hidden="true"] .fluid-wave,
  [data-window-hidden="true"] .fluid-prism,
  [data-window-hidden="true"] .fluid-nebula,
  [data-window-hidden="true"] .eq span,
  [data-window-hidden="true"] .mini-eq span {
    animation-play-state: paused !important;
  }

  /* ── Experimental 3D Tactile Buttons ── */
  .app-shell[data-3d-buttons="true"] :is(
    .btn, .btn-primary, .btn-ghost, .btn-plain, .icon-btn,
    .opt-card, .rail-fab, .sp-btn-play, .ws-dock-chip, .ws-dock-toggle,
    .theme-card, .theme-card-add, .seg button[data-active="true"]
  ) {
    position: relative;
    border-bottom-color: color-mix(in srgb, var(--text-primary) 16%, rgba(0, 0, 0, 0.55));
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.16),
      inset 0 -1px 0 rgba(0, 0, 0, 0.2),
      0 3px 0 rgba(0, 0, 0, 0.42),
      0 5px 10px rgba(0, 0, 0, 0.22);
    transition:
      transform 0.11s cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 0.11s cubic-bezier(0.22, 1, 0.36, 1),
      background 0.16s ease,
      border-color 0.16s ease,
      color 0.16s ease;
  }
  .app-shell[data-3d-buttons="true"] :is(
    .btn-primary, .rail-fab.primary, .sp-btn-play, .seg button[data-active="true"]
  ) {
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.34),
      inset 0 -1px 0 rgba(0, 0, 0, 0.22),
      0 3px 0 color-mix(in srgb, var(--accent) 52%, #000),
      0 5px 12px rgba(0, 0, 0, 0.28);
  }
  .app-shell[data-3d-buttons="true"] :is(.rail-btn, .settings-nav-btn, .seg button:not([data-active="true"])) {
    transition:
      transform 0.11s cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 0.11s cubic-bezier(0.22, 1, 0.36, 1),
      background 0.16s ease,
      color 0.16s ease;
  }
  .app-shell[data-3d-buttons="true"] :is(.rail-btn[data-active="true"], .settings-nav-btn[data-active="true"]) {
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.14),
      0 2px 0 rgba(0, 0, 0, 0.36),
      0 4px 8px rgba(0, 0, 0, 0.18);
  }
  .app-shell[data-3d-buttons="true"] :is(
    .btn, .btn-primary, .btn-ghost, .btn-plain, .icon-btn,
    .opt-card, .rail-fab, .sp-btn-play, .ws-dock-chip, .ws-dock-toggle,
    .theme-card, .theme-card-add, .seg button[data-active="true"]
  ):hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.2),
      inset 0 -1px 0 rgba(0, 0, 0, 0.2),
      0 4px 0 rgba(0, 0, 0, 0.44),
      0 7px 14px rgba(0, 0, 0, 0.26);
  }
  .app-shell[data-3d-buttons="true"] :is(
    .btn-primary, .rail-fab.primary, .sp-btn-play, .seg button[data-active="true"]
  ):hover:not(:disabled) {
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.38),
      inset 0 -1px 0 rgba(0, 0, 0, 0.22),
      0 4px 0 color-mix(in srgb, var(--accent) 48%, #000),
      0 7px 14px rgba(0, 0, 0, 0.3);
  }
  .app-shell[data-3d-buttons="true"] :is(
    .btn, .btn-primary, .btn-ghost, .btn-plain, .icon-btn,
    .opt-card, .rail-fab, .rail-btn, .sp-btn-play, .ws-dock-chip, .ws-dock-toggle,
    .settings-nav-btn, .theme-card, .theme-card-add, .seg button
  ):active:not(:disabled) {
    transform: translateY(2px) scale(0.99) !important;
    box-shadow:
      inset 0 2px 4px rgba(0, 0, 0, 0.32),
      0 0 0 rgba(0, 0, 0, 0.4) !important;
  }

  /* ── Launch Splash Overlay ── */
  .launch-splash {
    position: fixed;
    inset: 0;
    z-index: 999999;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #000;
    pointer-events: all;
    opacity: 1;
    transition:
      opacity 0.68s cubic-bezier(0.22, 1, 0.36, 1),
      transform 0.68s cubic-bezier(0.22, 1, 0.36, 1);
    will-change: opacity, transform;
  }
  .launch-splash.launch-mode-minimal {
    transition:
      opacity 0.52s cubic-bezier(0.22, 1, 0.36, 1),
      transform 0.52s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .launch-splash.is-exiting {
    opacity: 0;
    pointer-events: none;
  }
  .launch-splash.launch-mode-bloom.is-exiting {
    transform: scale(1.045);
  }
  .launch-splash.launch-mode-wave.is-exiting {
    transform: translateY(-10px) scale(1.02);
  }
  .launch-wordmark {
    position: relative;
    display: inline-flex;
    align-items: baseline;
    gap: 0.03em;
    padding-bottom: 12px;
    font-family: var(--font);
    font-size: clamp(54px, 11vw, 118px);
    font-weight: 900;
    letter-spacing: -0.05em;
    line-height: 1;
    color: #fff;
    user-select: none;
  }
  .launch-letter {
    display: inline-block;
    opacity: 0;
    will-change: transform, opacity, filter;
  }
  .launch-underline {
    position: absolute;
    left: 4%;
    right: 4%;
    bottom: 0;
    height: 3px;
    border-radius: 999px;
    background: var(--accent, #fff);
    transform-origin: left center;
    transform: scaleX(0);
    opacity: 0;
  }

  /* Mode: Cascade */
  @keyframes launchCascade {
    0% { opacity: 0; transform: translateY(36px) scale(0.94); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes launchUnderlineSweep {
    0% { transform: scaleX(0); opacity: 0; }
    25% { opacity: 0.95; }
    100% { transform: scaleX(1); opacity: 0.95; }
  }
  .launch-mode-cascade.is-playing .launch-letter {
    animation: launchCascade 0.84s cubic-bezier(0.22, 1.2, 0.36, 1) forwards;
    animation-delay: calc(var(--li) * 115ms);
  }
  .launch-mode-cascade.is-playing .launch-underline {
    animation: launchUnderlineSweep 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.38s forwards;
  }

  /* Mode: Bloom */
  @keyframes launchBloom {
    0% { opacity: 0; filter: blur(16px); transform: scale(1.16); }
    100% { opacity: 1; filter: blur(0px); transform: scale(1); }
  }
  .launch-mode-bloom.is-playing .launch-letter {
    animation: launchBloom 0.92s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    animation-delay: calc(var(--li) * 120ms);
  }
  .launch-mode-bloom.is-playing .launch-underline {
    animation: launchUnderlineSweep 0.86s cubic-bezier(0.22, 1, 0.36, 1) 0.42s forwards;
  }

  /* Mode: Wave */
  @keyframes launchWave {
    0% { opacity: 0; transform: translateY(30px) rotate(-6deg) scale(0.84); }
    56% { opacity: 1; transform: translateY(-10px) rotate(2deg) scale(1.06); }
    100% { opacity: 1; transform: translateY(0) rotate(0deg) scale(1); }
  }
  .launch-mode-wave.is-playing .launch-letter {
    animation: launchWave 0.98s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    animation-delay: calc(var(--li) * 130ms);
  }
  .launch-mode-wave.is-playing .launch-underline {
    animation: launchUnderlineSweep 0.82s cubic-bezier(0.22, 1, 0.36, 1) 0.44s forwards;
  }

  /* Mode: Minimal */
  @keyframes launchMinimal {
    0% { opacity: 0; transform: translateY(12px); }
    100% { opacity: 1; transform: translateY(0); }
  }
  .launch-mode-minimal.is-playing .launch-letter {
    animation: launchMinimal 0.56s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    animation-delay: calc(var(--li) * 90ms);
  }
  .launch-mode-minimal .launch-underline {
    display: none;
  }

  /* ---- Morphing SVG icons ---- */
  .morph-icon {
    display: block;
    overflow: visible;
    flex-shrink: 0;
  }

  /* Play <-> Pause Lucide cross-morph */
  .morph-play-pause {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .morph-play-pause .morph-pp-layer {
    position: absolute;
    transition:
      opacity 180ms ease,
      transform 260ms cubic-bezier(0.34, 1.45, 0.64, 1);
    transform-origin: center;
  }
  .morph-play-pause[data-playing="false"] .morph-pp-play {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }
  .morph-play-pause[data-playing="false"] .morph-pp-pause {
    opacity: 0;
    transform: scale(0.55) rotate(-45deg);
    pointer-events: none;
  }
  .morph-play-pause[data-playing="true"] .morph-pp-play {
    opacity: 0;
    transform: scale(0.55) rotate(45deg);
    pointer-events: none;
  }
  .morph-play-pause[data-playing="true"] .morph-pp-pause {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }

  /* Volume waves & mute X */
  .morph-vol-wave {
    transform-origin: 12px 12px;
    transition:
      opacity 180ms ease,
      transform 240ms cubic-bezier(0.34, 1.4, 0.64, 1);
  }
  .morph-vol-wave[data-active="false"] {
    opacity: 0;
    transform: scale(0.55) translateX(-2px);
  }
  .morph-vol-wave[data-active="true"] {
    opacity: 1;
    transform: scale(1) translateX(0);
  }
  .morph-vol-mute {
    transform-origin: 19px 12px;
    transition:
      opacity 180ms ease,
      transform 260ms cubic-bezier(0.34, 1.45, 0.64, 1);
  }
  .morph-vol-mute[data-active="false"] {
    opacity: 0;
    transform: scale(0.4) rotate(-25deg);
  }
  .morph-vol-mute[data-active="true"] {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }

  /* Heart fill pop */
  .morph-heart {
    transition: transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .morph-heart-fill {
    fill: transparent;
    transition: fill 200ms ease, stroke 200ms ease;
  }
  .morph-heart[data-liked="true"] {
    transform: scale(1.12);
    color: var(--accent, #fff);
  }
  .morph-heart[data-liked="true"] .morph-heart-fill {
    fill: currentColor;
  }

  /* Repeat "1" badge pop */
  .morph-repeat-one {
    transform-origin: 12px 12px;
    transition:
      opacity 180ms ease,
      transform 240ms cubic-bezier(0.34, 1.5, 0.64, 1);
  }
  .morph-repeat-one[data-active="false"] {
    opacity: 0;
    transform: scale(0.3);
  }
  .morph-repeat-one[data-active="true"] {
    opacity: 1;
    transform: scale(1);
  }

  /* Eye <-> EyeOff slash draw */
  .morph-eye-body,
  .morph-eye-pupil {
    transition: opacity 200ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
    transform-origin: 12px 12px;
  }
  .morph-eye[data-visible="false"] .morph-eye-body,
  .morph-eye[data-visible="false"] .morph-eye-pupil {
    opacity: 0.45;
  }
  .morph-eye-slash {
    stroke-dasharray: 26;
    stroke-dashoffset: 26;
    transition: stroke-dashoffset 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;
  }
  .morph-eye-slash[data-active="true"] {
    stroke-dashoffset: 0;
    opacity: 1;
  }
  .morph-eye-slash[data-active="false"] {
    stroke-dashoffset: 26;
    opacity: 0;
  }

  /* Sidebar panel collapse <-> expand chevron flip */
  .morph-panel-chevron {
    transform-origin: 14.5px 12px;
    transition: transform 280ms cubic-bezier(0.34, 1.4, 0.64, 1);
  }
  .morph-panel-left[data-collapsed="true"] .morph-panel-chevron {
    transform: rotate(180deg);
  }
  .morph-panel-divider {
    transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .morph-panel-left[data-collapsed="true"] .morph-panel-divider {
    transform: translateX(-1px);
  }

  /* Shuffle pop */
  .morph-shuffle {
    transition: transform 260ms cubic-bezier(0.34, 1.5, 0.64, 1);
  }
  .morph-shuffle[data-active="true"] {
    transform: scale(1.08);
  }

  /* Global tactile icon motion in sidebar rail */
  .rail-btn svg {
    transition:
      transform 260ms cubic-bezier(0.34, 1.45, 0.64, 1),
      color 180ms ease;
    transform-origin: center;
  }
  .rail-btn:hover svg {
    transform: scale(1.1);
  }
  .rail-btn:active svg {
    transform: scale(0.92);
  }
  .rail-btn[data-active="true"] svg {
    transform: scale(1.08);
  }
  .rail-collapse-btn svg {
    transition: transform 260ms cubic-bezier(0.34, 1.4, 0.64, 1);
  }
  .rail-collapse-btn:hover svg {
    transform: scale(1.08);
  }
  .rail-collapse-btn:active svg {
    transform: scale(0.9);
  }
  .sp-btn-icon svg,
  .mini-btn svg,
  .mini-chip svg {
    transition:
      transform 220ms cubic-bezier(0.34, 1.45, 0.64, 1),
      color 160ms ease;
    transform-origin: center;
  }
  .sp-btn-icon:hover svg,
  .mini-btn:hover svg,
  .mini-chip:hover svg {
    transform: scale(1.1);
  }
  .sp-btn-icon:active svg,
  .mini-btn:active svg,
  .mini-chip:active svg {
    transform: scale(0.9);
  }

  /* Settings live value badge (replaces inline "(42px)" in descriptions) */
  .settings-row-title-row {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .settings-val-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 7px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.01em;
    line-height: 1.35;
    color: var(--text, #f5f5f5);
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.09);
  }

  /* Global custom omus tooltip (replaces native OS title tooltip) */
  .omus-tooltip {
    position: fixed;
    z-index: 999995;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    max-width: 280px;
    padding: 4px 8px;
    border-radius: 8px;
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1.35;
    color: var(--text, #f5f5f5);
    background: rgba(22, 22, 24, 0.94);
    border: 1px solid rgba(255, 255, 255, 0.11);
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.42);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    pointer-events: none;
    white-space: normal;
    word-break: break-word;
    opacity: 0;
    transform: translateY(4px) scale(0.96);
    transition:
      opacity 130ms ease,
      transform 190ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .omus-tooltip-label {
    min-width: 0;
  }
  .omus-tooltip-kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    padding: 2px 5px;
    border-radius: 5px;
    font-family: inherit;
    font-size: 10px;
    font-weight: 650;
    letter-spacing: 0.02em;
    line-height: 1.3;
    color: var(--text, #f5f5f5);
    background: rgba(255, 255, 255, 0.11);
    border: 1px solid rgba(255, 255, 255, 0.16);
    box-shadow: 0 1px 0 rgba(0, 0, 0, 0.35);
  }
  .omus-tooltip[data-side="bottom"] {
    transform: translateY(-4px) scale(0.96);
  }
  .omus-tooltip.is-visible {
    opacity: 1;
    transform: translateY(0) scale(1);
  }

  .settings-section[data-search-hide="true"],
  .settings-cat[data-search-hide="true"],
  .settings-row[data-search-hide="true"] {
    display: none !important;
  }

  /* Directional track swipe animation on Next / Previous */
  @keyframes spTrackSwipeNext {
    0% { opacity: 0; transform: translateX(18px); }
    100% { opacity: 1; transform: translateX(0); }
  }
  @keyframes spTrackSwipePrev {
    0% { opacity: 0; transform: translateX(-18px); }
    100% { opacity: 1; transform: translateX(0); }
  }
  .sp-info[data-slide="next"] {
    animation: spTrackSwipeNext 280ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .sp-info[data-slide="prev"] {
    animation: spTrackSwipePrev 280ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  @keyframes fsMediaSwipeNext {
    0% { opacity: 0; transform: translateX(46px) scale(0.94) rotate(1.4deg); }
    100% { opacity: 1; transform: translateX(0) scale(1) rotate(0deg); }
  }
  @keyframes fsMediaSwipePrev {
    0% { opacity: 0; transform: translateX(-46px) scale(0.94) rotate(-1.4deg); }
    100% { opacity: 1; transform: translateX(0) scale(1) rotate(0deg); }
  }
  @keyframes fsMetaSwipeNext {
    0% { opacity: 0; transform: translateX(26px); }
    100% { opacity: 1; transform: translateX(0); }
  }
  @keyframes fsMetaSwipePrev {
    0% { opacity: 0; transform: translateX(-26px); }
    100% { opacity: 1; transform: translateX(0); }
  }
  .fullscreen-cover-wrap[data-slide="next"],
  .fullscreen-video-wrap[data-slide="next"] {
    animation: fsMediaSwipeNext 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .fullscreen-cover-wrap[data-slide="prev"],
  .fullscreen-video-wrap[data-slide="prev"] {
    animation: fsMediaSwipePrev 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .fullscreen-track-meta {
    display: flex;
    flex-direction: column;
    align-items: center;
    max-width: 100%;
  }
  .fullscreen-track-meta[data-slide="next"] {
    animation: fsMetaSwipeNext 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .fullscreen-track-meta[data-slide="prev"] {
    animation: fsMetaSwipePrev 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  /* Upgraded playback scrubber */
  .sp-timeline .sp-time {
    font-variant-numeric: tabular-nums;
  }
  .sp-scrub-track {
    cursor: pointer;
    padding: 8px 0;
  }
  .sp-scrub-bg {
    height: 4px;
    border-radius: 999px;
    transition: height 160ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .sp-scrub-track:hover .sp-scrub-bg,
  .sp-scrub-track:active .sp-scrub-bg {
    height: 6px;
  }
  .sp-scrub-fill {
    border-radius: 999px;
    transition: background-color 200ms ease;
  }
  .sp-scrub-thumb {
    width: 12px;
    height: 12px;
    border-radius: 999px;
    background: var(--accent, #fff);
    transform: translate(-50%, -50%) scale(0);
    transition:
      transform 200ms cubic-bezier(0.34, 1.45, 0.64, 1),
      box-shadow 180ms ease;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.38);
  }
  .sp-scrub-track:hover .sp-scrub-thumb {
    transform: translate(-50%, -50%) scale(1);
  }
  .sp-scrub-track:active .sp-scrub-thumb {
    transform: translate(-50%, -50%) scale(1.22);
  }

  /* Artist view helpers (reuses .home-detail-*, .album-grid, .tile-row) */
  .artist-section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }
  .artist-filter-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }
  .artist-filter-icon {
    position: absolute;
    left: 10px;
    opacity: 0.5;
    pointer-events: none;
  }
  .artist-filter-input {
    width: 185px;
    padding: 6px 10px 6px 28px;
    border-radius: 8px;
    font-size: 12px;
    color: var(--text, #fff);
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid var(--border, rgba(255, 255, 255, 0.08));
    outline: none;
    transition: border-color 150ms ease, background 150ms ease, width 200ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .artist-filter-input:focus {
    width: 225px;
    background: rgba(255, 255, 255, 0.08);
    border-color: rgba(255, 255, 255, 0.18);
  }
  .artist-track-actions {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    opacity: 0;
    transition: opacity 140ms ease;
  }
  .tile-row:hover .artist-track-actions,
  .tile-row:focus-within .artist-track-actions,
  .artist-track-actions:has(.is-liked) {
    opacity: 1;
  }
  .artist-row-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 7px;
    background: transparent;
    border: none;
    color: var(--text-secondary, rgba(255, 255, 255, 0.65));
    cursor: pointer;
    transition: background 140ms ease, color 140ms ease, transform 160ms cubic-bezier(0.34, 1.4, 0.64, 1);
  }
  .artist-row-icon-btn:hover {
    background: rgba(255, 255, 255, 0.08);
    color: var(--text, #fff);
    transform: scale(1.08);
  }
  .artist-row-icon-btn.is-liked {
    color: var(--accent, #fff);
  }

  /* Global clickable artist & album text-only links */
  .artist-link,
  .album-link {
    display: inline;
    cursor: pointer;
    transition: color 140ms ease, opacity 140ms ease;
  }
  .artist-link:hover,
  .album-link:hover {
    color: var(--text, #fff) !important;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  /* Interactive controls: crisp GPU transitions + instant 1:1 active scrubber tracking */
  .sp-scrub-fill {
    transition:
      transform 140ms cubic-bezier(0.22, 1, 0.36, 1),
      background-color 200ms ease;
  }
  .sp-scrub-thumb-rail {
    transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .sp-scrub-track:active .sp-scrub-fill {
    transition: background-color 200ms ease;
  }
  .sp-scrub-track:active .sp-scrub-thumb-rail {
    transition: none;
  }
  .btn,
  .btn-ghost,
  .btn-plain,
  .icon-btn,
  .rail-btn,
  .rail-fab,
  .ws-tab,
  .ws-tab-add,
  .ws-dock-chip,
  .ws-dock-toggle,
  .pl-opt-chip,
  .opt-card,
  .tile-row,
  .track-row,
  .album-card {
    transition:
      transform 150ms cubic-bezier(0.22, 1, 0.36, 1),
      background-color 140ms ease,
      border-color 140ms ease,
      color 140ms ease,
      opacity 140ms ease,
      box-shadow 140ms ease;
  }

  /* Workspace tab switching stage */
  .tab-stage {
    width: 100%;
    height: 100%;
    min-height: 100%;
    display: flex;
    flex-direction: column;
  }
  .tab-stage > .view-fade {
    flex: 1 0 auto;
  }
  .tab-stage > .lyrics-container-view {
    flex: 1 1 0;
    min-height: 0;
    height: 100%;
  }

  /* Smart Auto-Playlists */
  .smart-pl-section {
    margin-bottom: 24px;
  }
  .smart-pl-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: 12px;
  }
  .smart-pl-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px;
    border-radius: 14px;
    background: var(--glass-bg);
    border: 1px solid var(--hairline);
    cursor: pointer;
    text-align: left;
    transition:
      transform 150ms cubic-bezier(0.22, 1, 0.36, 1),
      border-color 140ms ease,
      background-color 140ms ease;
  }
  .smart-pl-card:hover {
    transform: translateY(-2px);
    border-color: color-mix(in srgb, var(--accent) 42%, var(--hairline));
    background: color-mix(in srgb, var(--glass-bg) 82%, var(--accent) 8%);
  }
  .smart-pl-badge {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    box-shadow: 0 6px 14px rgba(0, 0, 0, 0.28);
    flex-shrink: 0;
  }

  /* Live Lyrics Share Modal */
  .lyrics-share-pill-list {
    flex: 1;
    min-height: 0;
    max-height: 52vh;
    overflow-y: auto;
    padding: 18px 22px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .lyrics-share-pill {
    width: 100%;
    text-align: left;
    padding: 12px 16px;
    border-radius: 14px;
    border: 1px solid var(--hairline);
    background: var(--glass-bg);
    color: var(--text-secondary);
    font-family: var(--font);
    font-size: 14.5px;
    font-weight: 800;
    line-height: 1.32;
    cursor: pointer;
    transition:
      background-color 140ms ease,
      border-color 140ms ease,
      color 140ms ease,
      transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .lyrics-share-pill:hover {
    background: var(--glass-bg-strong);
    color: var(--text-primary);
  }
  .lyrics-share-pill[data-selected='true'] {
    background: #08090c;
    border-color: rgba(255, 255, 255, 0.16);
    color: #ffffff;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
    transform: scale(1.01);
  }
  .lyrics-share-preview-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 18px 24px 14px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
  .lyrics-share-canvas {
    width: min(42vh, 360px, 78vw);
    height: min(42vh, 360px, 78vw);
    aspect-ratio: 1 / 1;
    border-radius: 18px;
    border: 1px solid var(--hairline);
    box-shadow: 0 14px 34px rgba(0, 0, 0, 0.4);
    flex-shrink: 0;
  }
  .lyrics-share-swatches {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
  }
  .lyrics-share-swatch {
    width: 32px;
    height: 32px;
    border-radius: 999px;
    border: 2px solid rgba(255, 255, 255, 0.25);
    cursor: pointer;
    transition:
      transform 140ms cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 140ms ease,
      border-color 140ms ease;
  }
  .lyrics-share-swatch:hover {
    transform: scale(1.08);
  }
  .lyrics-share-swatch[data-active='true'] {
    border-color: #ffffff;
    box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.35);
    transform: scale(1.1);
  }
`
