import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  HiCheckCircle,
  HiShieldCheck,
  HiArrowLeft,
  HiArrowRight,
} from "react-icons/hi2";
import Logo from "@/components/ui/Logo";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types";

const neverDoes = [
  "Share your data with anyone without your consent",
  "Push you into clinical care before you're ready",
  "Store your real name if you don't want to share it",
  "Judge your pace or your path",
];

const patientSteps = ["Who you are", "What you need", "Your first step"];

const needs = [
  { id: "lonely", label: "Feeling lonely or isolated" },
  { id: "anxious", label: "Anxiety or stress" },
  { id: "grief", label: "Grief or loss" },
  { id: "relation", label: "Relationship struggles" },
  { id: "sleep", label: "Sleep problems" },
  { id: "work", label: "Work burnout" },
  { id: "general", label: "General wellbeing" },
];

const firstSteps = [
  {
    id: "ai",
    label: "Talk to the AI companion",
    desc: "Start right now, anonymously",
  },
  {
    id: "meditate",
    label: "Try a meditation",
    desc: "5 minutes, voice-guided",
  },
  {
    id: "community",
    label: "Join a community group",
    desc: "Connect with people like me",
  },
  {
    id: "mentor",
    label: "Book a mentor session",
    desc: "Structured 1:1 conversation",
  },
];

