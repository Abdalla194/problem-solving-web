"use client";

import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Flame,
  LoaderCircle,
  LockKeyhole,
  Mouse,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { MouseMascot } from "@/components/mouse-mascot";

type CommunityStats = {
  activeDays: string[];
  activeToday: number;
  problemsSolved: number;
  streak: number;
  today: string;
};

type SubmissionResult = {
  alreadySubmitted?: boolean;
  error?: string;
  memberId?: string;
  notificationSent?: boolean;
  problemName?: string;
  submittedAt?: string;
};

const defaultStats: CommunityStats = {
  activeDays: [],
  activeToday: 0,
  problemsSolved: 0,
  streak: 0,
  today: "",
};

const encouragements = [
  "Your future self is proud of you.",
  "One problem closer to becoming dangerous.",
  "Consistency is the real superpower.",
  "Even the hardest problems have a solution.",
  "You can’t debug your way out of not practicing.",
  "Stop scrolling. Start solving. 👀",
  "Small steps, scary results.",
  "Your competitors are practicing. Just saying.",
];

const easterEggs = [
  "Yes, I made this. Now go solve another problem.",
  "I’m watching your streak. 👀",
  "You thought you could skip today?",
  "Jerry approves this submission.",
  "Less scrolling, more problem solving!",
];

const weekdays = ["M", "T", "W", "T", "F", "S", "S"];

function randomItem(items: string[], previous?: string) {
  const choices = items.length > 1 ? items.filter((item) => item !== previous) : items;
  return choices[Math.floor(Math.random() * choices.length)];
}

function memberIdentifier() {
  const key = "intake47-member-id";
  let value = window.localStorage.getItem(key);
  if (!value) {
    value = window.crypto.randomUUID();
    window.localStorage.setItem(key, value);
  }
  return value;
}

function todayInUtc() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date());
}

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function recentWeek(activeDays: string[], today: string) {
  const reference = today ? new Date(`${today}T12:00:00.000Z`) : new Date();
  const mondayOffset = (reference.getUTCDay() + 6) % 7;
  const monday = new Date(reference);
  monday.setUTCDate(reference.getUTCDate() - mondayOffset);

  return weekdays.map((label, index) => {
    const date = new Date(monday);
    date.setUTCDate(monday.getUTCDate() + index);
    const key = dayKey(date);
    const isFuture = date > reference;
    return {
      date: key,
      done: !isFuture && activeDays.includes(key),
      isToday: key === today,
      label,
      isFuture,
    };
  });
}

