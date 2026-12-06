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
  return normalized.find(item => item.lang === locale)?.voice
    ?? normalized.find(item => item.lang === language || item.lang.startsWith(`${language}-`))?.voice;
}

/**
 * Speak only in response to a card tap. The browser chooses a matching device
 * voice when one is installed; utterance.lang still identifies the language.
 */
export function speakCard(english: string, second: string, language: Language): boolean {
  if (typeof window === "undefined" || !window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return false;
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
      synthesis.speak(utterance);
    }
    return true;
  } catch {
    return false;
  }
}
