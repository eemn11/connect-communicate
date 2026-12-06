import { afterEach, describe, expect, it, vi } from "vitest";
import { cardSpeechParts, SPEECH_LOCALES, speakCard, voiceForLanguage } from "@/lib/speech";
import { LANGUAGES } from "@/lib/language";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Card speech", () => {
  it("has a speech locale for English and every selectable language", () => {
    expect(SPEECH_LOCALES.en).toBe("en-US");
    expect(LANGUAGES.map(language => SPEECH_LOCALES[language.id])).toEqual(["ko-KR", "es-ES", "zh-CN", "ja-JP", "vi-VN", "hmn"]);
  });

  it("reads English first and the selected language second", () => {
    expect(cardSpeechParts(" I want water ", "Quiero agua", "es")).toEqual([
      { text: "I want water", language: "en" },
      { text: "Quiero agua", language: "es" },
    ]);
  });

  it("does not queue a blank translation while it is still loading", () => {
    expect(cardSpeechParts("Help", " ", "ja")).toEqual([{ text: "Help", language: "en" }]);
  });

  it("prefers an exact locale and otherwise matches the language family", () => {
    const english = { lang: "en-US", name: "US English" } as SpeechSynthesisVoice;
    const mexican = { lang: "es-MX", name: "Spanish" } as SpeechSynthesisVoice;
    const castilian = { lang: "es-ES", name: "Castilian" } as SpeechSynthesisVoice;
    expect(voiceForLanguage([mexican, castilian], "es")).toBe(castilian);
    expect(voiceForLanguage([english, mexican], "es")).toBe(mexican);
  });

  it("cancels the previous card and queues both languages with their locales", () => {
    const speak = vi.fn();
    const cancel = vi.fn();
    const voice = { lang: "ko-KR", name: "Korean" } as SpeechSynthesisVoice;
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { speak, cancel, getVoices: () => [voice] },
    });
    class Utterance {
      text: string;
      lang = "";
      voice: SpeechSynthesisVoice | null = null;
      constructor(text: string) { this.text = text; }
    }
    vi.stubGlobal("SpeechSynthesisUtterance", Utterance);

    expect(speakCard("Help", "도와주세요", "ko")).toBe(true);
    expect(cancel).toHaveBeenCalledOnce();
    expect(speak).toHaveBeenCalledTimes(2);
    expect(speak.mock.calls[0]?.[0]).toMatchObject({ text: "Help", lang: "en-US" });
    expect(speak.mock.calls[1]?.[0]).toMatchObject({ text: "도와주세요", lang: "ko-KR", voice });
  });
});

describe("Mute and natural voice", () => {
  it("does not speak when muted", async () => {
    const { setMuted, speakCard } = await import("@/lib/speech");
    setMuted(true);
    expect(speakCard("Water", "물", "ko")).toBe(false);
    setMuted(false);
  });
  it("prefers a natural voice over a robotic one", async () => {
    const { voiceForLanguage } = await import("@/lib/speech");
    const v = (name: string) => ({ name, lang: "en-US" }) as SpeechSynthesisVoice;
    expect(voiceForLanguage([v("Albert"), v("Google US English")], "en")?.name).toBe("Google US English");
  });
});
