import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { isMuted, MUTE_CHANGED, setMuted } from "@/lib/speech";

export function MuteButton() {
  const [muted, setM] = useState(false);
  useEffect(() => {
    const load = () => setM(isMuted());
    load(); window.addEventListener(MUTE_CHANGED, load);
    return () => window.removeEventListener(MUTE_CHANGED, load);
  }, []);
  const toggle = () => { const next = !isMuted(); setMuted(next); setM(next); };
  return <button type="button" data-tutorial="sound" className="mute-button" aria-pressed={muted} aria-label={muted ? "Sound off, tap to turn sound on" : "Sound on, tap to mute"} onClick={toggle}>
    {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
    <span>{muted ? "Sound off" : "Sound on"}</span>
  </button>;
}
