import type { Language } from "./language";

export type SpeechLanguage = Language | "en";
export type SpeechPart = { text: string; language: SpeechLanguage };

export const SPEECH_LOCALES: Record<SpeechLanguage, string> = {
  en: "en-US",
  ko: "ko-KR",
  es: "es-ES",
  zh: "zh-CN",
  ja: "ja-JP",
  vi: "vi-VN",
  hmn: "hmn",
};

/** Communication cards are read in English first, then in the chosen language. */
export function cardSpeechParts(english: string, second: string, language: Language): SpeechPart[] {
  const parts: SpeechPart[] = [];
  if (english.trim()) parts.push({ text: english.trim(), language: "en" });
  if (second.trim()) parts.push({ text: second.trim(), language });
  return parts;
}

/** Prefer an exact locale voice, then any voice for the same language. */
export function voiceForLanguage(voices: SpeechSynthesisVoice[], language: SpeechLanguage): SpeechSynthesisVoice | undefined {
  const locale = SPEECH_LOCALES[language].toLowerCase();
  const normalized = voices.map(voice => ({ voice, lang: voice.lang.toLowerCase().replace("_", "-") }));
  const best = (list: typeof normalized) => [...list].sort((a, b) => voiceQuality(b.voice) - voiceQuality(a.voice))[0]?.voice;
  return best(normalized.filter(item => item.lang === locale))
    ?? best(normalized.filter(item => item.lang === language || item.lang.startsWith(`${language}-`)));
}

/** Higher for smoother, human-sounding voices; robotic legacy voices score low. */
export function voiceQuality(voice: SpeechSynthesisVoice): number {
  const name = voice.name.toLowerCase();
  let score = 0;
  if (/natural|neural|online/.test(name)) score += 4;
  if (/premium|enhanced|siri/.test(name)) score += 3;
  if (/google/.test(name)) score += 2;
  if (/samantha|ava|allison|aria|jenny|yuna|sora/.test(name)) score += 1;
  if (/espeak|compact|novelty|whisper|zarvox|bad news|bells|trinoids|albert|cellos|organ|jester|bubbles|boing|deranged|hysterical|superstar|wobble|grandpa|grandma|eddy|flo|reed|rocko|sandy|shelley/.test(name)) score -= 10;
  return score;
}

export const MUTE_STORE = "together-mute-v1";
export const MUTE_CHANGED = "together-mute-changed";
// Kept in memory so mute works even where the browser blocks saved storage (e.g. embedded previews).
let mutedNow: boolean | null = null;
export function isMuted(): boolean {
  if (mutedNow === null) { try { mutedNow = localStorage.getItem(MUTE_STORE) === "1"; } catch { mutedNow = false; } }
  return mutedNow;
}
export function setMuted(muted: boolean) {
  mutedNow = muted;
  try { localStorage.setItem(MUTE_STORE, muted ? "1" : "0"); } catch { /* storage blocked: still muted for this visit */ }
  try { if (muted) window.speechSynthesis?.cancel(); } catch { /* ignore */ }
  window.dispatchEvent(new Event(MUTE_CHANGED));
}

/**
 * Speak only in response to a card tap. The browser chooses a matching device
 * voice when one is installed; utterance.lang still identifies the language.
 */
export function speakCard(english: string, second: string, language: Language): boolean {
  if (typeof window === "undefined" || !window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return false;
  if (isMuted()) return false;
  const parts = cardSpeechParts(english, second, language);
  if (!parts.length) return false;
  try {
    const synthesis = window.speechSynthesis;
    const voices = synthesis.getVoices();
    synthesis.cancel();
    for (const part of parts) {
      const utterance = new SpeechSynthesisUtterance(part.text);
      utterance.lang = SPEECH_LOCALES[part.language];
      const voice = voiceForLanguage(voices, part.language);
      if (voice) utterance.voice = voice;
      utterance.rate = 0.9; // a little slower and calmer
      utterance.pitch = 1.05;
      synthesis.speak(utterance);
    }
    return true;
  } catch {
    return false;
  }
}