export function Dashboard() {
  const [problem, setProblem] = useState("");
  const [stats, setStats] = useState(defaultStats);
  const [problemSolved, setProblemSolved] = useState("");
  const [todayAlreadyDone, setTodayAlreadyDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsReady, setStatsReady] = useState(false);
  const [statsError, setStatsError] = useState("");
  const [error, setError] = useState("");
  const [quote, setQuote] = useState(encouragements[0]);
  const [mascotMessage, setMascotMessage] = useState("");
  const [showConfetti, setShowConfetti] = useState(false);
  const todayLabel = useMemo(() => todayInUtc(), []);
  const week = useMemo(
    () => recentWeek(stats.activeDays, stats.today),
    [stats.activeDays, stats.today],
  );

  useEffect(() => {
    const quoteTimer = window.setTimeout(
      () => setQuote((current) => randomItem(encouragements, current)),
      0,
    );
    const savedWinTimer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem("intake47-today");
        if (saved) {
          const parsed = JSON.parse(saved) as { date: string; problemName: string };
          if (parsed.date === dayKey(new Date())) {
            setTodayAlreadyDone(true);
            setProblemSolved(parsed.problemName);
          }
        }
      } catch (storageError) {
        console.error("Could not read the saved daily check-in.", storageError);
      }
    }, 0);

    fetch("/api/stats")
      .then(async (response) => {
        if (!response.ok) throw new Error("Community stats are unavailable right now.");
        const result = (await response.json()) as CommunityStats;
        setStats(result);
        setStatsReady(true);
      })
      .catch((fetchError: unknown) => {
        console.error("Could not load community stats.", fetchError);
        setStatsError("Community stats couldn’t load. Please refresh in a moment.");
      })
        .finally(() => setLoadingStats(false));
      return () => {
        window.clearTimeout(quoteTimer);
        window.clearTimeout(savedWinTimer);
      };
  }, []);

  async function submitCheckIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = problem.trim();
    if (!trimmed || submitting || todayAlreadyDone) return;

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/checkins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId: memberIdentifier(), problemName: trimmed }),
      });
      const result = (await response.json()) as SubmissionResult;

      if (response.status === 409) {
        setTodayAlreadyDone(true);
        setProblemSolved(result.problemName ?? "");
        setError("");
        return;
      }
      if (!response.ok) {
        throw new Error(result.error ?? "Your check-in couldn’t be saved. Please try again.");
      }

      setProblemSolved(trimmed);
      setTodayAlreadyDone(true);
      setProblem("");
      setQuote((current) => randomItem(encouragements, current));
      setShowConfetti(true);
      window.setTimeout(() => setShowConfetti(false), 1500);
      window.localStorage.setItem(
        "intake47-today",
        JSON.stringify({ date: dayKey(new Date()), problemName: trimmed }),
      );
      await refreshStats();
      if (result.notificationSent === false) {
        setError("Your win is saved, but the email notification couldn’t be delivered.");
      }
    } catch (submitError: unknown) {
      console.error("Check-in submission failed.", submitError);
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function refreshStats() {
    const response = await fetch("/api/stats");
    if (!response.ok) throw new Error("Your win was saved, but stats could not be refreshed.");
    setStats((await response.json()) as CommunityStats);
    setStatsReady(true);
  }

  const confettiBits = [
    { color: "#FF8A65", left: "18%", x: "-18px", y: "-56px", delay: "0ms" },
    { color: "#FFD166", left: "32%", x: "12px", y: "-68px", delay: "80ms" },
    { color: "#A891E8", left: "48%", x: "-2px", y: "-76px", delay: "35ms" },
    { color: "#70C99A", left: "65%", x: "18px", y: "-56px", delay: "120ms" },
    { color: "#FF9E8A", left: "81%", x: "8px", y: "-70px", delay: "65ms" },
  ];

  return (
    <main className="min-h-screen overflow-hidden bg-paper">
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between px-5 pb-6 pt-7 sm:px-8 sm:pt-9">
        <a aria-label="Intake 47 home" className="group flex items-center gap-2.5" href="#">
          <span className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-[#fff0e9] text-[#c87957] transition-transform group-hover:-rotate-6">
            <Mouse size={19} strokeWidth={2.2} />
          </span>
          <span className="text-[17px] font-extrabold tracking-[-0.06em]">intake<span className="text-[#ff8a65]">47</span></span>
        </a>
        <div className="hidden items-center gap-2 rounded-full border border-[#f1e7de] bg-white/80 px-3.5 py-2 sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-[#ff8a65]" />
          <span className="text-[10px] font-bold tracking-[0.14em] text-[#726964]">YOUR DAILY CHECK-IN</span>
        </div>
        <a
          className="flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold text-[#716a65] transition hover:bg-white hover:text-[#292524]"
          href="#community"
        >
          Community <ArrowUpRight size={14} />
        </a>
      </header>

      <section className="mx-auto grid w-full max-w-[1000px] grid-cols-1 items-center gap-1 px-5 pb-8 pt-3 sm:px-8 md:grid-cols-[1.05fr_.95fr] md:gap-8 md:pb-10 md:pt-10">
        <div className="relative z-10 pb-3 pt-4 md:pb-8">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#f2e7dc] bg-white/75 px-3 py-1.5 text-[11px] font-semibold text-[#8c7469]">
            <Sparkles size={13} className="text-[#ed9876]" />
            A LITTLE PROGRESS, EVERY DAY
          </div>
          <h1 className="max-w-[530px] text-[clamp(2.6rem,6.2vw,4.25rem)] font-extrabold leading-[1.06] tracking-[-0.075em] text-[#292524]">
            Hey, problem solver! <span className="inline-block origin-bottom-right">👋</span>
          </h1>
          <p className="mt-4 max-w-[390px] text-[16px] leading-7 text-[#827a74] sm:text-[17px]">
            One problem a day keeps the skill issues away.
          </p>
          <div className="mt-5 flex items-center gap-2 text-[13px] font-medium text-[#918981]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f7a887]" />
            {todayLabel}
          </div>
        </div>

        <div className="relative mx-auto flex h-[235px] w-full max-w-[370px] items-center justify-center md:h-[280px]">
          <div className="absolute right-[8%] top-[2%] h-48 w-48 rounded-full bg-[#fff0e7] sm:h-56 sm:w-56" />
          <div className="dot-grid absolute right-[4%] top-[9%] h-40 w-40 rounded-full opacity-50" />
          <div className="absolute left-[12%] top-[18%] rotate-[-12deg] text-[#f3b990]">
            <Star size={15} fill="currentColor" strokeWidth={0} />
          </div>
          <div className="absolute right-[8%] top-[25%] rotate-[14deg] text-[#c4b4ef]">
            <Sparkles size={17} />
          </div>
          <div className="absolute bottom-[16%] left-[5%] h-3 w-3 rounded-full bg-[#d9f5e5]" />
          <div className="relative z-10 w-[250px] drop-shadow-[0_14px_12px_rgba(74,49,32,0.08)] sm:w-[275px]">
            <MouseMascot className="float-gently w-full" />
          </div>
          <div className="absolute bottom-[13%] right-[4%] rounded-2xl rounded-bl-md border border-[#f1e7de] bg-white px-3 py-2 text-[11px] font-semibold text-[#766b65] shadow-[0_8px_24px_rgba(64,46,34,0.07)]">
            <span className="text-[#e88d6b]">{"<"} code, snack, repeat {"/>"}</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="checkin-title" className="mx-auto w-full max-w-[680px] px-5 pb-12 sm:px-8">
        <motion.div
          className="relative rounded-[26px] border border-[#eee9e1] bg-white p-5 shadow-[0_14px_45px_rgba(66,47,31,0.055)] sm:rounded-[30px] sm:p-8"
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <AnimatePresence>
            {showConfetti && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-12 z-20 h-12">
                {confettiBits.map((bit, index) => (
                  <span
                    key={index}
                    className="confetti-piece absolute top-4 h-2.5 w-2.5 rounded-[3px]"
                    style={{
                      backgroundColor: bit.color,
                      left: bit.left,
                      ["--drift-x" as string]: bit.x,
                      ["--drift-y" as string]: bit.y,
                      animationDelay: bit.delay,
                    }}
                  />
                ))}
                <span className="star-pop absolute left-[25%] top-2 text-[#f2b546]">✦</span>
                <span className="star-pop absolute right-[24%] top-3 text-[#a891e8]" style={{ animationDelay: "90ms" }}>✦</span>
              </div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait" initial={false}>
            {todayAlreadyDone ? (
              <motion.div
                key="success"
                animate={{ opacity: 1, y: 0 }}
                className="py-2 text-center sm:py-3"
                exit={{ opacity: 0, y: -8 }}
                initial={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.25 }}
              >
                <div className="mx-auto mb-4 flex h-[58px] w-[58px] items-center justify-center rounded-[20px] bg-[#e8f8ed] text-[#54ad75]">
                  <CheckCircle2 size={32} strokeWidth={2.1} />
                </div>
                <p className="mb-2 text-[11px] font-extrabold tracking-[0.2em] text-[#55a875]">YOU DID IT! 🎉</p>
                <h2 className="text-[25px] font-extrabold tracking-[-0.055em] sm:text-[28px]">
                  Another problem conquered.
                </h2>
                <p className="mx-auto mt-2 max-w-[390px] text-[14px] leading-6 text-[#89817b]">
                  See you tomorrow! You&apos;ve already shown up today. That&apos;s what matters. ❤️
                </p>
                <p className="mt-3 text-[12px] font-medium text-[#a08777]">{quote}</p>
                {problemSolved && (
                  <div className="mx-auto mt-5 flex w-fit max-w-full items-center gap-2 rounded-full bg-[#f5f2eb] px-3.5 py-2 text-left text-[13px] font-semibold text-[#645b54]">
                    <Check size={14} className="shrink-0 text-[#64ae7b]" />
                    <span className="truncate">{problemSolved}</span>
                  </div>
                )}
                {error && (
                  <p aria-live="polite" className="mx-auto mt-4 max-w-[390px] rounded-xl bg-[#fff7ed] px-3 py-2 text-[12px] font-medium text-[#9a6a38]">
                    {error}
                  </p>
                )}
              </motion.div>
            ) : (
              <motion.div key="form" animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} initial={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
                <div className="mb-6">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fff1e9] text-[#e78361]">
                      <Trophy size={16} />
                    </div>
                    <span className="text-[10px] font-bold tracking-[0.15em] text-[#a39a91]">TODAY&apos;S LITTLE WIN</span>
                  </div>
                  <h2 id="checkin-title" className="text-[24px] font-extrabold tracking-[-0.055em] sm:text-[27px]">
                    What did you solve today?
                  </h2>
                  <p className="mt-1.5 text-[14px] text-[#8c8580]">
                    Every problem solved is a step forward.
                  </p>
                </div>

                <form onSubmit={submitCheckIn}>
                  <label className="sr-only" htmlFor="problem-name">Problem name</label>
                  <input
                    autoComplete="off"
                    className="h-[54px] w-full rounded-[15px] border border-[#eae5dd] bg-[#fffefa] px-4 text-[14px] text-[#292524] outline-none transition placeholder:text-[#b2aaa1] hover:border-[#dfd6cc] focus:border-[#f3a185] focus:ring-4 focus:ring-[#ff8a65]/10"
                    id="problem-name"
                    maxLength={120}
                    onChange={(event) => setProblem(event.target.value)}
                    placeholder="e.g. Two Sum, Binary Search, Merge Sorted Array..."
                    required
                    value={problem}
                  />
                  <button
                    className="mt-3 flex h-[54px] w-full items-center justify-center gap-2 rounded-[15px] bg-[#ff8a65] text-[13px] font-extrabold tracking-[0.08em] text-white shadow-[0_5px_0_#e97655] transition duration-150 hover:-translate-y-0.5 hover:bg-[#ff9474] hover:shadow-[0_7px_0_#e97655] active:translate-y-1 active:shadow-[0_1px_0_#e97655] disabled:cursor-not-allowed disabled:opacity-70"
                    disabled={submitting || !problem.trim()}
                    type="submit"
                  >
                    {submitting ? (
                      <>
                        <LoaderCircle className="animate-spin" size={17} /> SAVING YOUR WIN...
                      </>
                    ) : (
                      <>I SOLVED IT! <span className="text-[16px]">🚀</span></>
                    )}
                  </button>
                </form>

                <div aria-live="polite" className="mt-4 flex min-h-5 items-center justify-center gap-2 text-center">
                  <Sparkles size={13} className="shrink-0 text-[#eaa06e]" />
                  <p className="text-[12px] font-medium text-[#9a8b7e]">{quote}</p>
                </div>
                {error && (
                  <p aria-live="assertive" className="mt-3 rounded-xl bg-[#fff2ed] px-3 py-2 text-center text-[12px] font-medium text-[#b8573e]">
                    {error}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#a39b92]">
          <LockKeyhole size={12} />
          One check-in a day, tied to this browser. No pressure, ever.
        </div>
      </section>

      <section id="community" className="mx-auto w-full max-w-[1000px] scroll-mt-8 px-5 pb-14 sm:px-8 sm:pb-16">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="mb-1.5 text-[10px] font-bold tracking-[0.17em] text-[#b18a72]">A LITTLE MOMENTUM GOES A LONG WAY</p>
            <h2 className="text-[25px] font-extrabold tracking-[-0.06em] sm:text-[29px]">We&apos;re on a roll! <span>🔥</span></h2>
          </div>
          <span className="mb-1 hidden items-center gap-1 text-[11px] font-medium text-[#a39b92] sm:flex">
            <span className={`h-1.5 w-1.5 rounded-full ${statsReady ? "bg-[#74c895]" : "bg-[#d6c9bb]"}`} />
            {statsReady ? "LIVE COMMUNITY" : loadingStats ? "UPDATING COMMUNITY" : "COMMUNITY DATA OFFLINE"}
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-[1.15fr_.85fr]">
          <div className="rounded-[23px] border border-[#eee9e1] bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-[#fff2e9] text-[#ed966f]">
                  <Flame size={18} fill="currentColor" />
                </div>
                <div>
                  <p className="text-[13px] font-bold">Community streak</p>
                  <p className="mt-0.5 text-[11px] text-[#a19a93]">One day at a time</p>
                </div>
              </div>
              <p className="text-[30px] font-extrabold tracking-[-0.07em] text-[#ea855f]">
                {!statsReady ? "—" : stats.streak}<span className="ml-1 text-[12px] font-semibold tracking-normal text-[#9a918a]">days</span>
              </p>
            </div>

            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {week.map((day, index) => (
                <div className="flex flex-col items-center gap-2" key={`${day.date}-${index}`}>
                  <span className={`text-[10px] font-bold ${day.isToday ? "text-[#e98563]" : "text-[#aaa29a]"}`}>{day.label}</span>
                  <div
                    aria-label={`${day.date}: ${statsReady ? (day.done ? "community check-ins" : day.isFuture ? "upcoming" : "no check-ins") : "activity unavailable"}`}
                    className={`flex h-9 w-full max-w-[58px] items-center justify-center rounded-[12px] transition-colors ${
                      day.done
                        ? "bg-[#e7f7ec] text-[#51a775]"
                        : day.isToday
                          ? "border border-dashed border-[#f3ab8e] bg-[#fff7f2] text-[#ed9879]"
                          : "bg-[#f8f6f1] text-[#d3cdc5]"
                    }`}
                  >
                    {!statsReady ? <span className="text-[10px]">—</span> : day.done ? <Check size={16} strokeWidth={2.6} /> : day.isToday ? <span className="h-2 w-2 rounded-full bg-[#ff9a76]" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-center text-[10px] text-[#aaa29a]">A day counts when someone in the community shows up.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex min-h-[145px] flex-col justify-between rounded-[23px] border border-[#eee9e1] bg-[#f2efff] p-4 sm:p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-white/80 text-[#8170bd]">
                <CheckCircle2 size={18} />
              </div>
              <div>
                <p className="text-[29px] font-extrabold tracking-[-0.07em] text-[#493e73]">{!statsReady ? "—" : stats.problemsSolved.toLocaleString()}</p>
                <p className="mt-0.5 text-[11px] font-medium text-[#817a9c]">problems solved</p>
              </div>
            </div>
            <div className="flex min-h-[145px] flex-col justify-between rounded-[23px] border border-[#eee9e1] bg-[#eaf8ef] p-4 sm:p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-white/80 text-[#5d9b71]">
                <Sparkles size={18} />
              </div>
              <div>
                <p className="text-[29px] font-extrabold tracking-[-0.07em] text-[#3e7150]">{!statsReady ? "—" : stats.activeToday.toLocaleString()}</p>
                <p className="mt-0.5 text-[11px] font-medium text-[#789782]">showed up today</p>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-[#fff7f1] px-4 py-3.5 text-[12px] leading-5 text-[#8e7567]">
          <Sparkles className="mt-0.5 shrink-0 text-[#ec9b76]" size={14} />
          This isn&apos;t a leaderboard. It&apos;s a gentle reminder that we&apos;re figuring things out together.
          <ChevronRight className="ml-auto mt-0.5 shrink-0 text-[#cfb5a4]" size={15} />
        </div>
        {statsError && !loadingStats && (
          <p className="mt-2 text-center text-[11px] text-[#b8573e]">{statsError}</p>
        )}
      </section>

      <footer className="border-t border-[#eee9e1] bg-[#fffaf3]">
        <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="whitespace-nowrap text-[11px] font-extrabold tracking-[0.14em] text-[#8d8177]">INTAKE 47 © 2026</p>
            <p className="mt-1 text-[11px] text-[#aaa098]">Built for consistency, not perfection.</p>
          </div>
          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#92877d]">
              <span>Made with</span>
              <span className="text-[#ed8b72]">♥</span>
              <span>and questionable amounts of coffee by Jerry.</span>
            </div>
          </div>
          <div className="relative flex shrink-0 flex-col items-end gap-2">
            <AnimatePresence>
              {mascotMessage && (
                <motion.div
                  key="bubble"
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="max-w-[215px] rounded-[17px] rounded-br-md border border-[#eee4da] bg-white px-3.5 py-2.5 text-[11px] font-semibold leading-4 text-[#6d5f55] shadow-[0_8px_24px_rgba(64,46,34,0.12)]"
                  exit={{ opacity: 0, scale: 0.95, y: 4 }}
                  initial={{ opacity: 0, scale: 0.95, y: 5 }}
                  role="status"
                >
                  {mascotMessage}
                </motion.div>
              )}
            </AnimatePresence>
            <button
              aria-label="Ask Jerry for a message"
              className="group relative flex h-[62px] w-[62px] items-center justify-center rounded-full border border-[#f0dfd3] bg-[#fff5eb] shadow-[0_7px_25px_rgba(70,49,35,0.13)] transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff8a65] sm:h-[72px] sm:w-[72px]"
              onClick={() => setMascotMessage((current) => randomItem(easterEggs, current))}
              type="button"
            >
              <MouseMascot className="mascot-bob h-[61px] w-[61px] sm:h-[70px] sm:w-[70px]" />
              <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#e68a6c] shadow-sm transition group-hover:rotate-12">
                <Sparkles size={11} />
              </span>
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
