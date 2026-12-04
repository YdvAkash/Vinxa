import React, { useState, useEffect } from 'react';
import { MeetingPlatform } from '../adapters/types';
import {
  ExtensionEndpoints,
  getDefaultServerOrigin,
  normalizeServerOrigin,
  resolveExtensionEndpoints,
  setStoredServerOrigin
} from '../config';

const SUPPORTED_LANGUAGES = [
  { code: 'multi', label: '🌐 Auto Multi-Language (EN + HI + Global)' },
  { code: 'hi', label: '🇮🇳 Hindi (हिन्दी)' },
  { code: 'en-IN', label: '🇮🇳 English (India)' },
  { code: 'en-US', label: '🇺🇸 English (US)' },
  { code: 'ja', label: '🇯🇵 Japanese (日本語)' },
  { code: 'es', label: '🇪🇸 Spanish (Español)' },
  { code: 'fr', label: '🇫🇷 French (Français)' },
  { code: 'de', label: '🇩🇪 German (Deutsch)' },
  { code: 'pt', label: '🇧🇷 Portuguese (Português)' },
  { code: 'it', label: '🇮🇹 Italian (Italiano)' },
  { code: 'ru', label: '🇷🇺 Russian (Русский)' },
  { code: 'zh', label: '🇨🇳 Chinese (中文)' },
  { code: 'ko', label: '🇰🇷 Korean (한국어)' }
];

const TRANSLATION_LANGUAGES = [
  { code: 'ORIGINAL', label: 'Original Speech Only (No Translation)' },
  { code: 'Hindi (हिन्दी)', label: '🇮🇳 Translate On-Screen → Hindi (हिन्दी)' },
  { code: 'English', label: '🇺🇸 Translate On-Screen → English' },
  { code: 'Japanese (日本語)', label: '🇯🇵 Translate On-Screen → Japanese' },
  { code: 'Spanish (Español)', label: '🇪🇸 Translate On-Screen → Spanish' },
  { code: 'French (Français)', label: '🇫🇷 Translate On-Screen → French' },
  { code: 'German (Deutsch)', label: '🇩🇪 Translate On-Screen → German' },
  { code: 'Portuguese (Português)', label: '🇧🇷 Translate On-Screen → Portuguese' },
  { code: 'Arabic (العربية)', label: '🇸🇦 Translate On-Screen → Arabic' },
  { code: 'Chinese (中文)', label: '🇨🇳 Translate On-Screen → Chinese' },
  { code: 'Russian (Русский)', label: '🇷🇺 Translate On-Screen → Russian' }
];

function extractMeetingCodePreview(title: string, url: string): string | null {
  const meetMatch = (url + ' ' + title).match(/\b([a-z]{3}-[a-z]{4}-[a-z]{3})\b/i);
  if (meetMatch) return meetMatch[1].toLowerCase();
  const zoomMatch = url.match(/\/(?:j|wc)\/(\d{8,12})/);
  if (zoomMatch) return zoomMatch[1];
  return null;
}

