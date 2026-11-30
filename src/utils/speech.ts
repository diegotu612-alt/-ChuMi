/**
 * 瀏覽器語音朗讀工具（Web Speech API, zh-TW）
 * 專為樂齡使用者微調語速（0.94）與清晰度，並安全處理不支援或暫停狀態。
 */

export type SpeechState = 'idle' | 'speaking' | 'paused';

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function pickTaiwanMandarinVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const exactTw = voices.find((v) => v.lang.toLowerCase() === 'zh-tw');
  if (exactTw) return exactTw;

  const fuzzyTw = voices.find(
    (v) =>
      v.lang.toLowerCase().includes('zh-tw') ||
      v.lang.toLowerCase().includes('zh_tw') ||
      v.name.includes('Taiwan') ||
      v.name.includes('國語')
  );
  if (fuzzyTw) return fuzzyTw;

  const anyZh = voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
  return anyZh ?? null;
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech synthesis cancellation quirks
  }
}

export function speakZhTw(
  text: string,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): void {
  if (!isSpeechSupported() || !text.trim()) {
    callbacks?.onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-TW';
    utterance.rate = 0.94;
    utterance.pitch = 1.02;

    const voice = pickTaiwanMandarinVoice();
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onError?.();

    window.speechSynthesis.speak(utterance);
  } catch {
    callbacks?.onError?.();
  }
}

export function pauseSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
    }
  } catch {
    // Ignore pause errors on browsers with limited pause support
  }
}

export function resumeSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    // Ignore resume errors
  }
}
