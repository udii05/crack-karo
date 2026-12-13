"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Clock3,
  FileText,
  FolderKanban,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Project, api } from "@/lib/api";

function formatDate(value: string | null | undefined) {
  if (!value) return "Not practiced yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default function ProjectCornerPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [formError, setFormError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function loadProjects() {
    setLoading(true);
    setError("");
    try {
      setProjects(await api.listProjects());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your projects.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProjects();
  }, []);

  function openNew() {
    setEditing(null);
    setTitle("");
    setDetails("");
    setFormError("");
    setShowForm(true);
  }

  function openEdit(project: Project) {
    setEditing(project);
    setTitle(project.title);
    setDetails(project.details);
    setFormError("");
    setShowForm(true);
  }

  function closeForm() {
    if (saving || extracting) return;
    setShowForm(false);
    setEditing(null);
    setFormError("");
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setExtracting(true);
    setFormError("");
    try {
      const result = await api.extractProjectDocument(file);
      setDetails(result.text);
      if (!title.trim()) {
        setTitle(result.filename.replace(/\.[^.]+$/, ""));
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not read that file.");
    } finally {
      setExtracting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function saveProject() {
    if (!title.trim() || details.trim().length < 20) {
      setFormError("Add a project name and at least a few details about it.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      if (editing) {
        await api.updateProject(editing.id, title.trim(), details.trim());
      } else {
        await api.createProject(title.trim(), details.trim());
      }
      await loadProjects();
      setShowForm(false);
      setEditing(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save this project.");
    } finally {
      setSaving(false);
    }
  }

  async function removeProject(project: Project) {
    if (
      !window.confirm(
        `Delete "${project.title}" and its saved practice sessions? This cannot be undone.`
      )
    ) {
      return;
    }
    setError("");
    try {
      await api.deleteProject(project.id);
      setProjects((current) => current.filter((item) => item.id !== project.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete this project.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="ic-page-head flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <FolderKanban className="h-5 w-5" />
            </span>
            <h1>Project Corner</h1>
          </div>
          <p className="mt-2 max-w-2xl">
            Bring one project and practice defending every detail. The AI stays
            grounded in your project, asks follow-ups, and keeps going until you end
            the session.
          </p>
        </div>
        <button type="button" onClick={openNew} className="btn-primary shrink-0">
          <Plus className="h-4 w-4" />
          New project
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1].map((item) => (
            <div key={item} className="card animate-pulse">
              <div className="h-5 w-40 rounded bg-slate-100" />
              <div className="mt-4 h-3 w-full rounded bg-slate-100" />
              <div className="mt-2 h-3 w-2/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="card py-14 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
            <FolderKanban className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-bold text-ink-900">
            Your projects live here
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            Add a hackathon build, a side project, or a work project. Paste the
            details or upload a PDF or DOCX, then practice until the story is airtight.
          </p>
          <button type="button" onClick={openNew} className="btn-primary mt-5">
            <Plus className="h-4 w-4" />
            Add your first project
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <article key={project.id} className="card flex flex-col">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <FolderKanban className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-bold text-ink-900">
                      {project.title}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3 w-3" />
                        {formatDate(project.last_practiced_at)}
                      </span>
                      <span>
                        {project.session_count} session
                        {project.session_count === 1 ? "" : "s"}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(project)}
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-50 hover:text-brand-600"
                    aria-label={`Edit ${project.title}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeProject(project)}
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    aria-label={`Delete ${project.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-slate-500">
                {project.details}
              </p>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  <Sparkles className="h-3.5 w-3.5 text-brand-500" />
                  Project-grounded AI
                </span>
                <Link
                  href={`/dashboard/projects/${project.id}/practice`}
                  className="btn-primary btn-sm"
                >
                  Practice
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-3 sm:items-center sm:p-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-form-title"
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-line p-5">
              <div>
                <h2
                  id="project-form-title"
                  className="text-lg font-bold text-ink-900"
                >
                  {editing ? "Edit project" : "New project"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Give the AI enough detail to ask specific, project-only questions.
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-700"
                aria-label="Close project form"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <label
                  htmlFor="project-title"
                  className="text-xs font-semibold text-slate-600"
                >
                  Project name
                </label>
                <input
                  id="project-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={160}
                  placeholder="e.g. Crack Karo — AI interview coach"
                  className="input mt-1.5 w-full"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="project-details"
                    className="text-xs font-semibold text-slate-600"
                  >
                    Full project details
                  </label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={extracting}
                    className="btn-secondary btn-sm"
                  >
                    {extracting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {extracting ? "Reading file..." : "Upload PDF / DOCX"}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    className="hidden"
                    onChange={(event) => void handleFile(event.target.files?.[0])}
                  />
                </div>
                <textarea
                  id="project-details"
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  rows={12}
                  maxLength={50000}
                  placeholder="Paste the project overview, architecture, stack, your role, key decisions, challenges, metrics, what you built, and what you would improve..."
                  className="input mt-1.5 w-full resize-y leading-relaxed"
                />
                <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <FileText className="h-3 w-3" />
                    PDF, DOCX, TXT, or Markdown · max 5 MB
                  </span>
                  <span>{details.length.toLocaleString()} / 50,000</span>
                </div>
              </div>

              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving || extracting}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void saveProject()}
                  disabled={saving || extracting}
                  className="btn-primary"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {saving ? "Saving..." : editing ? "Save changes" : "Save project"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
