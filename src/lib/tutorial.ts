export const TUTORIAL_SEEN_STORE = "together-tutorial-seen-v1";

export function shouldAutoOpenTutorial(seen: string | null): boolean {
  return seen !== "seen";
}

export function readTutorialSeen(): string | null {
  try { return localStorage.getItem(TUTORIAL_SEEN_STORE); } catch { return null; }
}

export function markTutorialSeen() {
  try { localStorage.setItem(TUTORIAL_SEEN_STORE, "seen"); } catch { /* Device storage may be unavailable. */ }
}
