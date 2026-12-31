import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, MessageCircle, Pencil, CalendarDays, Gamepad2, Settings2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { markTutorialSeen, readTutorialSeen, shouldAutoOpenTutorial } from "@/lib/tutorial";

const steps = [
  { title: "Say what you need", icon: MessageCircle, text: "On Home, tap a card in Daily or Situation. It opens more choices. Tap a phrase to speak it in English and your chosen language.", tip: "Use Back to return to your last screen, or Home to start again." },
  { title: "Make cards your own", icon: Pencil, text: "Tap a + card to add a label or phrase. To change a card, hold it for about one second, then tap it to edit the words, symbol or color.", tip: "Inside a folder, you can add a photo to a phrase. In editing mode, drag cards to reorder them, then tap Done editing." },
  { title: "Plan your day", icon: CalendarDays, text: "In Planning, tap Today or a weekday. Type a task, choose its time and AM or PM, then tap Add. Your tasks appear in time order.", tip: "Tap Calendar in the bottom menu to see your tasks on a date." },
  { title: "Play with words", icon: Gamepad2, text: "Tap Game in the bottom menu. Choose a word set and play Match or Flashcards. In Match, look at the cards during the two-second preview, then find the pairs.", tip: "You can set a daily goal and use Add or delete words to make your own word set." },
  { title: "Choose language and sound", icon: Settings2, text: "Tap Settings in the bottom menu to choose your second language, Light or Dark mode, and a main color.", tip: "Tap Sound on to mute the voice. When it says Sound off, tap again to turn the voice back on." },
  { title: "Add your profile", icon: UserRound, text: "Tap Profile at the top right to sign in or create an account, then add your name and photo. You can use the communication cards without an account.", tip: "You are ready! Open Tutorial on Home whenever you want to read these steps again." },
];

export function QuickTutorial() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const step = steps[index] ?? steps[0]!;
  const Icon = step.icon;
  const last = index === steps.length - 1;

  function changeOpen(value: boolean) {
    setOpen(value);
    if (value) setIndex(0);
    else markTutorialSeen();
  }

  useEffect(() => {
    if (shouldAutoOpenTutorial(readTutorialSeen())) setOpen(true);
  }, []);

  return <Dialog open={open} onOpenChange={changeOpen}>
    <DialogTrigger asChild><Button variant="aac"><BookOpen aria-hidden="true" /><span>Tutorial</span></Button></DialogTrigger>
    <DialogContent className="w-[calc(100%-2rem)] max-h-[85dvh] overflow-y-auto rounded-xl">
      <DialogHeader>
        <DialogTitle>How to use Together</DialogTitle>
        <DialogDescription>A short guide. Go at your own pace.</DialogDescription>
      </DialogHeader>
      <section aria-live="polite" aria-atomic="true" className="space-y-4">
        <p className="text-sm font-medium text-muted-foreground">Step {index + 1} of {steps.length}</p>
        <div className="flex items-center gap-3"><span className="rounded-xl bg-accent p-3 text-accent-foreground"><Icon className="size-7" aria-hidden="true" /></span><h2 className="text-xl font-semibold">{step.title}</h2></div>
        <p className="text-base leading-relaxed">{step.text}</p>
        <p className="rounded-xl bg-muted p-4 text-sm leading-relaxed text-muted-foreground">{step.tip}</p>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" className="min-h-11" onClick={() => changeOpen(false)}>Skip tutorial</Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="min-h-11" disabled={index === 0} onClick={() => setIndex(i => i - 1)}><ArrowLeft aria-hidden="true" />Previous</Button>
          <Button className="min-h-11" onClick={() => last ? changeOpen(false) : setIndex(i => i + 1)}>{last ? <><Check aria-hidden="true" />Finish tutorial</> : <>Next<ArrowRight aria-hidden="true" /></>}</Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}