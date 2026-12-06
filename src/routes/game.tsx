import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, ArrowLeft, ChevronLeft, ChevronRight, RotateCcw, Shuffle, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addGameWord, removeGameWord, readGameWords, writeGameWords, GOAL_OPTIONS, GOALS_CHANGED, matchScore, readGoals, saveGameResult, writeGoals, type GameGoals, awardFinishedGame, BUILT_IN_SETS, canFlipTile, GAME_POINTS, pairsFromCards, PEEK_MS, shuffle, type VocabPair } from "@/lib/game";
import { useLanguage } from "@/lib/use-language";
import { useSecondTexts } from "@/lib/second-line";
import { speakCard } from "@/lib/speech";
import type { Language } from "@/lib/language";
import { BilingualField } from "@/components/bilingual-field";
import { useBilingual } from "@/lib/use-bilingual";

export const Route = createFileRoute("/game")({
  head: () => ({
    meta: [
      { title: "Word game — Together" },
      { name: "description", content: "Play English and Korean vocabulary card games: matching pairs and flashcards." },
      { property: "og:title", content: "Word game — Together" },
      { property: "og:description", content: "Play English and Korean vocabulary card games: matching pairs and flashcards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GamePage,
});

type Mode = "match" | "flash";
type Tile = { id: number; pair: number; text: string; lang: "en" | Language; en: string; second: string };

function GamePage() {
  const [myWords, setMyWords] = useState<VocabPair[]>([]);
  const [setId, setSetId] = useState("food");
  const [mode, setMode] = useState<Mode>("match");
  const [gameWords, setGameWords] = useState<VocabPair[]>([]);
  const [editing, setEditing] = useState(false);
  const updateWords = (list: VocabPair[]) => { setGameWords(list); writeGameWords(list); };
  useEffect(() => {
    setGameWords(readGameWords());
    try { setMyWords(pairsFromCards(JSON.parse(localStorage.getItem("together-words-v4") || "null"))); } catch { /* keep empty */ }
  }, []);
  const sets = [...(gameWords.length >= 2 ? [{ id: "added", name: "My game words", ko: "내 게임 단어", words: gameWords }] : []), ...(myWords.length >= 2 ? [{ id: "mine", name: "My cards", ko: "내 카드", words: myWords }] : []), ...BUILT_IN_SETS];
  const active = sets.find(s => s.id === setId) ?? sets[0]!;
  const { language } = useLanguage();
  const seconds = useSecondTexts(active.words);
  const secondsSig = seconds.join("");
  const words = useMemo(() => active.words.map((w, i) => ({ en: w.en, ko: seconds[i] ?? "" })), [active.words, secondsSig]);

  return (
    <main className="game-page">
      <header className="calendar-head">
        <Button variant="navigation" asChild><Link to="/"><ArrowLeft /><span>Back</span></Link></Button>
        <div className="calendar-title"><h1>Word game</h1><p lang="ko">단어 게임</p></div>
        <div className="theme-modes">
          <Button variant={mode === "match" ? "default" : "outline"} aria-pressed={mode === "match"} onClick={() => setMode("match")}>Match · <span lang="ko">짝 맞추기</span></Button>
          <Button variant={mode === "flash" ? "default" : "outline"} aria-pressed={mode === "flash"} onClick={() => setMode("flash")}>Flashcards · <span lang="ko">카드</span></Button>
        </div>
      </header>
      <div className="game-sets" role="group" aria-label="Word set">
        {sets.map(s => <Button key={s.id} variant={s.id === active.id ? "default" : "outline"} aria-pressed={s.id === active.id} onClick={() => setSetId(s.id)}>{s.name} <span lang="ko">{s.ko}</span></Button>)}
        <Button variant={editing ? "default" : "outline"} aria-pressed={editing} onClick={() => setEditing(e => !e)}><Plus /> Add or delete words · <span lang="ko">단어 편집</span></Button>
      </div>
      {editing && <WordEditor words={gameWords} onChange={updateWords} />}
      <GoalPanel />
      {mode === "match" ? <MatchGame key={`${active.id}-${language}`} words={words} lang={language} /> : <Flashcards key={`${active.id}-${language}`} words={words} lang={language} />}
    </main>
  );
}

function WordEditor({ words, onChange }: { words: VocabPair[]; onChange: (l: VocabPair[]) => void }) {
  const [draft, setDraft] = useState({ en: "", ko: "" });
  const [msg, setMsg] = useState("");
  const { complete, busy } = useBilingual();
  async function add() {
    const full = (await complete(draft)) ?? draft;
    if (!full.en.trim() || !full.ko.trim()) { setMsg("Type the word in English or Korean."); return; }
    const next = addGameWord(words, full);
    if (next === words) { setMsg("That word is already in your list."); return; }
    onChange(next); setDraft({ en: "", ko: "" }); setMsg("");
  }
  return <section className="game-goals game-words" aria-label="My game words">
    <strong>My game words · <span lang="ko">내 게임 단어</span></strong>
    <BilingualField id="game-word" label="New word" value={draft} onChange={setDraft} />
    <Button onClick={() => void add()} disabled={busy}><Plus /> Add word</Button>
    {msg && <p role="alert" className="text-sm text-destructive">{msg}</p>}
    {words.length < 2 && <p className="text-sm text-muted-foreground">Add at least 2 words to play with them.</p>}
    <ul className="grid gap-2">
      {words.map(w => <li key={w.en} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border p-2">
        <span className="min-w-0">{w.en} · <span lang="ko">{w.ko}</span></span>
        <Button size="sm" variant="outline" aria-label={`Delete ${w.en}`} onClick={() => onChange(removeGameWord(words, w.en))}><Trash2 /></Button>
      </li>)}
    </ul>
  </section>;
}

function GoalPanel() {
  const [g, setG] = useState<GameGoals | null>(null);
  useEffect(() => {
    const load = () => setG(readGoals());
    load(); window.addEventListener(GOALS_CHANGED, load);
    return () => window.removeEventListener(GOALS_CHANGED, load);
  }, []);
  if (!g) return null;
  const done = g.played >= g.goal;
  return <section className="game-goals" aria-label="Today's goal">
    <div className="game-goal-pick" role="group" aria-label="Daily goal">
      <span>Daily goal · <span lang="ko">오늘 목표</span></span>
      {GOAL_OPTIONS.map(n => <Button key={n} size="sm" variant={g.goal === n ? "default" : "outline"} aria-pressed={g.goal === n} onClick={() => writeGoals({ ...g, goal: n })}>{n} {n === 1 ? "game" : "games"}</Button>)}
    </div>
    <div className="game-goal-stats">
      <span><strong>{Math.min(g.played, g.goal)}/{g.goal}</strong> played{done ? " — goal reached! · 목표 달성!" : ""}</span>
      <div className="game-goal-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, (g.played / g.goal) * 100)}%` }} /></div>
      <span>Best score today · <span lang="ko">오늘 최고 점수</span>: <strong>{g.best || "—"}</strong></span>
    </div>
  </section>;
}

function MatchGame({ words, lang }: { words: VocabPair[]; lang: Language }) {
  const [round, setRound] = useState(0);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [earned, setEarned] = useState<number | null>(null);
  const [peek, setPeek] = useState(true);
  const [misses, setMisses] = useState(0);
  const [score, setScore] = useState<{ score: number; best: boolean } | null>(null);
  useEffect(() => {
    const picked = shuffle(words.filter(w => w.ko.trim())).slice(0, 6);
    setTiles(shuffle(picked.flatMap((w, i) => [
      { id: i * 2, pair: i, text: w.en, lang: "en" as const, en: w.en, second: w.ko },
      { id: i * 2 + 1, pair: i, text: w.ko, lang, en: w.en, second: w.ko },
    ])));
    setOpen([]); setFound(new Set()); setEarned(null); setPeek(true); setMisses(0); setScore(null);
    const timer = setTimeout(() => setPeek(false), PEEK_MS);
    return () => clearTimeout(timer);
  }, [words, round]);

  function flip(tile: Tile) {
    if (!canFlipTile({ peek, open, found, tile })) return;
    speakCard(tile.en, tile.second, lang);
    const next = [...open, tile.id];
    setOpen(next);
    if (next.length < 2) return;
    const [a, b] = next.map(id => tiles.find(t => t.id === id)!);
    if (a!.pair === b!.pair) {
      const nf = new Set(found).add(a!.pair);
      setFound(nf); setOpen([]);
      if (nf.size * 2 === tiles.length) {
        const sc = matchScore(misses);
        const before = readGoals().best;
        saveGameResult(sc);
        setScore({ score: sc, best: sc > before });
        setEarned(awardFinishedGame());
      }
    } else { setMisses(m => m + 1); setTimeout(() => setOpen([]), 1000); }
  }

  if (!tiles.length) return <section className="game-board" aria-label="Matching pairs"><p className="game-hint" role="status">Translating words…</p></section>;
  return <section className="game-board" aria-label="Matching pairs">
    <p className={`game-hint ${peek ? "is-peek" : ""}`} role="status">{peek ? <>Look and remember where the words are · <span lang="ko">카드를 외워요</span></> : <>Find the words that go together · <span lang="ko">같은 뜻을 찾아요</span></>}</p>
    <div className="match-grid">
      {tiles.map(t => {
        const shown = peek || open.includes(t.id) || found.has(t.pair);
        return <button key={t.id} type="button" className={`match-tile ${shown ? "is-open" : ""} ${found.has(t.pair) ? "is-found" : ""}`} onClick={() => flip(t)} aria-label={shown ? t.text : "Hidden card"} lang={shown ? t.lang : undefined}>
          {shown ? t.text : "?"}
        </button>;
      })}
    </div>
    {earned !== null && <div className="game-done" role="status">
      <Star aria-hidden="true" />
      <strong>All matched! · <span lang="ko">다 찾았어요!</span></strong>
      {score && <span>Score: <strong>{score.score}</strong>{score.best ? " — new best today! · 오늘 최고 기록!" : ""}</span>}
      <span>{earned ? `+${earned} points` : "No more points today — keep playing for fun!"}</span>
      <Button onClick={() => setRound(r => r + 1)}><RotateCcw /> Play again</Button>
    </div>}
  </section>;
}

function Flashcards({ words, lang }: { words: VocabPair[]; lang: Language }) {
  const [deck, setDeck] = useState(words.filter(w => w.ko.trim()));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [earned, setEarned] = useState<number | null>(null);
  useEffect(() => { setDeck(words.filter(w => w.ko.trim())); setIndex(0); setFlipped(false); }, [words]);
  if (!deck.length) return <section className="game-board" aria-label="Flashcards"><p className="game-hint" role="status">Translating words…</p></section>;
  const card = deck[index]!;
  function go(step: number) {
    const next = index + step;
    if (next >= deck.length) { if (earned === null) { saveGameResult(null); setEarned(awardFinishedGame()); } return; }
    if (next < 0) return;
    setIndex(next); setFlipped(false);
  }
  return <section className="game-board" aria-label="Flashcards">
    <p className="game-hint">Tap the card to see the other language · <span lang="ko">카드를 눌러요</span></p>
    <button type="button" className={`flash-card ${flipped ? "is-open" : ""}`} onClick={() => { setFlipped(f => !f); speakCard(card.en, card.ko, lang); }} lang={flipped ? lang : "en"}>
      {flipped ? card.ko : card.en}
    </button>
    <div className="flash-controls">
      <Button variant="outline" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous card"><ChevronLeft /></Button>
      <span>{index + 1} / {deck.length}</span>
      <Button variant="outline" onClick={() => { setDeck(shuffle(words)); setIndex(0); setFlipped(false); setEarned(null); }} aria-label="Shuffle"><Shuffle /></Button>
      <Button onClick={() => go(1)} aria-label={index === deck.length - 1 ? "Finish" : "Next card"}>{index === deck.length - 1 ? "Finish" : <ChevronRight />}</Button>
    </div>
    {earned !== null && <div className="game-done" role="status">
      <Star aria-hidden="true" />
      <strong>Deck finished! · <span lang="ko">다 했어요!</span></strong>
      <span>{earned ? `+${earned} points` : `No more points today (up to ${GAME_POINTS * 3} a day) — keep playing for fun!`}</span>
    </div>}
  </section>;
}
