import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  HiArrowLeft,
  HiArrowPath,
  HiCheckCircle,
  HiMoon,
  HiPause,
  HiPlay,
  HiSparkles,
} from "react-icons/hi2";
import Sidebar from "@/components/layout/Sidebar";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useTheme } from "@/context/ThemeContext";

const SESSIONS = [
  {
    id: "478",
    name: "4–7–8 Breathing",
    desc: "Release a little tension",
    duration: "5 min",
    icon: "✦",
    color: "#6fa57e",
    phases: [
      { label: "Inhale", duration: 4, scale: 1.24 },
      { label: "Hold", duration: 7, scale: 1.24 },
      { label: "Exhale", duration: 8, scale: 0.8 },
    ],
  },
  {
    id: "box",
    name: "Box Breathing",
    desc: "Find steady focus",
    duration: "5 min",
    icon: "□",
    color: "#7970aa",
    phases: [
      { label: "Inhale", duration: 4, scale: 1.2 },
      { label: "Hold", duration: 4, scale: 1.2 },
      { label: "Exhale", duration: 4, scale: 0.8 },
      { label: "Hold", duration: 4, scale: 0.8 },
    ],
  },
  {
    id: "sleep",
    name: "Sleep Prep",
    desc: "Soften into rest",
    duration: "8 min",
    icon: "☾",
    color: "#7993bb",
    phases: [
      { label: "Inhale", duration: 4, scale: 1.2 },
      { label: "Exhale", duration: 8, scale: 0.8 },
    ],
  },
];

