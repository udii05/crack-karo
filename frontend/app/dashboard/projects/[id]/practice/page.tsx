"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  FolderKanban,
  Loader2,
  Send,
  Sparkles,
  Square,
} from "lucide-react";
import { Project, ProjectSession, api } from "@/lib/api";
import { useSpeech } from "@/lib/useSpeech";
import VoiceInterview from "@/components/VoiceInterview";

export default function ProjectPracticePage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [session, setSession] = useState<ProjectSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState("");
  const [typedAnswer, setTypedAnswer] = useState("");
  const { stopSpeaking, stopListening } = useSpeech();

  const questionCount = useMemo(
    () =>
      session?.messages.filter((message) => message.role === "assistant").length || 0,
    [session]
  );
  const currentQuestion = useMemo(() => {
    const last = [...(session?.messages || [])]
      .reverse()
      .find((message) => message.role === "assistant");
    return last?.content || "";
  }, [session]);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      setLoading(true);
      setError("");
      try {
        const loaded = await api.getProject(projectId);
        if (cancelled) return;
        setProject(loaded);
        const created = await api.startProjectSession(projectId);
        if (cancelled) return;
        setSession(created);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not start this project session."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  async function startNewSession() {
    setStarting(true);
    setError("");
    setTypedAnswer("");
    try {
      const created = await api.startProjectSession(projectId);
      setSession(created);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not start another session."
      );
    } finally {
      setStarting(false);
    }
  }

  async function submitAnswer(answer: string) {
    if (!session || session.status !== "active") return;
    const text = answer.trim();
    if (!text) return;
    setSubmitting(true);
    setError("");
    try {
      const updated = await api.answerProjectSession(session.id, text);
      setSession(updated);
      setTypedAnswer("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send your answer."
      );
      throw err;
    } finally {
      setSubmitting(false);
    }
  }

  async function endSession() {
    if (!session || session.status !== "active") return;
    setEnding(true);
    setError("");
    stopSpeaking();
    void stopListening();
    try {
      setSession(await api.endProjectSession(session.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not end the session.");
    } finally {
      setEnding(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="card animate-pulse">
          <div className="h-5 w-52 rounded bg-slate-100" />
          <div className="mt-3 h-3 w-2/3 rounded bg-slate-100" />
        </div>
        <div className="card animate-pulse">
          <div className="h-4 w-32 rounded bg-slate-100" />
          <div className="mt-4 h-20 rounded-xl bg-slate-50" />
        </div>
      </div>
    );
  }

  if (error && !project) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="card text-center">
          <h1 className="text-lg font-bold text-ink-900">Could not open project</h1>
          <p className="mt-2 text-sm text-red-600">{error}</p>
          <Link href="/dashboard/projects" className="btn-secondary mt-5">
            <ArrowLeft className="h-4 w-4" />
            Back to Project Corner
          </Link>
        </div>
      </div>
    );
  }

  if (session?.status === "ended") {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="card text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-ink-900">Session saved</h1>
          <p className="mt-1 text-sm text-slate-500">
            {project?.title} · {questionCount} project question
            {questionCount === 1 ? "" : "s"} answered
          </p>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-500">
            You can start another session whenever you want. The next one will read
            the latest version of your project details.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => void startNewSession()}
              disabled={starting}
              className="btn-primary"
            >
              {starting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Practice again
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard/projects")}
              className="btn-secondary"
            >
              <FolderKanban className="h-4 w-4" />
              Back to Project Corner
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/dashboard/projects"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition-colors hover:text-brand-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Project Corner
          </Link>
          <div className="mt-2 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <FolderKanban className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-ink-900">
                {project?.title || "Project practice"}
              </h1>
              <p className="text-xs text-slate-400">
                Question {questionCount} · Project-grounded follow-ups
              </p>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void endSession()}
          disabled={ending || submitting}
          className="btn-secondary btn-sm shrink-0"
        >
          {ending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Square className="h-3.5 w-3.5" />
          )}
          End session
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="card max-h-[34rem] space-y-4 overflow-y-auto">
        {session?.messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                message.role === "user"
                  ? "rounded-br-sm bg-brand-600 text-white"
                  : "rounded-bl-sm bg-[#f5f8fd] text-slate-700"
              }`}
            >
              <div
                className={`mb-1 text-[10px] font-semibold uppercase tracking-wide ${
                  message.role === "user" ? "text-brand-100" : "text-slate-400"
                }`}
              >
                {message.role === "user" ? "You" : "Interviewer"}
              </div>
              {message.content}
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Current question
            </div>
            <p className="mt-1 text-sm font-medium leading-relaxed text-ink-900">
              {currentQuestion || "Preparing your first question..."}
            </p>
          </div>
          <Sparkles className="h-5 w-5 shrink-0 text-brand-500" />
        </div>
      </div>

      <VoiceInterview
        question={currentQuestion}
        onAnswer={submitAnswer}
        disabled={submitting || ending}
      />

      <div className="card">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Prefer typing?
        </div>
        <textarea
          value={typedAnswer}
          onChange={(event) => setTypedAnswer(event.target.value)}
          rows={4}
          placeholder="Type your answer here if you cannot use the microphone..."
          className="input mt-2 w-full resize-y"
        />
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => void submitAnswer(typedAnswer).catch(() => undefined)}
            disabled={!typedAnswer.trim() || submitting || ending}
            className="btn-primary btn-sm"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Send answer
          </button>
        </div>
      </div>
    </div>
  );
}
