import React, { useState, useRef, useEffect } from 'react';
import { AuthUser, Meeting, VinxaSettings, WebhookDispatchResult } from '../types';
import { api, API_BASE } from '../services/api';
import { SPOKEN_LANGUAGES, TRANSLATION_LANGUAGES } from './LiveMeetingPage';
import {
  CheckCircle2,
  Mic,
  Square,
  Download,
  Trash2,
  User,
  Send,
  AlertCircle,
  Anchor,
  Star,
  Waves,
  Palmtree
} from 'lucide-react';
import { ConsentVerifiedStamp } from '../components/ui/CoastalArtwork';

interface SettingsPageProps {
  user?: AuthUser | null;
  meetings?: Meeting[];
  onRefreshMeetings?: () => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  user,
  meetings = [],
  onRefreshMeetings
}) => {
  const [settings, setSettings] = useState<VinxaSettings>(() => api.getStoredSettings());
  const [saved, setSaved] = useState(false);

  const [testingMic, setTestingMic] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [cleaningEmpty, setCleaningEmpty] = useState(false);
  const [cleanResult, setCleanResult] = useState<string | null>(null);

  const [testingWebhook, setTestingWebhook] = useState(false);
  const [webhookTestResult, setWebhookTestResult] = useState<WebhookDispatchResult | null>(null);
  const [webhookTestError, setWebhookTestError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getWebhookConfig()
      .then((cfg) => {
        setSettings((prev) => ({
          ...prev,
          webhookUrl: cfg.webhookUrl || prev.webhookUrl || `${API_BASE}/webhooks/test-receiver`,
          webhookSecret: cfg.webhookSecret ?? prev.webhookSecret ?? '',
          webhookAutoPush: Boolean(cfg.webhookAutoPush)
        }));
      })
      .catch(() => {});

    return () => {
      stopMicTest();
    };
  }, []);

  const handleSave = async () => {
    api.saveStoredSettings(settings);
    try {
      await api.updateWebhookConfig(
        settings.webhookUrl,
        settings.webhookAutoPush,
        settings.webhookSecret
      );
    } catch {}
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleSendTestWebhook = async () => {
    setTestingWebhook(true);
    setWebhookTestResult(null);
    setWebhookTestError(null);
    try {
      await api.updateWebhookConfig(
        settings.webhookUrl,
        settings.webhookAutoPush,
        settings.webhookSecret
      );
      api.saveStoredSettings(settings);
      const result = await api.testWebhook(settings.webhookUrl, settings.webhookSecret);
      setWebhookTestResult(result);
    } catch (err: any) {
      setWebhookTestError(err.message || 'Unable to connect to your project board right now.');
    } finally {
      setTestingWebhook(false);
    }
  };

  const startMicTest = async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true }
      });
      micStreamRef.current = stream;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      setTestingMic(true);

      const tick = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
        const avg = sum / dataArray.length;
        setMicLevel(Math.min(100, Math.round((avg / 100) * 100)));
        animFrameRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch (err: any) {
      setMicError(err.message || 'Microphone access denied by browser.');
      setTestingMic(false);
    }
  };

  const stopMicTest = () => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setTestingMic(false);
    setMicLevel(0);
  };

  const handleExportAllData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      user,
      settings,
      meetings
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vinxa-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const emptySessions = meetings.filter(
    (m) => (m.segmentCount ?? 0) === 0 && m.status !== 'RECORDING'
  );

  const handlePurgeEmptySessions = async () => {
    if (emptySessions.length === 0) return;
    if (
      !window.confirm(`Delete ${emptySessions.length} empty session(s) with 0 transcript turns?`)
    ) {
      return;
    }
    setCleaningEmpty(true);
    setCleanResult(null);
    let deleted = 0;
    for (const m of emptySessions) {
      try {
        await api.deleteMeeting(m.id);
        deleted++;
      } catch {}
    }
    await onRefreshMeetings?.();
    setCleaningEmpty(false);
    setCleanResult(`Cleaned up ${deleted} empty session(s).`);
    setTimeout(() => setCleanResult(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Underlined Header + Save Torn-Paper CTA (matches approved Screen 8) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-black text-[#232220] inline-block border-b-[3px] border-[#E2725B] pb-1">
            Settings, Multi-Language &amp; Privacy
          </h1>
          <p className="text-xs text-[#57534E] mt-2 font-semibold">
            Configure your Vinxa Live cloud transcription, audio diagnostics, and project board webhooks.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          {saved && (
            <span className="text-xs text-[#3B7A9E] font-extrabold">
              ✓ Synced with Extension
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="vx-torn-btn vx-torn-sea"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Save Preferences</span>
          </button>
        </div>
      </div>

      {/* 2-Column Coastal Sketchbook Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* CARD 1: Account & Multi-Language Preferences */}
        <div className="p-6 vx-sketch-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Waves className="w-5 h-5 text-[#3B7A9E]" />
              <h2 className="text-lg font-display font-black text-[#232220]">
                Account &amp; Multi-Language
              </h2>
            </div>
            <span className="vx-tape-tag">Cloud Profile</span>
          </div>

          {user && (
            <div className="p-3.5 rounded-xl bg-[#E5DEC9]/75 border-[1.5px] border-[#232220] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#FAF7F2] border border-[#232220] flex items-center justify-center text-[#232220] shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-[#232220] truncate">
                    {user.email}
                  </p>
                  <p className="text-[11px] text-[#57534E]">Vinxa Live Cloud Workspace</p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#88C9B9] text-[#232220] border border-[#232220] text-[11px] font-extrabold shrink-0">
                ● Account Active
              </span>
            </div>
          )}

          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <label className="text-sm font-hand font-bold text-[#232220] block">
                Default Spoken Audio Language
              </label>
              <select
                value={settings.defaultSpokenLanguage}
                onChange={(e) =>
                  setSettings({ ...settings, defaultSpokenLanguage: e.target.value })
                }
                className="w-full vx-sketch-input px-3.5 py-2.5 text-xs font-bold cursor-pointer"
              >
                {SPOKEN_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-hand font-bold text-[#232220] block">
                Default Live Bilingual Translation
              </label>
              <select
                value={settings.defaultTranslationLanguage}
                onChange={(e) =>
                  setSettings({ ...settings, defaultTranslationLanguage: e.target.value })
                }
                className="w-full vx-sketch-input px-3.5 py-2.5 text-xs font-bold cursor-pointer"
              >
                {TRANSLATION_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* CARD 2: Audio Capture & Live Microphone Diagnostic */}
        <div className="p-6 vx-sketch-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Palmtree className="w-5 h-5 text-[#3B7A9E]" />
              <h2 className="text-lg font-display font-black text-[#232220]">
                Audio Capture &amp; Mic Diagnostic
              </h2>
            </div>
            <span className="vx-tape-tag">16kHz DSP</span>
          </div>

          <div className="p-3.5 rounded-xl bg-[#E5DEC9]/60 border border-[#232220]/40 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-extrabold text-[#232220]">On-Screen Meeting Captions</p>
              <p className="text-xs text-[#57534E]">
                Display live floating transcript overlay on Meet, Teams &amp; Zoom.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.onScreenCaptionsEnabled}
              onChange={(e) =>
                setSettings({ ...settings, onScreenCaptionsEnabled: e.target.checked })
              }
              className="vx-sea-toggle"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-[#E5DEC9]/60 border border-[#232220]/40 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-extrabold text-[#232220]">Smart Live Auto-Scroll</p>
              <p className="text-xs text-[#57534E]">
                Follow latest speaker turns automatically unless you scroll up.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoScrollLive}
              onChange={(e) => setSettings({ ...settings, autoScrollLive: e.target.checked })}
              className="vx-sea-toggle"
            />
          </div>

          {/* Interactive Microphone Tester */}
          <div className="p-4 rounded-xl bg-[#E5DEC9]/75 border-[1.5px] border-[#232220] space-y-3">
            <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2">
              <div>
                <p className="text-sm font-hand font-bold text-[#232220]">Test Microphone Input</p>
                <p className="text-[11px] text-[#57534E]">
                  Verify your microphone picks up your voice clearly before calls.
                </p>
              </div>
              <button
                type="button"
                onClick={testingMic ? stopMicTest : startMicTest}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border-[1.5px] border-[#232220] flex items-center justify-center space-x-1.5 transition cursor-pointer shrink-0 ${
                  testingMic
                    ? 'bg-[#E2725B] text-[#FAF7F2]'
                    : 'bg-[#FAF7F2] hover:bg-[#88C9B9] text-[#232220]'
                }`}
              >
                {testingMic ? (
                  <>
                    <Square className="w-3 h-3" />
                    <span>Stop Mic Test</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" />
                    <span>Test Microphone</span>
                  </>
                )}
              </button>
            </div>

            <div className="h-3 bg-[#FAF7F2] border border-[#232220] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#88C9B9] transition-all duration-75"
                style={{ width: `${testingMic ? micLevel : 0}%` }}
              />
            </div>

            <div className="flex justify-between text-[11px] font-bold text-[#57534E]">
              <span className={testingMic && micLevel > 5 ? 'text-[#232220]' : ''}>
                {testingMic
                  ? micLevel > 5
                    ? `● Voice Detected — ${micLevel}%`
                    : 'Listening... Speak now'
                  : 'Click "Test Microphone" to check input'}
              </span>
              <span>16kHz Stream</span>
            </div>

            {micError && <p className="text-xs text-[#E2725B] font-extrabold">{micError}</p>}
          </div>
        </div>

        {/* CARD 3: Project Board & Jira Task Sync Webhook */}
        <div className="p-6 vx-sketch-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <Anchor className="w-5 h-5 text-[#3B7A9E]" />
              <h2 className="text-lg font-display font-black text-[#232220]">
                Project Board &amp; Jira Sync
              </h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#88C9B9] text-[#232220] border border-[#232220] text-[10px] font-extrabold uppercase tracking-wider">
              ● Integration Active
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-hand font-bold text-[#232220] block">
                Project Board Integration Link
              </label>
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    webhookUrl: `${API_BASE}/webhooks/test-receiver`
                  })
                }
                className="text-xs font-extrabold text-[#3B7A9E] hover:underline cursor-pointer"
              >
                Use Default Demo Board
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="url"
                value={settings.webhookUrl}
                onChange={(e) => setSettings({ ...settings, webhookUrl: e.target.value })}
                placeholder="Paste your Jira or project automation link..."
                className="flex-1 vx-sketch-input px-3.5 py-2.5 text-xs font-semibold min-w-0"
              />
              <button
                type="button"
                onClick={handleSendTestWebhook}
                disabled={testingWebhook || !settings.webhookUrl.trim()}
                className="vx-torn-btn vx-torn-sea py-2 px-4 text-sm shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{testingWebhook ? 'Testing...' : 'Test Connection'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-hand font-bold text-[#232220] block">
              Integration Passcode{' '}
              <span className="text-[#57534E] font-normal text-xs">(Optional)</span>
            </label>
            <input
              type="password"
              value={settings.webhookSecret || ''}
              onChange={(e) => setSettings({ ...settings, webhookSecret: e.target.value })}
              placeholder="Optional project board verification key"
              className="w-full vx-sketch-input px-3.5 py-2.5 text-xs font-semibold"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-[#E5DEC9]/60 border border-[#232220]/40 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-extrabold text-[#232220]">
                Automatically Sync Action Items After Each Meeting
              </p>
              <p className="text-xs text-[#57534E]">
                Pushes newly extracted Jira tasks as soon as your meeting summary completes.
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings.webhookAutoPush)}
              onChange={(e) => setSettings({ ...settings, webhookAutoPush: e.target.checked })}
              className="vx-sea-toggle"
            />
          </div>

          {webhookTestError && (
            <div className="p-3 rounded-xl bg-[#E2725B]/20 border-[1.5px] border-[#E2725B] flex items-center space-x-2 text-xs text-[#232220] font-extrabold">
              <AlertCircle className="w-4 h-4 text-[#E2725B] shrink-0" />
              <span>{webhookTestError}</span>
            </div>
          )}

          {webhookTestResult && (
            <div
              className={`p-3 rounded-xl border-[1.5px] border-[#232220] text-xs font-extrabold ${
                webhookTestResult.success
                  ? 'bg-[#88C9B9]/45 text-[#232220]'
                  : 'bg-[#E2725B]/25 text-[#232220]'
              }`}
            >
              {webhookTestResult.success
                ? '✓ Project Board Connection Verified Successfully'
                : '✕ Unable to reach the specified integration link'}
            </div>
          )}
        </div>

        {/* CARD 4: Data Retention & Workspace Maintenance */}
        <div className="p-6 vx-sketch-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Star className="w-5 h-5 text-[#E2725B]" />
              <h2 className="text-lg font-display font-black text-[#232220]">
                Data Retention &amp; Maintenance
              </h2>
            </div>
            <span className="vx-tape-tag">Privacy</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-hand font-bold text-[#232220] block">
              Automatic Meeting Retention Window
            </label>
            <select
              value={settings.autoPurgeDays}
              onChange={(e) => setSettings({ ...settings, autoPurgeDays: Number(e.target.value) })}
              className="w-full vx-sketch-input px-3.5 py-2.5 text-xs font-bold cursor-pointer"
            >
              <option value={7}>7 Days (High Privacy)</option>
              <option value={30}>30 Days (Recommended)</option>
              <option value={90}>90 Days</option>
              <option value={365}>1 Year</option>
            </select>
            <p className="text-[11px] text-[#57534E] pt-0.5">
              Raw audio streams are processed ephemerally in real time and never stored as permanent audio files.
            </p>
          </div>

          <div className="space-y-2.5 pt-2 vx-dashed-rule">
            <button
              type="button"
              onClick={handleExportAllData}
              className="w-full vx-ink-btn py-2.5"
            >
              <Download className="w-4 h-4 text-[#3B7A9E]" />
              <span>Download Workspace Backup (.json)</span>
            </button>

            <button
              type="button"
              onClick={handlePurgeEmptySessions}
              disabled={cleaningEmpty || emptySessions.length === 0}
              className="w-full py-2.5 px-4 rounded-xl bg-[#E2725B] hover:brightness-105 disabled:opacity-45 text-[#FAF7F2] border-[1.5px] border-[#232220] shadow-[2px_2.5px_0px_rgba(35,34,32,0.18)] font-hand text-base flex items-center justify-center space-x-2 transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>
                {cleaningEmpty
                  ? 'Cleaning...'
                  : `Clean Up Empty Sessions (${emptySessions.length})`}
              </span>
            </button>

            {cleanResult && (
              <p className="text-xs text-[#3B7A9E] font-extrabold text-center">{cleanResult}</p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Right Consent Stamp */}
      <div className="flex justify-end pt-2">
        <ConsentVerifiedStamp />
      </div>
    </div>
  );
};