const doctorFocus = [
  { id: "anxiety", label: "Anxiety & stress" },
  { id: "depression", label: "Depression & mood" },
  { id: "relationships", label: "Relationships" },
  { id: "trauma", label: "Trauma-informed care" },
  { id: "youth", label: "Youth & students" },
  { id: "workplace", label: "Workplace wellbeing" },
];
const volunteerFocus = [
  { id: "listening", label: "Active listening" },
  { id: "peer", label: "Peer support" },
  { id: "loneliness", label: "Loneliness support" },
  { id: "stress", label: "Stress check-ins" },
  { id: "students", label: "Student support" },
  { id: "crisis", label: "Crisis escalation" },
];

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("patient");
  const [selectedNeeds, setSelectedNeeds] = useState<string[]>([]);
  const [firstStep, setFirstStep] = useState("");
  const [credential, setCredential] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const toggleNeed = (id: string) =>
    setSelectedNeeds((prev) =>
      prev.includes(id) ? prev.filter((n) => n !== id) : [...prev, id],
    );

  const handleFinish = async () => {
    setLoading(true);
    setError("");
    try {
      const user = await register(name, email, password, role, {
        interests: selectedNeeds,
        first_step: firstStep,
        credential,
        experience_years: experienceYears,
      });
      navigate(
        user.role === "doctor"
          ? "/doctor"
          : user.role === "volunteer"
            ? "/volunteer"
            : "/dashboard",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create your account",
      );
    } finally {
      setLoading(false);
    }
  };

  const steps =
    role === "doctor"
      ? ["Your identity", "Your clinical profile", "How you practise"]
      : role === "volunteer"
        ? ["Your identity", "How you support", "Your availability"]
        : patientSteps;
  const canNext = [
    name.trim().length > 0 && email.includes("@") && password.length >= 8,
    selectedNeeds.length > 0 &&
      (role !== "doctor" || credential.trim().length > 0),
    firstStep.length > 0,
  ];
  const focusOptions =
    role === "doctor"
      ? doctorFocus
      : role === "volunteer"
        ? volunteerFocus
        : needs;
  const focusTitle =
    role === "doctor"
      ? "Tell us about your practice."
      : role === "volunteer"
        ? "How would you like to support people?"
        : "What's on your mind?";
  const focusDescription =
    role === "doctor"
      ? "This creates the profile patients use when choosing a psychologist."
      : role === "volunteer"
        ? "Choose the kinds of support you feel comfortable offering."
        : "Select everything that feels relevant — there's no wrong answer.";
  const finalOptions =
    role === "doctor"
      ? [
          {
            id: "audio",
            label: "Offer audio sessions",
            desc: "Private, scheduled conversations",
          },
          {
            id: "video",
            label: "Offer video sessions",
            desc: "Face-to-face care when appropriate",
          },
          {
            id: "both",
            label: "Offer both formats",
            desc: "Let patients choose what feels comfortable",
          },
        ]
      : role === "volunteer"
        ? [
            {
              id: "weekly",
              label: "A few hours each week",
              desc: "Be available when you have capacity",
            },
            {
              id: "live",
              label: "Live listening shifts",
              desc: "Go live when you are ready to take a call",
            },
            {
              id: "flexible",
              label: "Flexible support",
              desc: "Choose your own availability each week",
            },
          ]
        : firstSteps;

  return (
    <div className="page-bg min-h-screen flex">
      {/* Left panel */}
      <div className="hidden md:flex flex-col justify-between w-[45%] bg-[#123128] p-10 relative overflow-hidden">
        <div className="absolute inset-0 hero-mesh" />
        <div className="relative z-10">
          <Logo size="md" showTagline light={false} />
        </div>

        {/* Progress */}
        <div className="relative z-10 flex flex-col gap-4">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center gap-3">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all
                ${i < step ? "bg-sage-300 text-navy-900" : i === step ? "bg-sage-300/20 border border-sage-300 text-sage-300" : "bg-white/5 text-navy-400"}`}
              >
                {i < step ? <HiCheckCircle className="w-4 h-4" /> : i + 1}
              </div>
              <span
                className={`text-sm transition-colors ${i === step ? "text-white font-medium" : "text-navy-400"}`}
              >
                {s}
              </span>
            </div>
          ))}
        </div>

        {/* Privacy */}
        <div className="relative z-10">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <HiShieldCheck className="w-4 h-4 text-sage-300" />
              <span className="text-sm font-semibold text-white">
                What Saathi never does
              </span>
            </div>
            {neverDoes.map((item) => (
              <div key={item} className="flex items-start gap-2 mb-2">
                <HiCheckCircle className="w-3.5 h-3.5 text-sage-300 flex-shrink-0 mt-0.5" />
                <span className="text-xs text-navy-300">{item}</span>
              </div>
            ))}
            <div className="mt-3 pt-3 border-t border-white/10 text-[10px] text-navy-400">
              Your data is encrypted end-to-end · HIPAA · GDPR · India DPDP Act
              2023 compliant
            </div>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12 bg-[var(--bg-base)] relative">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>

        {/* Step progress bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-[var(--border)]">
          <motion.div
            className="h-full bg-sage-300"
            animate={{ width: `${((step + 1) / steps.length) * 100}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>

        <div className="w-full max-w-sm">
          <div className="md:hidden mb-6">
            <Logo size="sm" light={false} />
          </div>

          <AnimatePresence mode="wait">
            {/* ── STEP 0: Who you are ── */}
            {step === 0 && (
              <motion.div
                key="step0"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.35 }}
              >
                <h1 className="font-serif text-3xl text-[var(--text-primary)] mb-1">
                  Let's start gently.
                </h1>
                <p className="text-sm text-[var(--text-secondary)] mb-8">
                  Just the basics — everything else can wait.
                </p>

                <div className="flex flex-col gap-4">
                  <div>
                    <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1.5">
                      What should we call you?
                    </label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="A name, a nickname, anything"
                      className="input"
                    />
                    <p className="text-[10px] text-[var(--text-muted)] mt-1">
                      You can stay completely anonymous if you prefer
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1.5">
                      Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--text-secondary)] block mb-2">
                      I am joining as…
                    </label>
                    <div className="flex gap-2">
                      {(["patient", "doctor", "volunteer"] as UserRole[]).map(
                        (r) => (
                          <button
                            key={r}
                            onClick={() => setRole(r)}
                            className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all
                            ${role === r ? "bg-sage-300 text-navy-900 border-sage-300" : "border-[var(--border-mid)] text-[var(--text-secondary)] hover:border-[var(--border-high)]"}`}
                          >
                            {r === "patient"
                              ? "User"
                              : r === "doctor"
                                ? "Psychologist"
                                : "Volunteer"}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ── STEP 1: What you need ── */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.35 }}
              >
                <h1 className="font-serif text-3xl text-[var(--text-primary)] mb-1">
                  {focusTitle}
                </h1>
                <p className="text-sm text-[var(--text-secondary)] mb-6">
                  {focusDescription}
                </p>
                {role === "doctor" && (
                  <div className="mb-4 grid gap-3">
                    <input
                      value={credential}
                      onChange={(e) => setCredential(e.target.value)}
                      placeholder="Highest qualification / licence (e.g. M.Phil Clinical Psychology)"
                      className="input"
                    />
                    <input
                      type="number"
                      min="0"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      placeholder="Years of clinical experience"
                      className="input"
                    />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {focusOptions.map((n) => {
                    const sel = selectedNeeds.includes(n.id);
                    return (
                      <motion.button
                        key={n.id}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => toggleNeed(n.id)}
                        className={`py-3 px-3 rounded-xl text-sm text-left border transition-all
                          ${sel ? "bg-sage-300/15 border-sage-300/50 text-sage-300" : "border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-mid)]"}`}
                      >
                        <HiCheckCircle
                          className={`w-3.5 h-3.5 mb-1.5 ${sel ? "text-sage-300" : "opacity-0"}`}
                        />
                        {n.label}
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* ── STEP 2: First step ── */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.35 }}
              >
                <h1 className="font-serif text-3xl text-[var(--text-primary)] mb-1">
                  {role === "doctor"
                    ? "Choose how you will connect."
                    : role === "volunteer"
                      ? "Choose your rhythm."
                      : "One small step."}
                </h1>
                <p className="text-sm text-[var(--text-secondary)] mb-6">
                  {role === "doctor"
                    ? "Patients will see these options once your profile is active."
                    : role === "volunteer"
                      ? "You stay in control: go live only when you are ready."
                      : "What feels right for your very first session?"}
                </p>
                <div className="flex flex-col gap-3">
                  {finalOptions.map((fs) => {
                    const sel = firstStep === fs.id;
                    return (
                      <motion.button
                        key={fs.id}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setFirstStep(fs.id)}
                        className={`p-4 rounded-xl text-left border transition-all
                          ${sel ? "bg-sage-300/15 border-sage-300/50" : "border-[var(--border)] hover:border-[var(--border-mid)]"}`}
                      >
                        <div
                          className={`text-sm font-medium mb-0.5 ${sel ? "text-sage-300" : "text-[var(--text-primary)]"}`}
                        >
                          {fs.label}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {fs.desc}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation */}
          {error && (
            <p role="alert" className="text-sm text-red-400 mt-4">
              {error}
            </p>
          )}
          <div className="flex gap-3 mt-8">
            {step > 0 && (
              <button
                onClick={() => setStep((s) => s - 1)}
                className="btn-ghost flex items-center gap-2 px-5 py-2.5"
              >
                <HiArrowLeft className="w-4 h-4" /> Back
              </button>
            )}
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={
                step < steps.length - 1
                  ? () => setStep((s) => s + 1)
                  : handleFinish
              }
              disabled={!canNext[step] || loading}
              className="btn-primary flex-1 flex items-center justify-center gap-2 py-3 disabled:opacity-50"
            >
              {loading ? (
                <svg
                  className="w-5 h-5 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8z"
                  />
                </svg>
              ) : step < steps.length - 1 ? (
                <>
                  Continue <HiArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  Begin my journey <HiArrowRight className="w-4 h-4" />
                </>
              )}
            </motion.button>
          </div>

          <p className="text-center text-xs text-[var(--text-muted)] mt-4">
            Already have an account?{" "}
            <Link to="/signin" className="text-sage-300 hover:text-sage-400">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