export const PopupApp: React.FC = () => {
  const [platform, setPlatform] = useState<MeetingPlatform>('UNKNOWN');
  const [tabId, setTabId] = useState<number | null>(null);
  const [tabTitle, setTabTitle] = useState<string>('');
  const [tabUrl, setTabUrl] = useState<string>('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [meetingId, setMeetingId] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [hasMicPermission, setHasMicPermission] = useState<boolean>(true);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [language, setLanguage] = useState<string>('multi');
  const [targetTranslation, setTargetTranslation] = useState<string>('ORIGINAL');
  const [segmentCount, setSegmentCount] = useState<number>(0);

  // Strict Authentication State
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [showInlineAuth, setShowInlineAuth] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [emailInput, setEmailInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');

  // Dynamic Server Endpoint State (AWS EC2 or Localhost)
  const [endpoints, setEndpoints] = useState<ExtensionEndpoints>(() =>
    normalizeServerOrigin(getDefaultServerOrigin())
  );
  const [serverInput, setServerInput] = useState<string>(() => getDefaultServerOrigin());
  const [showServerEditor, setShowServerEditor] = useState<boolean>(false);

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const active = tabs[0];
      if (active?.url) {
        setTabId(active.id ?? null);
        setTabTitle(active.title || 'Meeting Tab');
        setTabUrl(active.url);

        const url = active.url.toLowerCase();
        if (url.includes('meet.google.com')) {
          setPlatform('GOOGLE_MEET');
          if (active.id) chrome.runtime.sendMessage({ type: 'ENSURE_OVERLAY', tabId: active.id });
        } else if (url.includes('teams.microsoft.com') || url.includes('teams.live.com')) {
          setPlatform('MICROSOFT_TEAMS');
          if (active.id) chrome.runtime.sendMessage({ type: 'ENSURE_OVERLAY', tabId: active.id });
        } else if (url.includes('zoom.us')) {
          setPlatform('ZOOM');
          if (active.id) chrome.runtime.sendMessage({ type: 'ENSURE_OVERLAY', tabId: active.id });
        } else {
          setPlatform('UNKNOWN');
        }
      }
    });

    // Trigger auth bridge sync on any open Vinxa dashboard tab (Localhost or EC2)
    resolveExtensionEndpoints().then((ep) => {
      setEndpoints(ep);
      setServerInput(ep.serverOrigin);
      const queryPatterns = ['http://localhost:5173/*'];
      if (!ep.isLocal) {
        queryPatterns.push(`${ep.dashboardBase}/*`);
      }
      chrome.tabs.query({ url: queryPatterns }, (dashTabs) => {
        for (const dt of dashTabs) {
          if (dt.id) {
            chrome.runtime.sendMessage({ type: 'ENSURE_OVERLAY', tabId: dt.id });
          }
        }
      });
    });

    verifyStoredAuth();

    const storageListener = (changes: { [key: string]: chrome.storage.StorageChange }) => {
      if (changes.authToken || changes.userEmail || changes.vinxaServerOrigin) {
        verifyStoredAuth();
      }
      if (changes.recordingState) {
        setIsRecording(changes.recordingState.newValue === 'RECORDING');
      }
      if (changes.isPaused !== undefined) {
        setIsPaused(Boolean(changes.isPaused.newValue));
      }
      if (changes.liveSegments && Array.isArray(changes.liveSegments.newValue)) {
        setSegmentCount(changes.liveSegments.newValue.length);
      }
    };
    chrome.storage.onChanged.addListener(storageListener);

    const statsListener = (msg: any) => {
      if (msg.type === 'AUDIO_STATS') {
        setAudioLevel(Math.min(100, Math.round(msg.rms * 300)));
      }
    };
    chrome.runtime.onMessage.addListener(statsListener);

    return () => {
      chrome.storage.onChanged.removeListener(storageListener);
      chrome.runtime.onMessage.removeListener(statsListener);
    };
  }, []);

  async function verifyStoredAuth() {
    setAuthChecking(true);
    chrome.storage.local.get(
      [
        'authToken',
        'userEmail',
        'recordingState',
        'isPaused',
        'activeMeetingId',
        'activeStartTime',
        'micPermissionGranted',
        'selectedLanguage',
        'targetTranslation',
        'liveSegments'
      ],
      async (data) => {
        if (data.recordingState === 'RECORDING') {
          setIsRecording(true);
          if (data.activeMeetingId) setMeetingId(data.activeMeetingId);
          if (data.activeStartTime) setStartTime(data.activeStartTime);
        }
        if (typeof data.isPaused === 'boolean') {
          setIsPaused(data.isPaused);
        }
        if (Array.isArray(data.liveSegments)) {
          setSegmentCount(data.liveSegments.length);
        }
        if (data.selectedLanguage) {
          setLanguage(data.selectedLanguage);
        }
        if (data.targetTranslation) {
          setTargetTranslation(data.targetTranslation);
        }
        if (data.micPermissionGranted !== undefined) {
          setHasMicPermission(Boolean(data.micPermissionGranted));
        } else {
          checkMic();
        }

        const ep = await resolveExtensionEndpoints();
        setEndpoints(ep);
        setServerInput(ep.serverOrigin);

        const token = data.authToken;
        if (!token) {
          setIsAuthenticated(false);
          setUserEmail(null);
          setAuthChecking(false);
          return;
        }

        try {
          const meRes = await fetch(`${ep.apiBase}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (meRes.ok) {
            const me = await meRes.json();
            setIsAuthenticated(true);
            setUserEmail(me.email || data.userEmail || 'Authenticated User');
          } else {
            await chrome.storage.local.remove(['authToken', 'userEmail']);
            setIsAuthenticated(false);
            setUserEmail(null);
          }
        } catch {
          setIsAuthenticated(Boolean(token));
          setUserEmail(data.userEmail || 'Authenticated User');
        } finally {
          setAuthChecking(false);
        }
      }
    );
  }

  async function checkMic() {
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const res = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        setHasMicPermission(res.state === 'granted');
      }
    } catch {}
  }

  useEffect(() => {
    if (!isRecording || isPaused) {
      return;
    }
    const interval = setInterval(() => {
      if (startTime) {
        setElapsedSec(Math.floor((Date.now() - startTime) / 1000));
      } else {
        setElapsedSec((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isRecording, isPaused, startTime]);

  async function getAuthToken(): Promise<string> {
    const stored = await chrome.storage.local.get(['authToken']);
    return stored.authToken || '';
  }

  function showFeedback(text: string) {
    setStatusFeedback(text);
    setTimeout(() => setStatusFeedback(null), 2200);
  }

  const handleSaveServerOrigin = async (customOrigin?: string) => {
    const updated = await setStoredServerOrigin(customOrigin ?? serverInput);
    setEndpoints(updated);
    setServerInput(updated.serverOrigin);
    setShowServerEditor(false);
    showFeedback(`✓ Server set to ${updated.serverOrigin}`);
    verifyStoredAuth();
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (authMode === 'signup' && passwordInput.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    setLoading(true);
    try {
      const ep = await resolveExtensionEndpoints();
      const endpoint = authMode === 'login' ? 'login' : 'register';
      const res = await fetch(`${ep.apiBase}/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.trim(), password: passwordInput })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Invalid email or password.');
      }
      const data = await res.json();
      await chrome.storage.local.set({ authToken: data.token, userEmail: data.email });
      setIsAuthenticated(true);
      setUserEmail(data.email);
      setShowInlineAuth(false);
      setEmailInput('');
      setPasswordInput('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await chrome.runtime.sendMessage({ type: 'REVOKE_EXTENSION_AUTH' });
    setIsAuthenticated(false);
    setUserEmail(null);
    setIsRecording(false);
    setIsPaused(false);
  };

  const openWebLogin = () => {
    chrome.tabs.create({ url: `${endpoints.dashboardBase}/?auth=extension` });
  };

  const handleStartCapture = async () => {
    if (!tabId || !consentGiven || !isAuthenticated) return;
    setLoading(true);
    setErrorMsg(null);

    let createdMeetingId: string | null = null;
    let token = '';
    const ep = await resolveExtensionEndpoints();

    try {
      token = await getAuthToken();
      if (!token) {
        setIsAuthenticated(false);
        throw new Error('Please sign in before starting meeting capture.');
      }

      const meetRes = await fetch(`${ep.apiBase}/meetings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: tabTitle || 'Live Meeting Session',
          platform: platform !== 'UNKNOWN' ? platform : 'GOOGLE_MEET',
          meetingUrl: tabUrl
        })
      });

      if (meetRes.status === 401 || meetRes.status === 403) {
        await handleSignOut();
        throw new Error('Your session expired. Please sign in again.');
      }

      if (!meetRes.ok) {
        throw new Error('Unable to start a new meeting session right now. Please try again.');
      }

      const meetingData = await meetRes.json();
      createdMeetingId = meetingData.id;
      setMeetingId(createdMeetingId);

      await fetch(`${ep.apiBase}/meetings/${createdMeetingId}/consent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          eventType: 'CONSENT_GRANTED',
          participantReference: 'Active Meeting Tab',
          details: 'User acknowledged participant notice in Chrome Extension popup'
        })
      });

      let ticket = '';
      try {
        const ticketRes = await fetch(
          `${ep.apiBase}/meetings/${createdMeetingId}/stream-ticket`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        if (ticketRes.ok) {
          const ticketData = await ticketRes.json();
          ticket = ticketData.ticket;
        }
      } catch {}

      chrome.runtime.sendMessage(
        {
          type: 'START_CAPTURE',
          tabId,
          platform,
          meetingId: createdMeetingId,
          ticket,
          language
        },
        (res) => {
          if (res?.success) {
            setIsRecording(true);
            setIsPaused(false);
            setStartTime(Date.now());
            setTimeout(() => window.close(), 350);
          } else {
            const err = res?.error || 'Failed starting tab audio capture';
            setErrorMsg(err);
            if (createdMeetingId && token) {
              fetch(`${ep.apiBase}/meetings/${createdMeetingId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
              }).catch(() => {});
            }
          }
        }
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Error initializing meeting capture');
      if (createdMeetingId && token) {
        fetch(`${ep.apiBase}/meetings/${createdMeetingId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => {});
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePause = () => {
    const action = isPaused ? 'RESUME_CAPTURE' : 'PAUSE_CAPTURE';
    chrome.runtime.sendMessage({ type: action }, (res) => {
      if (res && typeof res.isPaused === 'boolean') {
        setIsPaused(res.isPaused);
        showFeedback(res.isPaused ? 'Transcription Paused' : 'Transcription Resumed');
      }
    });
  };

  const handleStopCapture = async () => {
    setLoading(true);
    try {
      if (meetingId) {
        const token = await getAuthToken();
        if (token) {
          const ep = await resolveExtensionEndpoints();
          await fetch(`${ep.apiBase}/meetings/${meetingId}/stop`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
          });
        }
      }

      chrome.runtime.sendMessage({ type: 'STOP_CAPTURE' }, () => {
        setIsRecording(false);
        setIsPaused(false);
        setStartTime(null);
      });
    } catch (err: any) {
      console.warn('Stop error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyTranscriptFromStorage = () => {
    chrome.storage.local.get(['liveSegments'], (data) => {
      const segs = Array.isArray(data.liveSegments) ? data.liveSegments : [];
      if (segs.length === 0) {
        showFeedback('No transcript segments yet');
        return;
      }
      const text = segs.map((s: any) => `${s.speakerName}: ${s.text}`).join('\n');
      navigator.clipboard.writeText(text);
      showFeedback('✓ Copied Live Transcript!');
    });
  };

  const handleCenterOnScreenHud = () => {
    chrome.runtime.sendMessage({ type: 'RESET_HUD_POSITION', tabId }, () => {
      showFeedback('✓ On-Screen Captions Centered');
    });
  };

  const handleResetCapture = () => {
    setLoading(true);
    chrome.runtime.sendMessage({ type: 'RESET_CAPTURE' }, () => {
      setIsRecording(false);
      setIsPaused(false);
      setStartTime(null);
      setErrorMsg(null);
      setLoading(false);
      showFeedback('Audio Engine Reset');
    });
  };

  const handleReloadMeetingTab = () => {
    if (!tabId) return;
    setLoading(true);
    chrome.runtime.sendMessage({ type: 'RELOAD_TAB', tabId }, () => {
      setErrorMsg(null);
      setLoading(false);
      window.close();
    });
  };

  const openPermissionTab = () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('permission.html') });
  };

  const openDashboard = (customPath?: string) => {
    const base = endpoints.dashboardBase;
    const url = customPath
      ? `${base}${customPath}`
      : meetingId && isRecording
      ? `${base}/live?id=${meetingId}`
      : base;
    chrome.tabs.create({ url });
  };

  const formatTimer = (totalSec: number) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const extractedCode = extractMeetingCodePreview(tabTitle, tabUrl);
  const userInitials = userEmail ? userEmail.substring(0, 2).toUpperCase() : 'VX';

  const renderHexEmblem = (size = 34) => (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <polygon
        points="20,2 36,11 36,29 20,38 4,29 4,11"
        fill="#FAF7F2"
        stroke="#232220"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon points="20,2 36,11 20,20 4,11" fill="#88C9B9" stroke="#232220" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points="4,11 20,20 20,38 4,29" fill="#7C93A6" stroke="#232220" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points="36,11 36,29 20,38 20,20" fill="#E2725B" stroke="#232220" strokeWidth="1.5" strokeLinejoin="round" />
      <path
        d="M12.5 13.5L20 28.5L27.5 13.5"
        stroke="#FAF7F2"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 13.5L20 28.5L27.5 13.5"
        stroke="#232220"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const renderLifebuoyMini = () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#FAF7F2" stroke="#232220" strokeWidth="1.8" />
      <path d="M5.5 5.5L9 9M18.5 5.5L15 9M5.5 18.5L9 15M18.5 18.5L15 15" stroke="#E2725B" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="12" cy="12" r="4.2" fill="#88C9B9" stroke="#232220" strokeWidth="1.6" />
    </svg>
  );

  // ============================================================================
  // 1. LOADING SKELETON STATE (PREVENTS UNAUTHENTICATED UI FLASH)
  // ============================================================================
  if (authChecking) {
    return (
      <div className="vx-shell" style={{ minHeight: '220px', justifyContent: 'center', alignItems: 'center' }}>
        <div className="vx-logo">{renderHexEmblem(38)}</div>
        <div style={{ fontSize: '12.5px', color: '#57534E', fontWeight: 700, fontFamily: 'var(--font-hand)', letterSpacing: '0.03em' }}>
          Verifying Vinxa Field Notebook...
        </div>
      </div>
    );
  }

  // ============================================================================
  // 2. UNAUTHENTICATED GUARD SCREEN — BLOCKS PROTECTED FEATURES UNTIL SIGNED IN
  // ============================================================================
  if (!isAuthenticated) {
    return (
      <div className="vx-shell">
        <div className="vx-header">
          <div className="vx-brand">
            <div className="vx-logo">{renderHexEmblem(34)}</div>
            <div className="vx-title-group">
              <span className="vx-title">VINXA</span>
              <span className="vx-subtitle">Live Notes</span>
            </div>
          </div>
          <span className="vx-pill vx-pill-warn">
            <span className="vx-dot" style={{ color: '#E2725B' }} />
            <span>Locked</span>
          </span>
        </div>

        <div className="vx-card" style={{ textAlign: 'center', padding: '16px 14px', gap: '10px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '13px',
              background: '#E5DEC9',
              border: '1.5px solid #232220',
              boxShadow: '2px 2px 0px #232220',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto',
              fontSize: '19px'
            }}
          >
            🔒
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: '15px',
              color: '#232220'
            }}
          >
            Sign In to Enable Live Captions
          </div>
          <div style={{ fontSize: '11.5px', color: '#57534E', fontWeight: 600, lineHeight: 1.5 }}>
            Connect your Vinxa Live workspace to stream real-time multi-language captions on Meet, Teams, and Zoom.
          </div>
        </div>

        {errorMsg && (
          <div
            style={{
              color: '#FAF7F2',
              fontSize: '11.5px',
              backgroundColor: '#E2725B',
              border: '1.5px solid #232220',
              boxShadow: '2px 2px 0px #232220',
              padding: '9px 11px',
              borderRadius: '11px',
              fontWeight: 700
            }}
          >
            {errorMsg}
          </div>
        )}

        <button type="button" onClick={openWebLogin} className="vx-btn vx-btn-primary">
          <span>Sign In / Create Account on Vinxa Web</span>
          <span>→</span>
        </button>

        {/* Workspace Connection Switcher */}
        <div className="vx-card" style={{ padding: '8px 11px', gap: '6px' }}>
          <div className="vx-row-between" style={{ fontSize: '11px' }}>
            <span style={{ color: '#57534E', fontWeight: 700 }}>
              Workspace: <strong style={{ color: '#232220' }}>Vinxa Cloud</strong>
            </span>
            <button
              type="button"
              onClick={() => setShowServerEditor(!showServerEditor)}
              className="vx-btn-ghost"
              style={{ color: '#3B7A9E', padding: '1px 6px', fontSize: '11.5px' }}
            >
              {showServerEditor ? 'Close' : 'Connection Settings'}
            </button>
          </div>
          {showServerEditor && (
            <div style={{ display: 'flex', gap: '5px', marginTop: '2px' }}>
              <input
                type="text"
                placeholder="https://vinxa.ogakash.xyz"
                value={serverInput}
                onChange={(e) => setServerInput(e.target.value)}
                className="vx-input"
                style={{ padding: '5px 8px', fontSize: '11px' }}
              />
              <button
                type="button"
                onClick={() => handleSaveServerOrigin()}
                className="vx-btn vx-btn-primary"
                style={{ width: 'auto', padding: '5px 11px', fontSize: '12px' }}
              >
                Save
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setShowInlineAuth(!showInlineAuth);
            setErrorMsg(null);
          }}
          className="vx-btn vx-btn-secondary"
          style={{ padding: '8px 12px', fontSize: '13px' }}
        >
          {showInlineAuth ? 'Hide Direct Login Form' : 'Or Sign In Directly in Extension'}
        </button>

        {showInlineAuth && (
          <form onSubmit={handleAuthSubmit} className="vx-card" style={{ gap: '9px' }}>
            <div className="vx-grid-2">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMsg(null);
                }}
                className={`vx-btn ${authMode === 'login' ? 'vx-btn-primary' : 'vx-btn-secondary'}`}
                style={{ padding: '6px', fontSize: '12.5px' }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setErrorMsg(null);
                }}
                className={`vx-btn ${authMode === 'signup' ? 'vx-btn-primary' : 'vx-btn-secondary'}`}
                style={{ padding: '6px', fontSize: '12.5px' }}
              >
                Create Account
              </button>
            </div>

            <input
              type="email"
              required
              placeholder="you@company.com"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="vx-input"
            />

            <input
              type="password"
              required
              placeholder="Password (min 8 chars)"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              className="vx-input"
            />

            <button
              type="submit"
              disabled={loading}
              className="vx-btn vx-btn-primary"
              style={{ padding: '8px' }}
            >
              {loading
                ? 'Authenticating...'
                : authMode === 'login'
                ? 'Sign In to Vinxa'
                : 'Create Account'}
            </button>
          </form>
        )}
      </div>
    );
  }

  // ============================================================================
  // 3. AUTHENTICATED EXTENSION CONTROL CENTER
  // ============================================================================
  return (
    <div className="vx-shell">
      {/* Header */}
      <div className="vx-header">
        <div className="vx-brand">
          <div className="vx-logo">{renderHexEmblem(34)}</div>
          <div className="vx-title-group">
            <span className="vx-title">VINXA</span>
            <span className="vx-subtitle">Live Notes</span>
          </div>
        </div>

        {isRecording ? (
          <span className={`vx-pill ${isPaused ? 'vx-pill-warn' : 'vx-pill-live'}`}>
            <span className={`vx-dot ${isPaused ? '' : 'vx-dot-pulse'}`} />
            <span>{isPaused ? 'PAUSED' : 'LIVE REC'}</span>
          </span>
        ) : (
          <span className="vx-pill vx-pill-auth">
            <span className="vx-dot" />
            <span>Synced</span>
          </span>
        )}
      </div>

      {/* Authenticated Account Bar */}
      <div className="vx-account-bar">
        <div className="vx-user-info">
          <div className="vx-avatar">{userInitials}</div>
          <span className="vx-email" title={userEmail || ''}>
            {userEmail}
          </span>
        </div>
        <button type="button" onClick={handleSignOut} className="vx-btn-ghost" style={{ color: '#E2725B' }}>
          Sign Out
        </button>
      </div>

      {/* Detected Meeting Context Card */}
      <div className="vx-card">
        <div className="vx-row-between">
          <span className="vx-label">Meeting Source</span>
          <span
            style={{
              fontFamily: 'var(--font-hand)',
              fontSize: '11.5px',
              fontWeight: 700,
              padding: '1px 8px',
              borderRadius: '999px',
              border: '1px solid #232220',
              background: platform !== 'UNKNOWN' ? '#88C9B9' : '#E5DEC9',
              color: '#232220'
            }}
          >
            {platform !== 'UNKNOWN' ? platform.replace('_', ' ') : 'NO CALL TAB'}
          </span>
        </div>

        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '13.5px',
            fontWeight: 800,
            color: '#232220',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}
        >
          {tabTitle || 'Browser Tab'}
        </div>

        <div className="vx-row-between" style={{ fontSize: '10.5px', color: '#57534E', fontWeight: 600 }}>
          <span>
            {extractedCode
              ? `Room Code: ${extractedCode}`
              : 'Auto-titled from live notes'}
          </span>
          {platform !== 'UNKNOWN' && (
            <button
              type="button"
              onClick={handleCenterOnScreenHud}
              className="vx-btn-ghost"
              style={{ color: '#3B7A9E', padding: '2px 6px', fontSize: '11.5px' }}
              title="Show and center the On-Screen Captions on the meeting page"
            >
              Center HUD
            </button>
          )}
        </div>
      </div>

      {/* Multi-Language & Live Translation Configuration Card */}
      <div className="vx-card">
        <span className="vx-label">Multi-Language Speech &amp; Translation</span>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span style={{ fontSize: '10.5px', color: '#57534E', fontWeight: 700 }}>
            Spoken Audio Language:
          </span>
          <select
            value={language}
            onChange={async (e) => {
              const newLang = e.target.value;
              setLanguage(newLang);
              chrome.storage.local.set({ selectedLanguage: newLang });
              chrome.runtime.sendMessage({
                type: 'SWITCH_MEETING_LANGUAGE',
                meetingId,
                language: newLang
              });
              showFeedback('✓ Spoken Language Updated');
            }}
            className="vx-select"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '2px' }}>
          <span style={{ fontSize: '10.5px', color: '#57534E', fontWeight: 700 }}>
            Live On-Screen Bilingual Translation:
          </span>
          <select
            value={targetTranslation}
            onChange={(e) => {
              const newTrans = e.target.value;
              setTargetTranslation(newTrans);
              chrome.runtime.sendMessage({
                type: 'SET_TRANSLATION_LANGUAGE',
                targetTranslation: newTrans
              });
              showFeedback('✓ On-Screen Translation Updated');
            }}
            className="vx-select"
          >
            {TRANSLATION_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Microphone Permission Warning */}
      {!hasMicPermission && (
        <div
          className="vx-card"
          style={{
            background: '#E5DEC9',
            borderColor: '#232220'
          }}
        >
          <div style={{ fontSize: '11px', color: '#232220', fontWeight: 700, lineHeight: 1.42 }}>
            🎙️ Grant microphone access so your own voice is transcribed alongside remote attendees.
          </div>
          <button
            type="button"
            onClick={openPermissionTab}
            className="vx-btn vx-btn-primary"
            style={{ padding: '7px 10px', fontSize: '13px' }}
          >
            Grant Microphone Access →
          </button>
        </div>
      )}

      {/* Live Recording Control Center */}
      {isRecording && (
        <div className={`vx-card ${isPaused ? 'vx-card-paused' : 'vx-card-live'}`}>
          <div className="vx-row-between">
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span
                className={`vx-dot ${isPaused ? '' : 'vx-dot-pulse'}`}
                style={{ color: isPaused ? '#7C93A6' : '#E2725B' }}
              />
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  color: isPaused ? '#57534E' : '#232220'
                }}
              >
                {isPaused ? 'Transcription Paused' : 'Streaming Live Captions'}
              </span>
            </div>
            <span
              style={{
                fontSize: '12.5px',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: '999px',
                background: '#E5DEC9',
                border: '1px solid #232220',
                color: '#232220'
              }}
            >
              {formatTimer(elapsedSec)}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '10.5px', color: '#57534E', fontWeight: 700 }}>Voice:</span>
            <div className="vx-meter-track">
              <div
                className="vx-meter-fill"
                style={{
                  width: `${isPaused ? 0 : audioLevel}%`
                }}
              />
            </div>
            <span style={{ fontSize: '10.5px', color: '#232220', fontFamily: 'monospace', fontWeight: 800 }}>
              {segmentCount} turns
            </span>
          </div>

          <div className="vx-consent-strip">
            {renderLifebuoyMini()}
            <span>Participant consent logged in meeting audit trail</span>
          </div>

          {/* Quick Actions During Active Recording */}
          <div className="vx-grid-2" style={{ marginTop: '2px' }}>
            <button
              type="button"
              onClick={handleTogglePause}
              className="vx-btn vx-btn-warn"
              style={{ padding: '7px 10px', fontSize: '13px' }}
            >
              {isPaused ? '▶ Resume' : '⏸ Pause'}
            </button>
            <button
              type="button"
              onClick={handleCopyTranscriptFromStorage}
              className="vx-btn vx-btn-secondary"
              style={{ padding: '7px 10px', fontSize: '13px' }}
            >
              Copy Captions
            </button>
          </div>
        </div>
      )}

      {/* Status Toast Feedback */}
      {statusFeedback && (
        <div
          style={{
            background: '#88C9B9',
            border: '1.5px solid #232220',
            boxShadow: '2px 2px 0px #232220',
            color: '#232220',
            padding: '7px 10px',
            borderRadius: '10px',
            fontFamily: 'var(--font-hand)',
            fontSize: '13px',
            fontWeight: 700,
            textAlign: 'center'
          }}
        >
          {statusFeedback}
        </div>
      )}

      {/* Error Message & Tab Stream Lock Recovery */}
      {errorMsg && (
        <div
          className="vx-card"
          style={{
            background: '#FAF7F2',
            borderColor: '#E2725B',
            borderWidth: '2px',
            color: '#232220',
            fontSize: '11.5px',
            fontWeight: 700
          }}
        >
          <div style={{ color: '#b91c1c' }}>{errorMsg}</div>
          {(errorMsg.includes('TAB_STREAM_LOCKED') || errorMsg.includes('active stream')) && (
            <div className="vx-grid-2" style={{ marginTop: '4px' }}>
              <button
                type="button"
                onClick={handleReloadMeetingTab}
                className="vx-btn vx-btn-danger"
                style={{ padding: '7px', fontSize: '12.5px' }}
              >
                🔄 Reload Tab
              </button>
              <button
                type="button"
                onClick={handleResetCapture}
                className="vx-btn vx-btn-secondary"
                style={{ padding: '7px', fontSize: '12.5px' }}
              >
                Reset Engine
              </button>
            </div>
          )}
        </div>
      )}

      {/* Non-Meeting Tab Quick Launchers OR Meeting Capture Controls */}
      {platform === 'UNKNOWN' && !isRecording ? (
        <div className="vx-card">
          <span className="vx-label">Quick Launch Supported Platform</span>
          <p style={{ fontSize: '11px', color: '#57534E', fontWeight: 600, lineHeight: 1.42 }}>
            Open a supported meeting tab to start capturing live on-screen captions:
          </p>
          <div className="vx-grid-3" style={{ marginTop: '2px' }}>
            <button
              type="button"
              onClick={() => chrome.tabs.create({ url: 'https://meet.google.com/new' })}
              className="vx-btn vx-btn-secondary"
              style={{ padding: '7px 4px', fontSize: '12px' }}
            >
              Google Meet
            </button>
            <button
              type="button"
              onClick={() => chrome.tabs.create({ url: 'https://teams.microsoft.com' })}
              className="vx-btn vx-btn-secondary"
              style={{ padding: '7px 4px', fontSize: '12px' }}
            >
              MS Teams
            </button>
            <button
              type="button"
              onClick={() => chrome.tabs.create({ url: 'https://zoom.us/join' })}
              className="vx-btn vx-btn-secondary"
              style={{ padding: '7px 4px', fontSize: '12px' }}
            >
              Zoom Web
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {!isRecording && (
            <label className="vx-consent-box">
              <input
                type="checkbox"
                checked={consentGiven}
                disabled={isRecording || loading}
                onChange={(e) => setConsentGiven(e.target.checked)}
              />
              <span>
                I confirm that meeting participants are notified and consent to live AI transcription.
              </span>
            </label>
          )}

          {!isRecording ? (
            <button
              type="button"
              onClick={handleStartCapture}
              disabled={!consentGiven || loading}
              className="vx-btn vx-btn-primary"
            >
              <span className="vx-mic-badge">🎙️</span>
              <span>{loading ? 'Starting Live Captions...' : 'Start Live Meeting Capture'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopCapture}
              disabled={loading}
              className="vx-btn vx-btn-danger vx-btn-danger-ripple"
            >
              <span>{loading ? 'Sketching Summary...' : '⏹ Stop & Finalize Meeting'}</span>
            </button>
          )}
        </div>
      )}

      {/* Footer Navigation */}
      <div className="vx-footer">
        <button
          type="button"
          onClick={() => openDashboard()}
          className="vx-btn-ghost"
          style={{ color: '#3B7A9E' }}
        >
          {isRecording ? 'Open Live Monitor →' : 'Open Web Workspace →'}
        </button>
        <button
          type="button"
          onClick={() => setShowServerEditor(!showServerEditor)}
          title="Connection Settings"
          className="vx-btn-ghost"
          style={{ fontSize: '11.5px' }}
        >
          ☁️ Connected
        </button>
        <button
          type="button"
          onClick={handleResetCapture}
          title="Refresh audio capture"
          className="vx-btn-ghost"
        >
          Refresh Audio
        </button>
      </div>

      {showServerEditor && (
        <div className="vx-card" style={{ padding: '8px 10px', gap: '6px' }}>
          <span className="vx-label">Workspace Service URL</span>
          <div style={{ display: 'flex', gap: '5px' }}>
            <input
              type="text"
              placeholder="https://vinxa.ogakash.xyz"
              value={serverInput}
              onChange={(e) => setServerInput(e.target.value)}
              className="vx-input"
              style={{ padding: '5px 8px', fontSize: '11px' }}
            />
            <button
              type="button"
              onClick={() => handleSaveServerOrigin()}
              className="vx-btn vx-btn-primary"
              style={{ width: 'auto', padding: '5px 10px', fontSize: '12px' }}
            >
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
