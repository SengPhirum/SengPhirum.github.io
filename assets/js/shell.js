/* ==========================================================================
   shell.js — the overlays every page shares: section rail, back-to-top,
   quick navigator and PhirumBot. All of them need scripting to do anything,
   so they are added here once instead of being repeated in every HTML file.
   Loads before site.js.
   ========================================================================== */
(function () {
  "use strict";

  /* Site root, worked out from this script's own address so that pages at any
     depth can share it. */
  const BASE = new URL("../../", document.currentScript.src).href;
  const ICONS = BASE + "assets/img/icons.svg";
  window.PS_BASE = BASE;
  window.PS_ICONS = ICONS;

  /* The avatar is drawn from Phirum's likeness rather than filtered from a
     photo, so it stays legible at 20px. It is inlined, unlike the icons,
     because gradients inside an external sprite do not render everywhere. */
  const AVATAR = `
  <svg class="visually-hidden" aria-hidden="true" focusable="false" width="0" height="0">
    <defs>
      <clipPath id="botClip"><circle cx="50" cy="50" r="50"/></clipPath>
      <linearGradient id="botBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#1c6fc0"/>
        <stop offset="1" stop-color="#0a1f3c"/>
      </linearGradient>
      <linearGradient id="botRing" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#64adf2"/>
        <stop offset="1" stop-color="#3cc4b8"/>
      </linearGradient>
    </defs>

    <symbol id="bot-avatar" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="50" fill="url(#botBg)"/>
      <g clip-path="url(#botClip)">
        <circle cx="50" cy="45" r="41" fill="#ffffff" opacity=".1"/>
        <g transform="translate(50 51) scale(1.07) translate(-50 -50)">
          <!-- navy jacket and shirt -->
          <path d="M6 106 C9 85 27 76 50 76 C73 76 91 85 94 106 Z" fill="#22386c"/>
          <path d="M39 77 L50 95 L61 77 L55 74 H45 Z" fill="#f5f3ec"/>
          <!-- neck and head -->
          <path d="M42 60 h16 v14 q-8 6 -16 0 z" fill="#d99f72"/>
          <rect x="28" y="19" width="44" height="51" rx="18" fill="#efbc8d"/>
          <circle cx="28.6" cy="46" r="4.3" fill="#e3ae7f"/>
          <circle cx="71.4" cy="46" r="4.3" fill="#e3ae7f"/>
          <!-- hair -->
          <path d="M26 43 C24 23 35 14 50 14 C65 14 76 23 74 43 C72.5 36 69.5 31 65 29 C57 34 43 35 35.5 31 C30.5 33 27 37 26 43 Z" fill="#13171c"/>
          <!-- the glasses do most of the recognising -->
          <g fill="none" stroke="#12161a" stroke-width="3" stroke-linejoin="round">
            <rect x="30.5" y="39.5" width="17" height="13" rx="4.5"/>
            <rect x="52.5" y="39.5" width="17" height="13" rx="4.5"/>
            <path d="M47.5 45 h5"/><path d="M30.5 43 h-4"/><path d="M69.5 43 h4"/>
          </g>
          <circle cx="39" cy="46" r="2.5" fill="#12161a"/>
          <circle cx="61" cy="46" r="2.5" fill="#12161a"/>
          <path d="M44.5 60 q5.5 4 11 0" fill="none" stroke="#b57a4e" stroke-width="2.4" stroke-linecap="round"/>
          <!-- headset: reads as "assistant" at any size -->
          <path d="M24 47 A26 28 0 0 1 76 47" fill="none" stroke="#3cc4b8" stroke-width="4" stroke-linecap="round"/>
          <rect x="19.5" y="42" width="9" height="15" rx="4.5" fill="#3cc4b8"/>
          <rect x="71.5" y="42" width="9" height="15" rx="4.5" fill="#3cc4b8"/>
          <path d="M24 57 Q25 70 39 70" fill="none" stroke="#3cc4b8" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="40" cy="70" r="3.2" fill="#a6ece5"/>
        </g>
      </g>
      <circle cx="50" cy="50" r="48" fill="none" stroke="url(#botRing)" stroke-width="3.6"/>
    </symbol>
  </svg>`;

  const OVERLAYS = `
  <nav class="section-rail" id="section-rail" aria-label="Section navigation"></nav>

  <button class="to-top" id="to-top" type="button" aria-label="Back to top">
    <svg width="18" height="18" aria-hidden="true"><use href="${ICONS}#i-arrow-up"/></svg>
  </button>

  <!-- ========================= COMMAND PALETTE ======================== -->
  <div class="palette-backdrop" id="palette" role="dialog" aria-modal="true" aria-label="Quick navigator" hidden>
    <div class="palette">
      <div class="palette-input-row">
        <svg aria-hidden="true"><use href="${ICONS}#i-search"/></svg>
        <label class="visually-hidden" for="palette-input">Search the site</label>
        <input class="palette-input" id="palette-input" type="text" placeholder="Jump to a section, project, or action…" autocomplete="off" spellcheck="false">
        <button class="icon-button" type="button" id="palette-close" aria-label="Close"><svg aria-hidden="true"><use href="${ICONS}#i-close"/></svg></button>
      </div>
      <div class="palette-results" id="palette-results"></div>
      <div class="palette-foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
        <span><kbd>↵</kbd> open</span>
        <span><kbd>Esc</kbd> close</span>
      </div>
    </div>
  </div>

  <!-- ============================ ASSISTANT ========================== -->
  <button class="assistant-launcher" id="assistant-launcher" type="button" aria-expanded="false" aria-controls="assistant-panel">
    <svg class="bot-avatar" viewBox="0 0 100 100" aria-hidden="true"><use href="#bot-avatar"/></svg>
    <span class="launcher-text"><b>Ask PhirumBot</b><span>Runs in your browser</span></span>
  </button>

  <section class="assistant-panel" id="assistant-panel" aria-label="PhirumBot assistant" hidden>
    <header class="assistant-head">
      <svg class="bot-avatar" viewBox="0 0 100 100" aria-hidden="true"><use href="#bot-avatar"/></svg>
      <div class="assistant-id">
        <b>PhirumBot</b>
        <span id="assistant-state">Instant mode · offline</span>
      </div>
      <button class="icon-button" type="button" id="assistant-reset" aria-label="Start a new conversation"><svg aria-hidden="true"><use href="${ICONS}#i-refresh"/></svg></button>
      <button class="icon-button" type="button" id="assistant-close" aria-label="Close the assistant"><svg aria-hidden="true"><use href="${ICONS}#i-close"/></svg></button>
    </header>

    <div class="engine-bar">
      <div class="engine-row">
        <div class="engine-tabs" role="group" aria-label="Answer engine">
          <button type="button" class="is-active" data-engine="instant" aria-pressed="true">Instant</button>
          <button type="button" data-engine="neural" aria-pressed="false">Neural LLM</button>
        </div>
      </div>
      <p class="engine-note" id="engine-note">Retrieval over Phirum's profile. No download, works offline.</p>
      <div class="engine-row" id="neural-controls" hidden>
        <label class="visually-hidden" for="model-select">Local model</label>
        <select class="model-select" id="model-select"></select>
        <button class="engine-load" type="button" id="model-load">Load model</button>
      </div>
      <div class="engine-progress" id="engine-progress" hidden><i></i></div>
      <p class="engine-status" id="engine-status" hidden></p>
    </div>

    <div class="assistant-log" id="assistant-log" role="log" aria-live="polite"></div>

    <div class="assistant-suggestions" id="assistant-suggestions"></div>

    <form class="assistant-composer" id="assistant-form">
      <label class="visually-hidden" for="assistant-input">Message PhirumBot</label>
      <textarea id="assistant-input" rows="1" placeholder="Ask about the work…" autocomplete="off"></textarea>
      <button class="assistant-send" type="submit" id="assistant-send" aria-label="Send"><svg aria-hidden="true"><use href="${ICONS}#i-send"/></svg></button>
    </form>
    <p class="assistant-foot">Answers are generated on your device from a profile knowledge base. Nothing you type leaves the browser.</p>
  </section>`;

  document.body.insertAdjacentHTML("beforeend", AVATAR + OVERLAYS);
})();
