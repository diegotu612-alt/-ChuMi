/**
 * 語音留言播放工具：
 * 支援播放瀏覽器 MediaRecorder 真實錄音，以及沙盒預覽環境降級時的溫馨 3 秒模擬語音提示音。
 */

export function formatAudioSeconds(sec: number): string {
  const clamped = Math.max(0, Math.round(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function playSimulatedVoiceChime(durationSec = 3, onEnded?: () => void): () => void {
  let stopped = false;
  let timerId: number | null = null;
  let audioCtx: AudioContext | null = null;

  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      const notes = [392.0, 440.0, 523.25, 493.88, 587.33]; // Warm pentatonic chime
      const now = audioCtx.currentTime;
      notes.forEach((freq, i) => {
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.45);

        gain.gain.setValueAtTime(0.001, now + i * 0.45);
        gain.gain.exponentialRampToValueAtTime(0.09, now + i * 0.45 + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.45 + 0.42);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.45);
        osc.stop(now + i * 0.45 + 0.45);
      });
    }
  } catch {
    // Fallback silently if AudioContext is blocked
  }

  timerId = window.setTimeout(() => {
    if (!stopped) {
      onEnded?.();
    }
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
  }, Math.min(4000, Math.max(1500, durationSec * 900)));

  return () => {
    stopped = true;
    if (timerId !== null) window.clearTimeout(timerId);
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
  };
}