export default function Meditation() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(SESSIONS[0]);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [complete, setComplete] = useState(false);
  const { isDark } = useTheme();
  const cycleLength = selected.phases.reduce((sum, item) => sum + item.duration, 0);
  const elapsedInCycle = seconds % cycleLength;
  let phaseIndex = 0;
  let phaseStart = 0;
  for (let index = 0; index < selected.phases.length; index += 1) {
    const phaseEnd = phaseStart + selected.phases[index].duration;
    if (elapsedInCycle < phaseEnd) {
      phaseIndex = index;
      break;
    }
    phaseStart = phaseEnd;
  }
  const phase = selected.phases[phaseIndex];
  const cycles = Math.floor(seconds / cycleLength);
  const reset = useCallback(() => {
    setRunning(false);
    setSeconds(0);
    setComplete(false);
  }, []);
  useEffect(() => {
    reset();
  }, [selected, reset]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  const timeLeft = Math.max(1, phaseStart + phase.duration - elapsedInCycle);
  const time = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const finish = () => {
    setRunning(false);
    setComplete(true);
    localStorage.setItem("saathi-last-meditation", new Date().toISOString());
  };
  return (
    <div
      className={`min-h-screen ${isDark ? "bg-[#14131d] text-[#f4f1f8]" : "bg-[#f6f8f4] text-[#18352f]"}`}
    >
      <Sidebar />
      <main className="min-h-screen pb-20 md:ml-56 md:pb-0">
        <header
          className={`flex items-center gap-4 border-b px-5 py-4 backdrop-blur-xl md:px-9 ${isDark ? "border-white/10 bg-[#191724]/70" : "border-[#dfe6df] bg-[#f6f8f4]"}`}
        >
          <button
            onClick={() => navigate("/dashboard")}
            className={`grid h-9 w-9 place-items-center rounded-full border transition ${isDark ? "border-white/15 text-[#e1d9eb] hover:bg-white/10" : "border-[#d8e1d9] text-[#315e50] hover:bg-white"}`}
          >
            <HiArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex-1">
            <p
              className={`text-xs font-bold uppercase tracking-[.17em] ${isDark ? "text-[#c3b8d5]" : "text-[#52766b]"}`}
            >
              Guided practice
            </p>
            <h1 className="font-serif text-xl">Take a breath</h1>
          </div>
          <ThemeToggle />
        </header>
        <div className="mx-auto grid max-w-5xl gap-6 p-5 md:grid-cols-[255px_minmax(0,1fr)] md:p-9">
          <aside
            className={`order-2 rounded-[1.75rem] border p-4 backdrop-blur-xl md:order-1 ${isDark ? "border-white/10 bg-[#211f2e]/90" : "border-white/75 bg-white/82 shadow-lg shadow-[#9a8166]/10"}`}
          >
            <div className="mb-3 px-2">
              <p
                className={`text-xs font-bold uppercase tracking-[.16em] ${isDark ? "text-[#d3c7e2]" : "text-[#426e60]"}`}
              >
                Choose a practice
              </p>
              <p
                className={`mt-1 text-xs ${isDark ? "text-[#bcb5c9]" : "text-[#5e766d]"}`}
              >
                There is no wrong place to start.
              </p>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 md:flex-col">
              {SESSIONS.map((session) => (
                <button
                  key={session.id}
                  onClick={() => setSelected(session)}
                  className={`min-w-[205px] rounded-2xl border p-4 text-left transition md:min-w-0 ${selected.id === session.id ? (isDark ? "border-[#a893c4] bg-[#332d48]" : "border-[#80ad8a] bg-[#eaf4eb] shadow-sm") : isDark ? "border-transparent hover:bg-white/10" : "border-transparent hover:bg-[#f5f7f3]"}`}
                >
                  <div className="flex items-start justify-between">
                    <span
                      className={`grid h-9 w-9 place-items-center rounded-xl text-lg shadow-sm ${isDark ? "bg-white/15" : "bg-white"}`}
                    >
                      {session.icon}
                    </span>
                    {selected.id === session.id && (
                      <HiCheckCircle className="h-4 w-4 text-[#b79cd8]" />
                    )}
                  </div>
                  <p className="mt-4 text-sm font-bold">{session.name}</p>
                  <p
                    className={`mt-1 text-xs ${isDark ? "text-[#c3bbcf]" : "text-[#4f7066]"}`}
                  >
                    {session.desc}
                  </p>
                  <span
                    className={`mt-3 inline-block rounded-full px-2.5 py-1 text-[10px] font-bold ${isDark ? "bg-white/10 text-[#e0d7eb]" : "bg-white text-[#426e60]"}`}
                  >
                    {session.duration}
                  </span>
                </button>
              ))}
            </div>
            <div
              className={`mt-5 hidden rounded-2xl p-4 md:block ${isDark ? "bg-white/8" : "bg-[#f5f0e8]"}`}
            >
              <HiMoon className="h-4 w-4 text-[#c99772]" />
              <p className="mt-2 text-xs font-bold">A gentle reminder</p>
              <p
                className={`mt-1 text-xs leading-relaxed ${isDark ? "text-[#c9c0d4]" : "text-[#6e716b]"}`}
              >
                You don’t need to do this perfectly. Just return to the next
                breath.
              </p>
            </div>
          </aside>
          <section className="order-1 flex min-h-[500px] flex-col items-center justify-center overflow-hidden rounded-[2rem] bg-white px-5 py-6 text-[#18352f] shadow-xl shadow-[#527d6b]/20 md:order-2">
            <div className="flex w-full max-w-lg items-start justify-between">
              <div>
                <span className="rounded-full bg-[#e5f1e6] px-3 py-1 text-[10px] font-bold uppercase tracking-[.16em] text-[#376c4c]">
                  {selected.duration} practice
                </span>
                <h2 className="mt-3 font-serif text-3xl">{selected.name}</h2>
                <p className="mt-1 text-sm text-[#567267]">{selected.desc}</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-xl">{time}</p>
                <p className="text-[10px] uppercase tracking-wider text-[#698278]">
                  time with yourself
                </p>
              </div>
            </div>
            <div className="relative my-6 grid h-48 w-48 place-items-center md:my-7 md:h-56 md:w-56">
              <motion.div
                className="absolute inset-0 rounded-full border border-[#b9d0be]"
                animate={{ scale: running ? phase.scale : 0.8 }}
                transition={{
                  duration: running ? phase.duration : 0.45,
                  ease: "easeInOut",
                }}
              />
              <motion.div
                className="absolute inset-7 rounded-full border border-[#c9dccd]"
                animate={{ scale: running ? phase.scale : 0.8 }}
                transition={{
                  duration: running ? phase.duration : 0.45,
                  ease: "easeInOut",
                }}
              />
              <motion.div
                className="absolute inset-14 grid place-items-center rounded-full"
                animate={{ scale: running ? phase.scale : 0.8 }}
                transition={{
                  duration: running ? phase.duration : 0.45,
                  ease: "easeInOut",
                }}
                style={{
                  background: `radial-gradient(circle, ${selected.color} 0%, ${selected.color}aa 65%, ${selected.color}33 100%)`,
                  boxShadow: `0 0 70px ${selected.color}55`,
                }}
              >
                <div className="text-center">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={phase.label}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="font-serif text-2xl"
                    >
                      {running ? phase.label : "Ready"}
                    </motion.p>
                  </AnimatePresence>
                  <p className="mt-1 font-mono text-3xl">
                    {running ? `${timeLeft}s` : "—"}
                  </p>
                </div>
              </motion.div>
            </div>
            <div className="flex gap-2">
              {selected.phases.map((p, i) => (
                <div
                  key={`${p.label}${i}`}
                  className={`h-1.5 rounded-full transition-all ${i === phaseIndex ? "w-9 bg-[#38735a]" : "w-3 bg-[#d5e2d8]"}`}
                />
              ))}
            </div>
            <p className="mt-4 text-sm text-[#557167]">
              {running
                ? `Let the circle guide your ${phase.label.toLowerCase()}.`
                : "Press start when you are comfortable."}
            </p>
            <div className="mt-7 flex items-center gap-4">
              <button
                onClick={reset}
                aria-label="Restart practice"
                className="grid h-12 w-12 place-items-center rounded-full border border-[#c9d9cd] text-[#41695a] hover:bg-[#edf5ee]"
              >
                <HiArrowPath className="h-5 w-5" />
              </button>
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => setRunning((v) => !v)}
                className="grid h-16 w-16 place-items-center rounded-full text-[#14342d] shadow-lg"
                style={{ background: selected.color }}
                aria-label={running ? "Pause practice" : "Start practice"}
              >
                {running ? (
                  <HiPause className="h-7 w-7" />
                ) : (
                  <HiPlay className="ml-1 h-7 w-7" />
                )}
              </motion.button>
              <button
                onClick={finish}
                className="rounded-full border border-[#c9d9cd] px-4 py-3 text-xs font-bold text-[#41695a] hover:bg-[#edf5ee]"
              >
                Finish
              </button>
            </div>
            <div className="mt-7 flex gap-8 text-center">
              <div>
                <p className="font-serif text-xl">{cycles}</p>
                <p className="text-[10px] uppercase tracking-wider text-[#698278]">
                  cycles
                </p>
              </div>
              <div>
                <p className="font-serif text-xl">{selected.phases.length}</p>
                <p className="text-[10px] uppercase tracking-wider text-[#698278]">
                  steps
                </p>
              </div>
            </div>
          </section>
        </div>
        <AnimatePresence>
          {complete && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 grid place-items-center bg-[#102a25]/40 p-4"
            >
              <motion.div
                initial={{ y: 16, scale: 0.98 }}
                animate={{ y: 0, scale: 1 }}
                className="max-w-sm rounded-[2rem] bg-[#fffdf8] p-7 text-center shadow-2xl"
              >
                <span className="text-3xl">✦</span>
                <h2 className="mt-3 font-serif text-2xl">A moment for you.</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#6d837a]">
                  You made room to pause. That counts.
                </p>
                <button
                  onClick={() => {
                    setComplete(false);
                    navigate("/dashboard");
                  }}
                  className="mt-6 rounded-full bg-[#173b34] px-5 py-3 text-sm font-bold text-white"
                >
                  Back to today
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
