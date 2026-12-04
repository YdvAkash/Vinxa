// Vinxa Live — Production On-Screen Live Transcript HUD & Web Dashboard Auth Synchronization Bridge
// 1. On localhost:5173 (Vinxa Web Dashboard): Synchronizes Login / Logout / Settings with the Chrome Extension
// 2. On Google Meet / MS Teams / Zoom: Renders the TrustedTypes-Safe VisionOS Frosted Glass Live Transcript HUD

(function initVinxaContentScript() {
  const currentHref = window.location.href;
  const isVinxaDashboard =
    currentHref.startsWith('http://vinxa.ogakash.xyz') ||
    currentHref.startsWith('https://vinxa.ogakash.xyz') ||
    currentHref.startsWith('http://api.vinxa.ogakash.xyz') ||
    currentHref.startsWith('https://api.vinxa.ogakash.xyz') ||
    currentHref.startsWith('http://13.237.88.27') ||
    currentHref.startsWith('http://localhost:5173') ||
    currentHref.startsWith('http://127.0.0.1:5173') ||
    document.querySelector('meta[name="vinxa-dashboard"]') !== null;

  // ============================================================================
  // MODE 1: VINXA WEB DASHBOARD AUTH & SETTINGS SYNCHRONIZATION BRIDGE
  // ============================================================================
  if (isVinxaDashboard) {
    if ((window as any).__VINXA_AUTH_BRIDGE_ACTIVE__) return;
    (window as any).__VINXA_AUTH_BRIDGE_ACTIVE__ = true;

    function syncDashboardAuthToExtension() {
      try {
        const token = localStorage.getItem('vinxa_token');
        const userRaw = localStorage.getItem('vinxa_user');
        const loggedOut = localStorage.getItem('vinxa_logged_out');
        const serverOrigin = window.location.origin;

        if (token && userRaw) {
          const user = JSON.parse(userRaw);
          if (user?.email) {
            chrome.runtime
              .sendMessage({
                type: 'SYNC_EXTENSION_AUTH',
                token,
                email: user.email,
                serverOrigin
              })
              .catch(() => {});
            return;
          }
        }

        if (loggedOut === 'true' || !token) {
          chrome.runtime
            .sendMessage({ type: 'REVOKE_EXTENSION_AUTH', serverOrigin })
            .catch(() => {});
        }
      } catch {
        // Ignore parse errors
      }
    }

    syncDashboardAuthToExtension();

    window.addEventListener('vinxa-auth-changed', (ev: any) => {
      const detail = ev?.detail;
      const serverOrigin = window.location.origin;
      if (detail?.token && detail?.user?.email) {
        chrome.runtime
          .sendMessage({
            type: 'SYNC_EXTENSION_AUTH',
            token: detail.token,
            email: detail.user.email,
            serverOrigin
          })
          .catch(() => {});
      } else {
        chrome.runtime
          .sendMessage({ type: 'REVOKE_EXTENSION_AUTH', serverOrigin })
          .catch(() => {});
      }
    });

    window.addEventListener('vinxa-settings-changed', (ev: any) => {
      if (ev?.detail) {
        chrome.runtime
          .sendMessage({
            type: 'SYNC_EXTENSION_SETTINGS',
            settings: ev.detail
          })
          .catch(() => {});
      }
    });

    window.addEventListener('storage', () => {
      syncDashboardAuthToExtension();
    });

    return;
  }

  // ============================================================================
  // MODE 2: VISIONOS FROSTED GLASS LIVE TRANSCRIPT & BILINGUAL HUD
  // ============================================================================
  function detectPlatformFromUrl(urlString: string): string {
    try {
      const parsed = new URL(urlString);
      const hostname = parsed.hostname.toLowerCase();
      if (hostname === 'meet.google.com') return 'GOOGLE_MEET';
      if (
        hostname === 'teams.microsoft.com' ||
        hostname.endsWith('.teams.microsoft.com') ||
        hostname === 'teams.live.com'
      ) {
        return 'MICROSOFT_TEAMS';
      }
      if (hostname === 'zoom.us' || hostname.endsWith('.zoom.us')) return 'ZOOM';
      return 'UNKNOWN';
    } catch {
      return 'UNKNOWN';
    }
  }

  const platform = detectPlatformFromUrl(currentHref);
  if (platform === 'UNKNOWN') return;

  // Clean up any previous HUD instance on re-injection
  window.dispatchEvent(new CustomEvent('vinxa-hud-cleanup'));
  const existingHost = document.getElementById('vinxa-live-hud-host');
  if (existingHost) {
    existingHost.remove();
  }

  chrome.runtime
    .sendMessage({
      type: 'TAB_PLATFORM_DETECTED',
      platform,
      url: currentHref,
      title: document.title
    })
    .catch(() => {});

  const SPOKEN_LANGUAGES = [
    { code: 'multi', label: '🌐 Auto Multi-Language' },
    { code: 'hi', label: '🇮🇳 Hindi (हिन्दी)' },
    { code: 'en-IN', label: '🇮🇳 English (India)' },
    { code: 'en-US', label: '🇺🇸 English (US)' },
    { code: 'ja', label: '🇯🇵 Japanese (日本語)' },
    { code: 'es', label: '🇪🇸 Spanish (Español)' },
    { code: 'fr', label: '🇫🇷 French (Français)' },
    { code: 'de', label: '🇩🇪 German (Deutsch)' },
    { code: 'pt', label: '🇧🇷 Portuguese' },
    { code: 'it', label: '🇮🇹 Italian' },
    { code: 'ru', label: '🇷🇺 Russian' },
    { code: 'zh', label: '🇨🇳 Chinese (中文)' },
    { code: 'ko', label: '🇰🇷 Korean (한국어)' }
  ];

  const TRANSLATION_LANGUAGES = [
    { code: 'ORIGINAL', label: '✨ Original Speech' },
    { code: 'Hindi (हिन्दी)', label: '🇮🇳 → Hindi (हिन्दी)' },
    { code: 'English', label: '🇺🇸 → English' },
    { code: 'Japanese (日本語)', label: '🇯🇵 → Japanese' },
    { code: 'Spanish (Español)', label: '🇪🇸 → Spanish' },
    { code: 'French (Français)', label: '🇫🇷 → French' },
    { code: 'German (Deutsch)', label: '🇩🇪 → German' },
    { code: 'Portuguese (Português)', label: '🇧🇷 → Portuguese' },
    { code: 'Arabic (العربية)', label: '🇸🇦 → Arabic' },
    { code: 'Chinese (中文)', label: '🇨🇳 → Chinese' },
    { code: 'Russian (Русский)', label: '🇷🇺 → Russian' }
  ];

  interface Segment {
    id: string;
    speakerKey: string;
    speakerName: string;
    text: string;
    startMs: number;
  }

  type GlassTheme = 'frost' | 'daylight' | 'clear';

  let isRecording = false;
  let isPaused = false;
  let isMinimized = false;
  let dockMode: 'bottom' | 'side' = 'bottom';
  let glassTheme: GlassTheme = 'frost';
  let isAuthenticated = false;
  let userScrolledUp = false;
  let activeMeetingId: string | null = null;
  let startTime: number | null = null;
  let segments: Segment[] = [];
  let interimText = '';
  let spokenLanguage = 'multi';
  let targetTranslation = 'ORIGINAL';
  const translationsCache: Record<string, string> = {};
  const pendingTranslations = new Set<string>();
  let detectedJoinees: string[] = [];
  let activeSpeakingJoinee: string | null = null;
  let lastJoineeSyncSignature = '';
  let currentUserEmail: string | null = null;

  function deriveNameFromEmail(email?: string | null): string | null {
    if (!email || !email.includes('@')) return null;
    const local = email.split('@')[0].replace(/\d+$/, '');
    const parts = local
      .split(/[._-]+/)
      .map((p) => p.replace(/[^a-zA-Z]/g, '').trim())
      .filter((p) => p.length >= 2 && p.toLowerCase() !== 'user' && p.toLowerCase() !== 'test');
    if (parts.length === 0) return null;
    return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(' ');
  }

  function detectLocalUserDisplayNameFromPage(): string | null {
    try {
      // 1. Check Google Account badge aria-label: "Google Account: Full Name (email@gmail.com)"
      const acctEl = document.querySelector<HTMLElement>('[aria-label*="Google Account:" i]');
      if (acctEl) {
        const label = acctEl.getAttribute('aria-label') || '';
        const m = label.match(/Google Account:\s*([^(\n\r]+)/i);
        if (m && m[1]?.trim()) return m[1].trim();
      }
      // 2. Check Google Meet / Workspace profile scripts (AF_initDataCallback / WIZ_global_data)
      const scripts = document.querySelectorAll('script');
      for (let i = 0; i < Math.min(scripts.length, 40); i++) {
        const txt = scripts[i].textContent || '';
        if (txt.includes('@') && (txt.includes('WIZ_global_data') || txt.includes('ds:1'))) {
          const nameEmailMatch = txt.match(/"([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})"\s*,\s*"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+"/);
          if (nameEmailMatch && nameEmailMatch[1]) {
            return nameEmailMatch[1].trim();
          }
        }
      }
    } catch {}
    return deriveNameFromEmail(currentUserEmail);
  }

  const IGNORED_UI_LABELS = new Set([
    'you',
    'me',
    'host',
    'guest',
    'organizer',
    'presenter',
    'presentation',
    'mute',
    'unmute',
    'pin',
    'unpin',
    'more options',
    'more actions',
    'remove',
    'admit',
    'raise hand',
    'lower hand',
    'captions',
    'turn on captions',
    'turn off captions',
    'chat',
    'people',
    'participants',
    'activities',
    'host controls',
    'share screen',
    'present now',
    'leave call',
    'end call',
    'vinxa live',
    'ready',
    'live',
    'paused',
    'sign in',
    'copy',
    'expand',
    'audio',
    'video',
    'settings',
    'reactions',
    'details',
    'meeting details'
  ]);

  function cleanCandidateJoineeName(raw: string | null | undefined): string | null {
    if (!raw) return null;
    let s = raw
      .replace(/\s*\((?:You|Host|Organizer|Guest|Presenter|Presentation|Co-host|Muted)\)\s*/gi, ' ')
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (s.length < 2 || s.length > 42) return null;
    const lower = s.toLowerCase();
    if (IGNORED_UI_LABELS.has(lower)) return null;
    if (/^(?:speaker\s*\d*|participant\s*\d*|user\s*\d*)$/i.test(s)) return null;
    if (/^\d+[:.]\d+$/.test(s) || /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/i.test(s)) return null;
    if (
      lower.includes('microphone') ||
      lower.includes('camera') ||
      lower.includes('turn off') ||
      lower.includes('turn on') ||
      lower.includes('more options') ||
      lower.includes('vinxa') ||
      lower.includes('http://') ||
      lower.includes('https://')
    ) {
      return null;
    }
    if (!/[a-zA-Z\u00C0-\u024F\u0900-\u097F]/.test(s)) return null;
    return s;
  }

  function scanMeetingJoineesFromDom() {
    const foundNames: string[] = [];
    const seenLower = new Set<string>();
    let currentActiveSpeaker: string | null = null;

    const addCandidate = (raw: string | null | undefined, isSpeaking = false) => {
      const cleaned = cleanCandidateJoineeName(raw);
      if (!cleaned) return;
      const key = cleaned.toLowerCase();
      if (!seenLower.has(key)) {
        seenLower.add(key);
        foundNames.push(cleaned);
      }
      if (isSpeaking && !currentActiveSpeaker) {
        currentActiveSpeaker = cleaned;
      }
    };

    try {
      const localSelfName = detectLocalUserDisplayNameFromPage();

      // 1. Google Meet Action Buttons with Exact Participant Names in aria-label
      // e.g. "More options for Akash Yadav", "Pin Akash Yadav to your main screen", "Mute Akash Yadav"
      const ariaButtons = document.querySelectorAll<HTMLElement>(
        '[aria-label^="More options for " i], [aria-label^="Pin " i], [aria-label^="Unpin " i]'
      );
      ariaButtons.forEach((btn) => {
        const label = btn.getAttribute('aria-label') || '';
        let extracted: string | null = null;
        const moreMatch = label.match(/^More options for\s+(.+)$/i);
        if (moreMatch) extracted = moreMatch[1];
        const pinMatch = label.match(/^(?:Pin|Unpin)\s+(.+?)(?:\s+to your|\s+from your|$)/i);
        if (pinMatch && !/^yourself$/i.test(pinMatch[1].trim())) extracted = pinMatch[1];
        if (extracted) addCandidate(extracted);
      });

      // 2. Google Meet Participant Tiles & Roster Selectors
      const meetTiles = document.querySelectorAll<HTMLElement>('[data-participant-id], [data-self-name], [data-requested-participant-id]');
      meetTiles.forEach((tile) => {
        if (tile.id === 'vinxa-live-hud-host') return;
        const selfNameAttr = tile.getAttribute('data-self-name');
        if (selfNameAttr) {
          if (/^you$/i.test(selfNameAttr.trim()) && localSelfName) {
            addCandidate(localSelfName);
          } else {
            addCandidate(selfNameAttr);
          }
        }

        const nameEls = tile.querySelectorAll<HTMLElement>(
          '.zWGUib, .cS7aqe, .dwSJ2e, .N2K3jd, .Xe1pe, .K4efff, .ZY8hPc, span.notranslate, [dir="auto"]'
        );
        const speakingIndicator = tile.querySelector<HTMLElement>('.gjg47c, .IisKdb, .S7urwe');
        const isTileSpeaking = Boolean(
          speakingIndicator &&
            speakingIndicator.offsetParent !== null &&
            window.getComputedStyle(speakingIndicator).display !== 'none'
        );

        nameEls.forEach((nameEl) => {
          const rawText = (nameEl.textContent || '').trim();
          if (/^you$/i.test(rawText) && localSelfName) {
            addCandidate(localSelfName, isTileSpeaking);
          } else if (rawText) {
            addCandidate(rawText, isTileSpeaking);
          }
        });
      });

      const meetNameBadges = document.querySelectorAll<HTMLElement>(
        '.zWGUib, .VfPpkd-StrnGf-rymPhb-b9t22c, .cS7aqe, .Xe1pe, [role="listitem"][aria-label]'
      );
      meetNameBadges.forEach((el) => {
        const raw = el.getAttribute('aria-label') || el.textContent || '';
        if (/^you$/i.test(raw.trim()) && localSelfName) {
          addCandidate(localSelfName);
        } else {
          addCandidate(raw);
        }
      });

      // 3. Microsoft Teams Web Participant Tiles & Roster Selectors
      const teamsEls = document.querySelectorAll<HTMLElement>(
        '[data-tid="ts-roster-item-title"], [data-tid="calling-participant-stream"] [dir="auto"], [data-cid="calling-participant-stream"] [dir="auto"], [data-tid*="participant"] [dir="auto"], .ui-chat__message__author'
      );
      teamsEls.forEach((el) => addCandidate(el.textContent));

      // 4. Zoom Web Client Participant Tiles & Roster Selectors
      const zoomActive = document.querySelector<HTMLElement>(
        '.speaker-active-container .video-avatar__avatar-name, .active-speaker .video-avatar__avatar-name'
      );
      if (zoomActive?.textContent) {
        addCandidate(zoomActive.textContent, true);
      }
      const zoomEls = document.querySelectorAll<HTMLElement>(
        '.video-avatar__avatar-name, .participants-item__display-name'
      );
      zoomEls.forEach((el) => addCandidate(el.textContent));

      // 5. Fallback: if no other tiles matched yet and we have localSelfName, include localSelfName
      if (foundNames.length === 0 && localSelfName) {
        addCandidate(localSelfName);
      }
    } catch {
      // Ignore transient DOM query errors
    }

    if (foundNames.length > 0) {
      detectedJoinees = foundNames;
    }
    if (currentActiveSpeaker) {
      activeSpeakingJoinee = currentActiveSpeaker;
    }

    const sig = `${activeMeetingId || ''}|${detectedJoinees.join(',')}|${activeSpeakingJoinee || ''}`;
    if (detectedJoinees.length > 0 && sig !== lastJoineeSyncSignature) {
      lastJoineeSyncSignature = sig;
      chrome.runtime
        .sendMessage({
          type: 'MEETING_JOINEES_DETECTED',
          meetingId: activeMeetingId,
          joinees: detectedJoinees,
          activeSpeaker: activeSpeakingJoinee
        })
        .catch(() => {});
    }
  }

  function resolveHudSpeakerDisplayName(seg: Segment): string {
    const rawName = (seg.speakerName || '').trim();
    const isGeneric =
      !rawName ||
      /^speaker(?:\s*[-_]?\s*\d+)?$/i.test(rawName) ||
      /^participant(?:\s*\d+)?$/i.test(rawName);
    if (!isGeneric) return rawName;

    if (detectedJoinees.length > 0) {
      const numMatch = (seg.speakerKey || 'speaker-1').match(/(\d+)/);
      const idx = numMatch ? Math.max(0, parseInt(numMatch[1], 10) - 1) : 0;
      if (idx < detectedJoinees.length) {
        return detectedJoinees[idx];
      }
      return detectedJoinees[0];
    }
    return rawName || 'Speaker 1';
  }

  const host = document.createElement('div');
  host.id = 'vinxa-live-hud-host';

  function applyDockPosition() {
    if (dockMode === 'side') {
      host.style.cssText =
        'position: fixed; top: 72px; right: 20px; bottom: auto; left: auto; transform: none; z-index: 2147483647; font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif; pointer-events: auto;';
    } else {
      host.style.cssText =
        'position: fixed; bottom: 86px; left: 50%; top: auto; right: auto; transform: translateX(-50%); z-index: 2147483647; font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif; pointer-events: auto;';
    }
  }
  applyDockPosition();

  const mountTarget = document.body || document.documentElement;
  mountTarget.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = `
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }

    /* =========================================================
       VINXA COASTAL SCRAPBOOK & OFF-GRID FIELD NOTEBOOK HUD
       ========================================================= */
    .hud-card {
      width: min(830px, 93vw);
      /* Default ("frost"): Tactile Aged Parchment & Sea-Glass Backing */
      --hud-bg: #FAF7F2;
      --hud-header-bg: #F2ECE1;
      --hud-border: #232220;
      --hud-divider: rgba(35, 34, 32, 0.24);
      --hud-pill-bg: #FAF7F2;
      --hud-pill-hover: #E5DEC9;
      --hud-pill-border: #232220;
      --hud-pill-shadow: 1.5px 1.5px 0px #232220;
      --hud-turn-bg: #FFFFFF;
      --hud-turn-border: #232220;
      --hud-turn-shadow: 2.5px 2.5px 0px #232220;
      --text-main: #232220;
      --text-sub: #57534E;
      --text-muted: #57534E;
      --text-shadow: none;
      --hud-blur: none;
      --hud-shadow: 4px 4px 0px #88C9B9, 6px 6px 0px #232220, 0 18px 38px rgba(35, 34, 32, 0.26);

      background: var(--hud-bg);
      backdrop-filter: var(--hud-blur);
      -webkit-backdrop-filter: var(--hud-blur);
      border: 2px solid var(--hud-border);
      border-radius: 20px;
      color: var(--text-main);
      box-shadow: var(--hud-shadow);
      font-family: "Nunito", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      position: relative;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }

    /* Theme 2: Translucent Cream Veil (Soft Warm Paper Blur) */
    .hud-card.theme-daylight {
      --hud-bg: rgba(250, 247, 242, 0.87);
      --hud-header-bg: rgba(242, 236, 225, 0.88);
      --hud-border: #232220;
      --hud-divider: rgba(35, 34, 32, 0.2);
      --hud-pill-bg: rgba(250, 247, 242, 0.92);
      --hud-pill-hover: #E5DEC9;
      --hud-pill-border: #232220;
      --hud-pill-shadow: 1.5px 1.5px 0px rgba(35, 34, 32, 0.85);
      --hud-turn-bg: rgba(255, 255, 255, 0.86);
      --hud-turn-border: rgba(35, 34, 32, 0.85);
      --hud-turn-shadow: 2px 2px 0px rgba(35, 34, 32, 0.75);
      --text-main: #232220;
      --text-sub: #57534E;
      --text-muted: #57534E;
      --hud-blur: blur(14px) saturate(135%);
      --hud-shadow: 3.5px 3.5px 0px rgba(35, 34, 32, 0.88), 0 14px 32px rgba(35, 34, 32, 0.18);
    }

    /* Theme 3: Sea Veil (High Video Visibility Dark Charcoal Sketch) */
    .hud-card.theme-clear {
      --hud-bg: rgba(35, 34, 32, 0.66);
      --hud-header-bg: rgba(35, 34, 32, 0.52);
      --hud-border: rgba(250, 247, 242, 0.42);
      --hud-divider: rgba(250, 247, 242, 0.18);
      --hud-pill-bg: rgba(250, 247, 242, 0.14);
      --hud-pill-hover: rgba(250, 247, 242, 0.25);
      --hud-pill-border: rgba(250, 247, 242, 0.36);
      --hud-pill-shadow: none;
      --hud-turn-bg: rgba(35, 34, 32, 0.56);
      --hud-turn-border: rgba(250, 247, 242, 0.28);
      --hud-turn-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
      --text-main: #FAF7F2;
      --text-sub: #E5DEC9;
      --text-muted: #E5DEC9;
      --text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
      --hud-blur: blur(11px) saturate(140%);
      --hud-shadow: 0 14px 34px rgba(0, 0, 0, 0.32);
    }

    .hud-card.side-mode {
      width: 400px;
      max-width: 90vw;
    }

    /* Dynamic-Island Style Minimized Coastal Capsule */
    .hud-card.minimized {
      width: auto;
      min-width: 320px;
      max-width: 86vw;
      border-radius: 999px;
      background: linear-gradient(95deg, #FAF7F2 0%, #E5DEC9 100%);
      box-shadow: 3px 3px 0px #88C9B9, 5px 5px 0px #232220;
    }
    .hud-card.theme-clear.minimized {
      background: rgba(35, 34, 32, 0.82);
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35);
    }

    /* Streamlined Hand-Inked Field Header Bar */
    .hud-header {
      padding: 8px 13px;
      background: var(--hud-header-bg);
      border-bottom: 1.5px dashed var(--hud-divider);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 9px;
      cursor: move;
      user-select: none;
      flex-wrap: wrap;
    }
    .hud-card.minimized .hud-header {
      border-bottom: none;
      background: transparent;
      padding: 7px 15px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 7px;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 13.5px;
      font-weight: 800;
      color: var(--text-main);
      text-shadow: var(--text-shadow);
      letter-spacing: -0.01em;
    }

    .brand-emblem {
      width: 22px;
      height: 22px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dot-wrap {
      width: 17px;
      height: 17px;
      border-radius: 50%;
      background: #88C9B9;
      border: 1.5px solid #232220;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .dot-wrap.recording {
      background: rgba(226, 114, 91, 0.25);
      border-color: #232220;
    }
    .dot-wrap.paused {
      background: #E5DEC9;
      border-color: #232220;
    }

    .dot {
      width: 7.5px;
      height: 7.5px;
      border-radius: 50%;
      background: #232220;
    }
    .dot.recording {
      background: #E2725B;
      box-shadow: 0 0 8px rgba(226, 114, 91, 0.85);
      animation: pulse 1.25s infinite;
    }
    .dot.paused {
      background: #7C93A6;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.45; transform: scale(1.25); }
    }

    .status-tag {
      font-family: "Segoe Print", "Bradley Hand", cursive, sans-serif;
      font-size: 10.5px;
      font-weight: 700;
      padding: 1.5px 8px;
      border-radius: 999px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      border: 1.5px solid #232220;
      box-shadow: 1px 1px 0px #232220;
    }
    .tag-live {
      background: #E2725B;
      color: #FAF7F2;
    }
    .tag-paused {
      background: #E5DEC9;
      color: #232220;
    }
    .tag-ready {
      background: #88C9B9;
      color: #232220;
    }

    .timer {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 800;
      color: var(--text-main);
      background: var(--hud-pill-bg);
      border: 1.5px solid var(--hud-pill-border);
      box-shadow: var(--hud-pill-shadow);
      padding: 2px 8px;
      border-radius: 999px;
    }

    .controls-cluster {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
    }

    .lang-select {
      background: var(--hud-pill-bg);
      color: var(--text-main);
      border: 1.5px solid var(--hud-pill-border);
      box-shadow: var(--hud-pill-shadow);
      border-radius: 9px;
      padding: 3.5px 7px;
      font-size: 10.5px;
      font-weight: 700;
      outline: none;
      cursor: pointer;
      max-width: 132px;
      transition: all 0.14s ease;
    }
    .lang-select:hover, .lang-select:focus {
      background: var(--hud-pill-hover);
    }
    .lang-select option {
      background: #FAF7F2;
      color: #232220;
      text-shadow: none;
    }

    .btn {
      background: var(--hud-pill-bg);
      border: 1.5px solid var(--hud-pill-border);
      box-shadow: var(--hud-pill-shadow);
      color: var(--text-main);
      text-shadow: var(--text-shadow);
      border-radius: 9px;
      padding: 3.5px 9px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      transition: transform 0.12s ease, background 0.12s ease;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .btn:hover {
      background: var(--hud-pill-hover);
      transform: translate(-0.5px, -0.5px);
    }
    .btn-warn {
      background: #E5DEC9;
      border-color: #232220;
      color: #232220;
    }
    .btn-danger {
      background: #E2725B;
      border-color: #232220;
      color: #FAF7F2;
    }
    .btn-danger:hover {
      background: #cf5e47;
    }

    /* Transcript Feed Area */
    .feed-box {
      max-height: 190px;
      overflow-y: auto;
      padding: 10px 13px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      scrollbar-width: thin;
      scrollbar-color: #7C93A6 transparent;
    }
    .hud-card.side-mode .feed-box {
      max-height: 400px;
    }

    /* Compact Idle/Listening Banner */
    .empty-state {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 9px 14px;
      color: var(--text-sub);
      text-shadow: var(--text-shadow);
      font-size: 12.5px;
      font-weight: 600;
      line-height: 1.45;
      text-align: center;
      background: rgba(229, 222, 201, 0.45);
      border: 1px dashed var(--hud-divider);
      border-radius: 12px;
    }
    .hud-card.theme-clear .empty-state {
      background: rgba(250, 247, 242, 0.06);
    }
    .wave-bars {
      display: inline-flex;
      align-items: center;
      gap: 2.5px;
      height: 14px;
      flex-shrink: 0;
    }
    .wave-bar {
      width: 3px;
      height: 6px;
      border-radius: 999px;
      background: #3B7A9E;
      animation: waveAnim 1.2s ease-in-out infinite;
    }
    .hud-card.theme-clear .wave-bar {
      background: #88C9B9;
    }
    .wave-bar:nth-child(2) {
      height: 13px;
      background: #E2725B;
      animation-delay: 0.2s;
    }
    .wave-bar:nth-child(3) {
      height: 8px;
      background: #88C9B9;
      animation-delay: 0.4s;
    }
    @keyframes waveAnim {
      0%, 100% { transform: scaleY(0.6); opacity: 0.7; }
      50% { transform: scaleY(1.18); opacity: 1; }
    }

    /* Hand-Inked Scrapbook Speech Turn Card */
    .turn-item {
      flex-shrink: 0;
      background: var(--hud-turn-bg);
      border: 1.5px solid var(--hud-turn-border);
      border-left: 5px solid #88C9B9;
      border-radius: 13px;
      padding: 8px 12px;
      font-size: 13.5px;
      line-height: 1.45;
      box-shadow: var(--hud-turn-shadow);
      transition: background 0.15s ease;
    }
    .turn-item.spk-2 { border-left-color: #7C93A6; }
    .turn-item.spk-3 { border-left-color: #E2725B; }
    .turn-item.spk-4 { border-left-color: #3B7A9E; }

    .turn-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
      gap: 8px;
    }
    .turn-speaker {
      display: inline-block;
      padding: 1px 8px;
      border-radius: 6px;
      border: 1px solid #232220;
      background: #88C9B9;
      color: #232220;
      font-weight: 800;
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .turn-item.spk-2 .turn-speaker {
      background: #7C93A6;
      color: #FAF7F2;
    }
    .turn-item.spk-3 .turn-speaker {
      background: #E2725B;
      color: #FAF7F2;
    }
    .turn-item.spk-4 .turn-speaker {
      background: #E5DEC9;
      color: #232220;
    }

    .turn-time {
      color: #232220;
      background: #E5DEC9;
      border: 1px solid rgba(35, 34, 32, 0.35);
      padding: 1px 6px;
      border-radius: 999px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10px;
      font-weight: 700;
    }
    .hud-card.theme-clear .turn-time {
      background: rgba(250, 247, 242, 0.16);
      color: #FAF7F2;
      border-color: rgba(250, 247, 242, 0.3);
    }

    .turn-text {
      color: var(--text-main);
      text-shadow: var(--text-shadow);
      font-weight: 600;
      word-break: break-word;
    }
    .turn-trans {
      margin-top: 6px;
      padding: 5px 9px;
      border-radius: 8px;
      background: #E5DEC9;
      border: 1px dashed rgba(35, 34, 32, 0.38);
      color: #3B7A9E;
      font-size: 12.5px;
      font-weight: 700;
    }
    .hud-card.theme-clear .turn-trans {
      background: rgba(136, 201, 185, 0.16);
      border-color: rgba(136, 201, 185, 0.45);
      color: #88C9B9;
    }

    .interim-box {
      flex-shrink: 0;
      background: #E5DEC9;
      border: 1.5px dashed #232220;
      border-left: 5px solid #E2725B;
      border-radius: 13px;
      padding: 8px 12px;
      font-size: 13.5px;
      color: #232220;
      font-weight: 700;
    }
    .hud-card.theme-clear .interim-box {
      background: rgba(226, 114, 91, 0.22);
      border-color: rgba(250, 247, 242, 0.4);
      border-left-color: #E2725B;
      color: #FAF7F2;
    }

    .scroll-resume-btn {
      position: absolute;
      bottom: 10px;
      left: 50%;
      transform: translateX(-50%);
      background: #88C9B9;
      color: #232220;
      border: 1.5px solid #232220;
      border-radius: 999px;
      padding: 5px 14px;
      font-size: 11px;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 2.5px 2.5px 0px #232220;
    }
  `;
  shadow.appendChild(style);

  const card = document.createElement('div');
  card.className = 'hud-card';
  shadow.appendChild(card);

  // TrustedTypes-safe SVG Hexagonal Coastal Emblem helper (zero innerHTML)
  function createCoastalEmblemSvg(): SVGSVGElement {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '22');
    svg.setAttribute('height', '22');
    svg.setAttribute('viewBox', '0 0 40 40');
    svg.setAttribute('fill', 'none');

    const poly = (pts: string, fill: string, sw = '1.6') => {
      const p = document.createElementNS(ns, 'polygon');
      p.setAttribute('points', pts);
      p.setAttribute('fill', fill);
      p.setAttribute('stroke', '#232220');
      p.setAttribute('stroke-width', sw);
      p.setAttribute('stroke-linejoin', 'round');
      return p;
    };

    svg.appendChild(poly('20,2 36,11 36,29 20,38 4,29 4,11', '#FAF7F2', '2'));
    svg.appendChild(poly('20,2 36,11 20,20 4,11', '#88C9B9'));
    svg.appendChild(poly('4,11 20,20 20,38 4,29', '#7C93A6'));
    svg.appendChild(poly('36,11 36,29 20,38 20,20', '#E2725B'));

    const vHalo = document.createElementNS(ns, 'path');
    vHalo.setAttribute('d', 'M12.5 13.5L20 28.5L27.5 13.5');
    vHalo.setAttribute('stroke', '#FAF7F2');
    vHalo.setAttribute('stroke-width', '4.6');
    vHalo.setAttribute('stroke-linecap', 'round');
    vHalo.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(vHalo);

    const vInk = document.createElementNS(ns, 'path');
    vInk.setAttribute('d', 'M12.5 13.5L20 28.5L27.5 13.5');
    vInk.setAttribute('stroke', '#232220');
    vInk.setAttribute('stroke-width', '2.4');
    vInk.setAttribute('stroke-linecap', 'round');
    vInk.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(vInk);

    return svg;
  }

  // Unified Single-Row Hand-Inked Coastal Header Bar
  const header = document.createElement('div');
  header.className = 'hud-header';

  const brand = document.createElement('div');
  brand.className = 'brand';

  const emblemWrap = document.createElement('span');
  emblemWrap.className = 'brand-emblem';
  emblemWrap.appendChild(createCoastalEmblemSvg());

  const dotWrap = document.createElement('div');
  dotWrap.className = 'dot-wrap';
  const dot = document.createElement('div');
  dot.className = 'dot';
  dotWrap.appendChild(dot);

  const titleSpan = document.createElement('span');
  titleSpan.textContent = 'Vinxa Live';

  const statusTag = document.createElement('span');
  statusTag.className = 'status-tag tag-ready';
  statusTag.textContent = 'Ready';

  const timerSpan = document.createElement('span');
  timerSpan.className = 'timer';
  timerSpan.style.display = 'none';
  timerSpan.textContent = '00:00';

  brand.append(emblemWrap, dotWrap, titleSpan, statusTag, timerSpan);

  const controlsCluster = document.createElement('div');
  controlsCluster.className = 'controls-cluster';

  // Compact Spoken Language Selector (TrustedTypes-safe DOM creation)
  const HUD_SPOKEN_OPTIONS: Array<[string, string]> = [
    ['multi', '🌐 Auto Multi'],
    ['hi', '🇮🇳 Hindi'],
    ['en-IN', '🇮🇳 English (IN)'],
    ['en-US', '🇺🇸 English (US)'],
    ['ja', '🇯🇵 Japanese'],
    ['es', '🇪🇸 Spanish'],
    ['fr', '🇫🇷 French'],
    ['de', '🇩🇪 German'],
    ['pt', '🇧🇷 Portuguese'],
    ['it', '🇮🇹 Italian'],
    ['ru', '🇷🇺 Russian'],
    ['zh', '🇨🇳 Chinese'],
    ['ko', '🇰🇷 Korean']
  ];
  const spokenSelect = document.createElement('select');
  spokenSelect.className = 'lang-select';
  spokenSelect.title = 'Spoken Audio Language';
  for (const [val, label] of HUD_SPOKEN_OPTIONS) {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = label;
    spokenSelect.appendChild(opt);
  }
  spokenSelect.addEventListener('mousedown', (e) => e.stopPropagation());
  spokenSelect.addEventListener('change', (e) => {
    e.stopPropagation();
    spokenLanguage = spokenSelect.value;
    chrome.storage.local.set({ selectedLanguage: spokenLanguage });
    chrome.runtime.sendMessage({
      type: 'SWITCH_MEETING_LANGUAGE',
      meetingId: activeMeetingId,
      language: spokenLanguage
    });
  });

  // Compact Live Translation Selector (TrustedTypes-safe DOM creation)
  const HUD_TRANS_OPTIONS: Array<[string, string]> = [
    ['ORIGINAL', '💬 No Translation'],
    ['Hindi (हिन्दी)', '→ 🇮🇳 Hindi'],
    ['English', '→ 🇺🇸 English'],
    ['Japanese (日本語)', '→ 🇯🇵 Japanese'],
    ['Spanish (Español)', '→ 🇪🇸 Spanish'],
    ['French (Français)', '→ 🇫🇷 French'],
    ['German (Deutsch)', '→ 🇩🇪 German'],
    ['Portuguese (Português)', '→ 🇧🇷 Portuguese'],
    ['Arabic (العربية)', '→ 🇸🇦 Arabic'],
    ['Chinese (中文)', '→ 🇨🇳 Chinese'],
    ['Russian (Русский)', '→ 🇷🇺 Russian']
  ];
  const transSelect = document.createElement('select');
  transSelect.className = 'lang-select';
  transSelect.title = 'Live On-Screen Bilingual Translation';
  for (const [val, label] of HUD_TRANS_OPTIONS) {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = label;
    transSelect.appendChild(opt);
  }
  transSelect.addEventListener('mousedown', (e) => e.stopPropagation());
  transSelect.addEventListener('change', (e) => {
    e.stopPropagation();
    targetTranslation = transSelect.value;
    Object.keys(translationsCache).forEach((k) => delete translationsCache[k]);
    pendingTranslations.clear();
    chrome.runtime.sendMessage({
      type: 'SET_TRANSLATION_LANGUAGE',
      targetTranslation
    });
    triggerLiveTranslations();
    renderFeed();
  });

  const themeBtn = document.createElement('button');
  themeBtn.className = 'btn';
  themeBtn.title = 'Cycle Coastal HUD Surface (Parchment / Cream Veil / Sea Veil)';
  themeBtn.textContent = '📜 Paper';
  themeBtn.addEventListener('mousedown', (e) => e.stopPropagation());
  themeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (glassTheme === 'frost') {
      glassTheme = 'daylight';
    } else if (glassTheme === 'daylight') {
      glassTheme = 'clear';
    } else {
      glassTheme = 'frost';
    }
    applyGlassTheme();
    chrome.storage.local.set({ hudGlassTheme: glassTheme });
  });

  function applyGlassTheme() {
    card.classList.remove('theme-daylight', 'theme-clear');
    if (glassTheme === 'daylight') {
      card.classList.add('theme-daylight');
      themeBtn.textContent = '☀️ Veil';
    } else if (glassTheme === 'clear') {
      card.classList.add('theme-clear');
      themeBtn.textContent = '🌊 Clear';
    } else {
      themeBtn.textContent = '📜 Paper';
    }
  }

  const pauseResumeBtn = document.createElement('button');
  pauseResumeBtn.className = 'btn btn-warn';
  pauseResumeBtn.style.display = 'none';
  pauseResumeBtn.textContent = '⏸ Pause';
  pauseResumeBtn.addEventListener('mousedown', (e) => e.stopPropagation());
  pauseResumeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const actionType = isPaused ? 'RESUME_CAPTURE' : 'PAUSE_CAPTURE';
    chrome.runtime.sendMessage({ type: actionType }, (res) => {
      if (res && typeof res.isPaused === 'boolean') {
        isPaused = res.isPaused;
        renderOverlay();
      }
    });
  });

  const stopBtn = document.createElement('button');
  stopBtn.className = 'btn btn-danger';
  stopBtn.style.display = 'none';
  stopBtn.textContent = '⏹ Stop';
  stopBtn.addEventListener('mousedown', (e) => e.stopPropagation());
  stopBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    stopBtn.textContent = 'Saving...';
    chrome.runtime.sendMessage({ type: 'STOP_CAPTURE_FROM_OVERLAY' });
  });

  const copyBtn = document.createElement('button');
  copyBtn.className = 'btn';
  copyBtn.title = 'Copy Live Transcript to Clipboard';
  copyBtn.textContent = 'Copy';
  copyBtn.addEventListener('mousedown', (e) => e.stopPropagation());
  copyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (segments.length === 0) return;
    const text = segments
      .map((s) => {
        const tr =
          targetTranslation !== 'ORIGINAL' && translationsCache[s.id]
            ? `\n  [${targetTranslation}]: ${translationsCache[s.id]}`
            : '';
        return `[${formatTime(s.startMs)}] ${s.speakerName}: ${s.text}${tr}`;
      })
      .join('\n');
    navigator.clipboard.writeText(text);
    copyBtn.textContent = '✓ Copied';
    setTimeout(() => {
      copyBtn.textContent = 'Copy';
    }, 1500);
  });

  const downloadBtn = document.createElement('button');
  downloadBtn.className = 'btn';
  downloadBtn.title = 'Save Live Transcript Notes';
  downloadBtn.textContent = '↓ Save';
  downloadBtn.addEventListener('mousedown', (e) => e.stopPropagation());
  downloadBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (segments.length === 0) return;
    const lines = [
      `# ${document.title || 'Live Meeting Transcript'}`,
      `- **Platform:** ${platform}`,
      `- **Exported:** ${new Date().toLocaleString()}`,
      '',
      '## Meeting Transcript',
      ...segments.map((s) => {
        const tr =
          targetTranslation !== 'ORIGINAL' && translationsCache[s.id]
            ? `\n  - *${targetTranslation}:* ${translationsCache[s.id]}`
            : '';
        return `- **[${formatTime(s.startMs)}] ${s.speakerName}:** ${s.text}${tr}`;
      })
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vinxa-live-transcript-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  });

  const dockBtn = document.createElement('button');
  dockBtn.className = 'btn';
  dockBtn.title = 'Switch between Bottom Subtitle Bar and Right Side Panel';
  dockBtn.textContent = '◫ Side';
  dockBtn.addEventListener('mousedown', (e) => e.stopPropagation());
  dockBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    dockMode = dockMode === 'bottom' ? 'side' : 'bottom';
    if (dockMode === 'side') {
      card.classList.add('side-mode');
      dockBtn.textContent = '◓ Bottom';
    } else {
      card.classList.remove('side-mode');
      dockBtn.textContent = '◫ Side';
    }
    applyDockPosition();
  });

  const dashBtn = document.createElement('button');
  dashBtn.className = 'btn';
  dashBtn.title = 'Open Vinxa Web Workspace';
  dashBtn.textContent = '↗';
  dashBtn.addEventListener('mousedown', (e) => e.stopPropagation());
  dashBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD_TAB', meetingId: activeMeetingId });
  });

  const minBtn = document.createElement('button');
  minBtn.className = 'btn';
  minBtn.title = 'Minimize / Expand On-Screen Captions';
  minBtn.textContent = '—';
  minBtn.addEventListener('mousedown', (e) => e.stopPropagation());
  minBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    isMinimized = !isMinimized;
    renderOverlay();
  });

  controlsCluster.append(
    spokenSelect,
    transSelect,
    themeBtn,
    pauseResumeBtn,
    stopBtn,
    copyBtn,
    downloadBtn,
    dockBtn,
    dashBtn,
    minBtn
  );
  header.append(brand, controlsCluster);
  card.appendChild(header);

  // Transcript Feed Area
  const feedBox = document.createElement('div');
  feedBox.className = 'feed-box';
  let lastManualUserWheelAt = 0;

  feedBox.addEventListener(
    'wheel',
    (e) => {
      if (e.deltaY < 0) {
        lastManualUserWheelAt = Date.now();
        userScrolledUp = true;
        resumeScrollBtn.style.display = segments.length > 0 ? 'block' : 'none';
      } else {
        const dist = feedBox.scrollHeight - feedBox.scrollTop - feedBox.clientHeight;
        if (dist <= 50) {
          userScrolledUp = false;
          resumeScrollBtn.style.display = 'none';
        }
      }
    },
    { passive: true }
  );

  feedBox.addEventListener('scroll', () => {
    const dist = feedBox.scrollHeight - feedBox.scrollTop - feedBox.clientHeight;
    if (dist <= 35) {
      userScrolledUp = false;
      resumeScrollBtn.style.display = 'none';
    } else if (Date.now() - lastManualUserWheelAt < 1500 && dist > 55) {
      userScrolledUp = true;
      resumeScrollBtn.style.display = segments.length > 0 ? 'block' : 'none';
    }
  });
  card.appendChild(feedBox);

  const resumeScrollBtn = document.createElement('button');
  resumeScrollBtn.className = 'scroll-resume-btn';
  resumeScrollBtn.style.display = 'none';
  resumeScrollBtn.textContent = '↓ Latest Live Speech';
  resumeScrollBtn.addEventListener('click', () => {
    userScrolledUp = false;
    resumeScrollBtn.style.display = 'none';
    feedBox.scrollTop = feedBox.scrollHeight;
  });
  card.appendChild(resumeScrollBtn);

  // Dragging logic for header
  let isDragging = false;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  header.addEventListener('mousedown', (e) => {
    isDragging = true;
    const rect = host.getBoundingClientRect();
    host.style.transform = 'none';
    host.style.left = `${rect.left}px`;
    host.style.top = `${rect.top}px`;
    host.style.bottom = 'auto';
    host.style.right = 'auto';
    dragOffsetX = e.clientX - rect.left;
    dragOffsetY = e.clientY - rect.top;
  });
  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    host.style.left = `${Math.max(10, e.clientX - dragOffsetX)}px`;
    host.style.top = `${Math.max(10, e.clientY - dragOffsetY)}px`;
  });
  window.addEventListener('mouseup', () => {
    isDragging = false;
  });

  function clearChildren(el: HTMLElement) {
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function formatTime(ms: number) {
    const totalSec = Math.floor((ms || 0) / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  function getSpeakerColorClass(speakerKey: string): string {
    if (speakerKey === 'speaker-2') return 'spk-2';
    if (speakerKey === 'speaker-3') return 'spk-3';
    if (speakerKey === 'speaker-4') return 'spk-4';
    return 'spk-1';
  }

  function triggerLiveTranslations() {
    if (targetTranslation === 'ORIGINAL' || segments.length === 0) return;
    const untranslated = segments.filter(
      (s) => !translationsCache[s.id] && !pendingTranslations.has(s.id)
    );
    if (untranslated.length === 0) return;

    untranslated.forEach((s) => pendingTranslations.add(s.id));
    const texts = untranslated.map((s) => s.text);

    chrome.runtime.sendMessage(
      {
        type: 'TRANSLATE_LIVE_TEXT',
        texts,
        targetLanguage: targetTranslation
      },
      (res) => {
        if (res?.success && Array.isArray(res.translations)) {
          untranslated.forEach((s, idx) => {
            translationsCache[s.id] = res.translations[idx] || s.text;
            pendingTranslations.delete(s.id);
          });
          renderFeed();
        } else {
          untranslated.forEach((s) => pendingTranslations.delete(s.id));
        }
      }
    );
  }

  function createWaveIndicator(): HTMLElement {
    const wrap = document.createElement('span');
    wrap.className = 'wave-bars';
    for (let i = 0; i < 3; i++) {
      const b = document.createElement('span');
      b.className = 'wave-bar';
      wrap.appendChild(b);
    }
    return wrap;
  }

  function renderFeed() {
    if (segments.length === 0 && !interimText) {
      clearChildren(feedBox);
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.appendChild(createWaveIndicator());

      const msg = document.createElement('span');
      if (!isAuthenticated && !isRecording) {
        msg.textContent =
          'Sign in via the Vinxa toolbar icon to enable live on-screen captions & translations.';
      } else if (isRecording && isPaused) {
        msg.textContent = 'Live transcription paused — Click "▶ Resume" above to continue.';
      } else if (isRecording) {
        msg.textContent =
          'Listening live — Speak in your meeting and real-time captions will stream right here.';
      } else {
        msg.textContent =
          'Ready for live captions — Click the Vinxa toolbar icon and press "Start Meeting Capture".';
      }
      empty.appendChild(msg);
      feedBox.appendChild(empty);
      return;
    }

    // Remove empty-state placeholder if present
    const emptyEl = feedBox.querySelector('.empty-state');
    if (emptyEl) emptyEl.remove();

    const sliceCount = dockMode === 'side' ? -25 : -12;
    const visibleSegments = segments.slice(sliceCount);
    const visibleIds = new Set(visibleSegments.map((s) => s.id));

    // Remove turn items that scrolled out of the visible window
    const existingTurns = Array.from(feedBox.querySelectorAll<HTMLElement>('.turn-item'));
    const existingById = new Map<string, HTMLElement>();
    for (const el of existingTurns) {
      const id = el.getAttribute('data-seg-id') || '';
      if (!id || !visibleIds.has(id)) {
        el.remove();
      } else {
        existingById.set(id, el);
      }
    }

    const interimNode = feedBox.querySelector<HTMLElement>('.interim-box');

    visibleSegments.forEach((seg) => {
      const colorClass = getSpeakerColorClass(seg.speakerKey || 'speaker-1');
      let item = existingById.get(seg.id);
      if (!item) {
        item = document.createElement('div');
        item.setAttribute('data-seg-id', seg.id);
        item.className = `turn-item ${colorClass}`;

        const turnHeader = document.createElement('div');
        turnHeader.className = 'turn-header';

        const spk = document.createElement('span');
        spk.className = 'turn-speaker';
        spk.textContent = resolveHudSpeakerDisplayName(seg);

        const tm = document.createElement('span');
        tm.className = 'turn-time';
        tm.textContent = formatTime(seg.startMs);

        turnHeader.append(spk, tm);

        const txt = document.createElement('div');
        txt.className = 'turn-text';
        txt.textContent = seg.text;

        item.append(turnHeader, txt);
        if (interimNode) {
          feedBox.insertBefore(item, interimNode);
        } else {
          feedBox.appendChild(item);
        }
      } else {
        // Update speaker name or text in-place only if changed
        const spk = item.querySelector('.turn-speaker');
        const nextSpeaker = resolveHudSpeakerDisplayName(seg);
        if (spk && spk.textContent !== nextSpeaker) spk.textContent = nextSpeaker;
        const txt = item.querySelector('.turn-text');
        if (txt && txt.textContent !== seg.text) txt.textContent = seg.text;
      }

      // Reconcile translation line
      let trans = item.querySelector<HTMLElement>('.turn-trans');
      if (targetTranslation !== 'ORIGINAL' && translationsCache[seg.id]) {
        const expectedTrans = `🌐 ${translationsCache[seg.id]}`;
        if (!trans) {
          trans = document.createElement('div');
          trans.className = 'turn-trans';
          trans.textContent = expectedTrans;
          item.appendChild(trans);
        } else if (trans.textContent !== expectedTrans) {
          trans.textContent = expectedTrans;
        }
      } else if (trans) {
        trans.remove();
      }
    });

    if (interimText && !isPaused) {
      const liveSpeaker =
        activeSpeakingJoinee ||
        (detectedJoinees.length > 0 ? detectedJoinees[0] : null) ||
        (segments.length > 0 ? resolveHudSpeakerDisplayName(segments[segments.length - 1]) : 'Live Speaker');
      const expectedInterim = `🎙️ ${liveSpeaker}: ${interimText}`;
      if (!interimNode) {
        const interim = document.createElement('div');
        interim.className = 'interim-box';
        interim.textContent = expectedInterim;
        feedBox.appendChild(interim);
      } else {
        if (interimNode.textContent !== expectedInterim) {
          interimNode.textContent = expectedInterim;
        }
        if (feedBox.lastElementChild !== interimNode) {
          feedBox.appendChild(interimNode);
        }
      }
    } else if (interimNode) {
      interimNode.remove();
    }

    if (!userScrolledUp || Date.now() - lastManualUserWheelAt > 8000) {
      userScrolledUp = false;
      resumeScrollBtn.style.display = 'none';
      feedBox.scrollTop = feedBox.scrollHeight;
      requestAnimationFrame(() => {
        if (!userScrolledUp) {
          feedBox.scrollTop = feedBox.scrollHeight;
        }
      });
    }
  }

  function renderOverlay() {
    if (spokenSelect.value !== spokenLanguage) {
      spokenSelect.value = spokenLanguage;
    }
    if (transSelect.value !== targetTranslation) {
      transSelect.value = targetTranslation;
    }

    if (isMinimized) {
      card.classList.add('minimized');
      feedBox.style.display = 'none';
      dockBtn.style.display = 'none';
      spokenSelect.style.display = 'none';
      transSelect.style.display = 'none';
      themeBtn.style.display = 'none';
      minBtn.textContent = 'Expand ▢';
      const latestText =
        interimText ||
        (segments.length > 0 ? segments[segments.length - 1].text : 'Vinxa Live');
      titleSpan.textContent =
        latestText.length > 42 ? latestText.substring(0, 42) + '…' : latestText;
    } else {
      card.classList.remove('minimized');
      feedBox.style.display = 'flex';
      dockBtn.style.display = 'inline-flex';
      spokenSelect.style.display = 'inline-block';
      transSelect.style.display = 'inline-block';
      themeBtn.style.display = 'inline-flex';
      minBtn.textContent = '—';
      titleSpan.textContent = 'Vinxa Live';
    }

    if (isRecording) {
      timerSpan.style.display = 'inline-block';
      pauseResumeBtn.style.display = 'inline-flex';
      stopBtn.style.display = 'inline-flex';
      stopBtn.textContent = '⏹ Stop';

      if (isPaused) {
        dotWrap.className = 'dot-wrap paused';
        dot.className = 'dot paused';
        statusTag.className = 'status-tag tag-paused';
        statusTag.textContent = 'Paused';
        pauseResumeBtn.textContent = '▶ Resume';
      } else {
        dotWrap.className = 'dot-wrap recording';
        dot.className = 'dot recording';
        statusTag.className = 'status-tag tag-live';
        statusTag.textContent = 'LIVE';
        pauseResumeBtn.textContent = '⏸ Pause';
      }
    } else {
      dotWrap.className = 'dot-wrap';
      dot.className = 'dot';
      timerSpan.style.display = 'none';
      pauseResumeBtn.style.display = 'none';
      stopBtn.style.display = 'none';
      statusTag.className = 'status-tag tag-ready';
      statusTag.textContent = isAuthenticated ? 'Ready' : 'Sign In';
    }

    copyBtn.style.display = !isMinimized && segments.length > 0 ? 'inline-flex' : 'none';
    downloadBtn.style.display = !isMinimized && segments.length > 0 ? 'inline-flex' : 'none';

    renderFeed();
  }

  const timerInterval = setInterval(() => {
    scanMeetingJoineesFromDom();
    if (isRecording && !isPaused && startTime) {
      const totalSec = Math.max(0, Math.floor((Date.now() - startTime) / 1000));
      const m = Math.floor(totalSec / 60)
        .toString()
        .padStart(2, '0');
      const s = (totalSec % 60).toString().padStart(2, '0');
      timerSpan.textContent = `${m}:${s}`;
    }
  }, 1000);
  setTimeout(scanMeetingJoineesFromDom, 500);

  window.addEventListener(
    'vinxa-hud-cleanup',
    () => {
      clearInterval(timerInterval);
    },
    { once: true }
  );

  chrome.storage.local.get(['hudGlassTheme'], (data) => {
    if (
      data.hudGlassTheme === 'frost' ||
      data.hudGlassTheme === 'daylight' ||
      data.hudGlassTheme === 'clear'
    ) {
      glassTheme = data.hudGlassTheme;
      applyGlassTheme();
    }
  });

  function renderInterimOnly() {
    if (isMinimized) {
      const latestText =
        interimText ||
        (segments.length > 0 ? segments[segments.length - 1].text : 'Vinxa Live');
      titleSpan.textContent =
        latestText.length > 42 ? latestText.substring(0, 42) + '…' : latestText;
      return;
    }

    const emptyEl = feedBox.querySelector('.empty-state');
    if (emptyEl && interimText) {
      emptyEl.remove();
    } else if (!emptyEl && segments.length === 0 && !interimText) {
      renderFeed();
      return;
    }

    const interimNode = feedBox.querySelector<HTMLElement>('.interim-box');
    if (interimText && !isPaused) {
      const liveSpeaker =
        activeSpeakingJoinee ||
        (detectedJoinees.length > 0 ? detectedJoinees[0] : null) ||
        (segments.length > 0 ? resolveHudSpeakerDisplayName(segments[segments.length - 1]) : 'Live Speaker');
      const expectedInterim = `🎙️ ${liveSpeaker}: ${interimText}`;
      if (!interimNode) {
        const interim = document.createElement('div');
        interim.className = 'interim-box';
        interim.textContent = expectedInterim;
        feedBox.appendChild(interim);
      } else {
        if (interimNode.textContent !== expectedInterim) {
          interimNode.textContent = expectedInterim;
        }
        if (feedBox.lastElementChild !== interimNode) {
          feedBox.appendChild(interimNode);
        }
      }
      if (!userScrolledUp || Date.now() - lastManualUserWheelAt > 8000) {
        userScrolledUp = false;
        resumeScrollBtn.style.display = 'none';
        feedBox.scrollTop = feedBox.scrollHeight;
      }
    } else if (interimNode) {
      interimNode.remove();
    }
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'LIVE_INTERIM_ONLY') {
      if (msg.meetingId && activeMeetingId && msg.meetingId !== activeMeetingId) return;
      if (typeof msg.activeSpeaker === 'string' && msg.activeSpeaker.trim()) {
        activeSpeakingJoinee = msg.activeSpeaker.trim();
      }
      interimText = typeof msg.interimText === 'string' ? msg.interimText : '';
      renderInterimOnly();
    } else if (msg.type === 'LIVE_TRANSCRIPT_UPDATE') {
      isRecording = msg.state === 'RECORDING';
      if (typeof msg.isPaused === 'boolean') isPaused = msg.isPaused;
      if (msg.meetingId && msg.meetingId !== activeMeetingId) {
        activeMeetingId = msg.meetingId;
        segments = [];
        interimText = '';
        userScrolledUp = false;
        clearChildren(feedBox);
      }
      if (msg.state === 'IDLE') {
        segments = [];
        interimText = '';
        userScrolledUp = false;
        clearChildren(feedBox);
      }
      startTime = msg.startTime || startTime;
      if (typeof msg.isAuthenticated === 'boolean') isAuthenticated = msg.isAuthenticated;
      if (msg.userEmail) currentUserEmail = msg.userEmail;
      if (Array.isArray(msg.joinees) && msg.joinees.length > 0 && detectedJoinees.length === 0) {
        detectedJoinees = msg.joinees;
      }
      if (Array.isArray(msg.segments)) segments = msg.segments;
      if (typeof msg.interimText === 'string') interimText = msg.interimText;
      if (msg.selectedLanguage) {
        spokenLanguage = msg.selectedLanguage;
      }
      if (msg.targetTranslation && msg.targetTranslation !== targetTranslation) {
        targetTranslation = msg.targetTranslation;
        Object.keys(translationsCache).forEach((k) => delete translationsCache[k]);
        pendingTranslations.clear();
      }
      triggerLiveTranslations();
      renderOverlay();
    } else if (msg.type === 'RESET_HUD_POSITION_ON_SCREEN') {
      isMinimized = false;
      dockMode = 'bottom';
      card.classList.remove('side-mode');
      dockBtn.textContent = '◫ Side';
      applyDockPosition();
      renderOverlay();
    }
  });

  chrome.storage.onChanged.addListener((changes) => {
    let changed = false;
    if (changes.recordingState) {
      isRecording = changes.recordingState.newValue === 'RECORDING';
      changed = true;
    }
    if (changes.isPaused !== undefined) {
      isPaused = Boolean(changes.isPaused.newValue);
      changed = true;
    }
    if (changes.authToken) {
      isAuthenticated = Boolean(changes.authToken.newValue);
      changed = true;
    }
    if (changes.activeMeetingId) {
      if (changes.activeMeetingId.newValue !== activeMeetingId) {
        segments = [];
        interimText = '';
        userScrolledUp = false;
        clearChildren(feedBox);
      }
      activeMeetingId = changes.activeMeetingId.newValue;
      changed = true;
    }
    if (changes.activeStartTime) {
      startTime = changes.activeStartTime.newValue;
      changed = true;
    }
    if (changes.liveSegments && Array.isArray(changes.liveSegments.newValue)) {
      segments = changes.liveSegments.newValue;
      triggerLiveTranslations();
      changed = true;
    }
    if (changes.liveInterimText !== undefined) {
      interimText = changes.liveInterimText.newValue || '';
      changed = true;
    }
    if (changes.selectedLanguage && changes.selectedLanguage.newValue) {
      spokenLanguage = changes.selectedLanguage.newValue;
    }
    if (changes.targetTranslation && changes.targetTranslation.newValue) {
      targetTranslation = changes.targetTranslation.newValue;
      Object.keys(translationsCache).forEach((k) => delete translationsCache[k]);
      pendingTranslations.clear();
      triggerLiveTranslations();
      changed = true;
    }
    if (changed) renderOverlay();
  });

  chrome.runtime.sendMessage({ type: 'GET_STATUS' }, (res) => {
    if (res) {
      isRecording = res.state === 'RECORDING';
      isPaused = Boolean(res.isPaused);
      activeMeetingId = res.meetingId || null;
      startTime = res.startTime || null;
      isAuthenticated = Boolean(res.isAuthenticated);
      if (res.userEmail) currentUserEmail = res.userEmail;
      if (Array.isArray(res.segments)) segments = res.segments;
      if (typeof res.interimText === 'string') interimText = res.interimText;
      if (res.selectedLanguage) {
        spokenLanguage = res.selectedLanguage;
      }
      if (res.targetTranslation) {
        targetTranslation = res.targetTranslation;
      }
      triggerLiveTranslations();
      renderOverlay();
    }
  });

  renderOverlay();
})();
