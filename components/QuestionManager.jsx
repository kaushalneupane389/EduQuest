"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Filter,
  Lightbulb,
  LoaderCircle,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AppShell";
import Modal from "@/components/Modal";
import { apiFetch } from "@/lib/client";
import {
  DIFFICULTIES,
  GAME_CATALOG,
  getDifficulty,
  getGame,
  getStage,
} from "@/lib/games";

const LETTERS = ["A", "B", "C", "D"];
const INITIAL_VISIBLE = 10;

function makeBlankForm(gameSlug = "science-forest", stage = 1) {
  const game = getGame(gameSlug) || GAME_CATALOG[0];
  const stageMeta = getStage(game.slug, stage) || game.stages[0];
  return {
    gameSlug: game.slug,
    stage: stageMeta.id,
    topic: stageMeta.topic,
    prompt: "",
    options: ["", "", "", ""],
    correctIndex: 0,
    explanation: "",
    difficulty: "medium",
  };
}

function QuestionFormSkeleton() {
  return (
    <div className="skeleton skeleton-form" aria-hidden="true" />
  );
}

export default function QuestionManager() {
  const { user, toast } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState(() => makeBlankForm());
  const [editing, setEditing] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);
  const promptRef = useRef(null);

  const [filters, setFilters] = useState({ game: "all", stage: "all", query: "" });
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await apiFetch("/api/teacher/questions");
      setQuestions(data.questions || []);
    } catch (error) {
      if (error.status === 401) {
        window.location.href = "/";
        return;
      }
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "teacher") load();
  }, [load, user?.role]);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE);
  }, [filters.game, filters.stage, filters.query]);

  const filtered = useMemo(() => {
    const term = filters.query.trim().toLowerCase();
    return questions.filter((question) => {
      if (filters.game !== "all" && question.gameSlug !== filters.game) return false;
      if (filters.stage !== "all" && Number(question.stage) !== Number(filters.stage)) return false;
      if (
        term &&
        !question.prompt.toLowerCase().includes(term) &&
        !question.topic.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [questions, filters]);

  const stats = useMemo(() => {
    const counts = { "science-forest": 0, "math-kingdom": 0, custom: 0 };
    for (const question of questions) {
      if (counts[question.gameSlug] !== undefined) counts[question.gameSlug] += 1;
      if (!question.isSeed) counts.custom += 1;
    }
    return counts;
  }, [questions]);

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => promptRef.current?.focus(), 350);
  };

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (formErrors[key]) setFormErrors((current) => ({ ...current, [key]: undefined }));
  };

  const handleGameChange = (event) => {
    const gameSlug = event.target.value;
    const nextStage = getStage(gameSlug, form.stage) || getGame(gameSlug).stages[0];
    setForm((current) => ({
      ...current,
      gameSlug,
      stage: nextStage.id,
      topic: nextStage.topic,
    }));
    setFormErrors((current) => ({ ...current, gameSlug: undefined, stage: undefined }));
  };

  const handleStageChange = (event) => {
    const stage = Number(event.target.value);
    const stageMeta = getStage(form.gameSlug, stage);
    setForm((current) => ({
      ...current,
      stage,
      topic: stageMeta?.topic || current.topic,
    }));
    setFormErrors((current) => ({ ...current, stage: undefined }));
  };

  const updateOption = (index, value) => {
    setForm((current) => ({
      ...current,
      options: current.options.map((option, optionIndex) =>
        optionIndex === index ? value : option,
      ),
    }));
    if (formErrors.options) setFormErrors((current) => ({ ...current, options: undefined }));
  };

  const resetForm = () => {
    setEditing(null);
    setForm(makeBlankForm(form.gameSlug, form.stage));
    setFormErrors({});
    setFormError("");
  };

  const startEdit = (question) => {
    setEditing(question);
    setForm({
      gameSlug: question.gameSlug,
      stage: Number(question.stage),
      topic: question.topic,
      prompt: question.prompt,
      options: [...question.options],
      correctIndex: Number(question.correctIndex),
      explanation: question.explanation,
      difficulty: question.difficulty || "medium",
    });
    setFormErrors({});
    setFormError("");
    scrollToForm();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setFormError("");
    setFormErrors({});
    setSaving(true);

    const payload = {
      ...form,
      stage: Number(form.stage),
      correctIndex: Number(form.correctIndex),
      options: form.options.map((option) => option.trim()),
      prompt: form.prompt.trim(),
      topic: form.topic.trim(),
      explanation: form.explanation.trim(),
    };

    try {
      if (editing) {
        const data = await apiFetch(`/api/teacher/questions/${editing.id}`, {
          method: "PATCH",
          body: payload,
        });
        setQuestions((current) =>
          current.map((question) => (question.id === editing.id ? data.question : question)),
        );
        toast("Question updated successfully.", "success");
        resetForm();
      } else {
        const data = await apiFetch("/api/teacher/questions", {
          method: "POST",
          body: payload,
        });
        setQuestions((current) => [data.question, ...current]);
        setFilters({ game: "all", stage: "all", query: "" });
        setForm(makeBlankForm(form.gameSlug, form.stage));
        setEditing(null);
        toast("New question added to the question bank!", "success");
      }
    } catch (error) {
      if (error.status === 401) {
        window.location.href = "/";
        return;
      }
      setFormError(error.message);
      setFormErrors(error.fields || {});
      toast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/teacher/questions/${deleteTarget.id}`, { method: "DELETE" });
      setQuestions((current) => current.filter((question) => question.id !== deleteTarget.id));
      if (editing?.id === deleteTarget.id) resetForm();
      toast("Question deleted.", "success");
      setDeleteTarget(null);
    } catch (error) {
      if (error.status === 401) {
        window.location.href = "/";
        return;
      }
      toast(error.message, "error");
    } finally {
      setDeleting(false);
    }
  };

  if (user?.role !== "teacher") {
    return (
      <div className="eq-card empty-state">
        <div className="empty-emoji" aria-hidden="true">🧑‍🏫</div>
        <h2>This classroom belongs to teachers</h2>
        <p>Log in with a teacher account to add and edit quest questions.</p>
        <a href="/dashboard" className="btn btn-primary">Back to dashboard</a>
      </div>
    );
  }

  const filtersActive =
    filters.game !== "all" || filters.stage !== "all" || filters.query.trim() !== "";
  const visibleQuestions = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visibleQuestions.length;
  const editingStage = editing ? getStage(editing.gameSlug, editing.stage) : null;

  return (
    <div className="stack-lg">
      <header className="page-heading page-heading-row">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} /> Teacher tools
          </span>
          <h1>Manage Questions</h1>
          <p>
            Add, edit, and organize the questions that power every quest. Each
            stage picks 4 questions from its pool.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={scrollToForm}>
          <Plus size={18} /> Add a question
        </button>
      </header>

      <div className="qm-stats">
        <span className="qm-stat-chip">
          <strong>{questions.length}</strong> total questions
        </span>
        <span className="qm-stat-chip qm-stat-forest">
          🔬 Science Forest <strong>{stats["science-forest"]}</strong>
        </span>
        <span className="qm-stat-chip qm-stat-kingdom">
          🏰 Math Kingdom <strong>{stats["math-kingdom"]}</strong>
        </span>
        <span className="qm-stat-chip qm-stat-custom">
          ✏️ Your additions <strong>{stats.custom}</strong>
        </span>
      </div>

      <div className="qm-layout">
        <section className="eq-card qm-form-card" ref={formRef} id="question-form">
          <div className="card-head">
            <div>
              <h2 className="card-title">{editing ? "Edit question" : "Add a question"}</h2>
              <p className="card-sub">
                {editing
                  ? `Updating a question in ${getGame(editing.gameSlug)?.title} · Stage ${editing.stage}.`
                  : "Fill in the details below and it will join the stage pool right away."}
              </p>
            </div>
            <span className="card-head-icon" aria-hidden="true">
              {editing ? <Pencil size={20} /> : <Plus size={20} />}
            </span>
          </div>

          {loading ? (
            <QuestionFormSkeleton />
          ) : (
            <form onSubmit={handleSubmit} className="qm-form" noValidate>
              {formError ? (
                <div className="form-alert" role="alert">
                  <span aria-hidden="true">✏️</span>
                  <span>{formError}</span>
                </div>
              ) : null}

              <div className="form-grid-two qm-select-row">
                <div className="form-group">
                  <label className="field-label" htmlFor="qm-game">Game world</label>
                  <select
                    id="qm-game"
                    className={`input select ${formErrors.gameSlug ? "input-error" : ""}`}
                    value={form.gameSlug}
                    onChange={handleGameChange}
                  >
                    {GAME_CATALOG.map((game) => (
                      <option key={game.slug} value={game.slug}>
                        {game.emoji} {game.title}
                      </option>
                    ))}
                  </select>
                  {formErrors.gameSlug ? <p className="field-error">{formErrors.gameSlug}</p> : null}
                </div>

                <div className="form-group">
                  <label className="field-label" htmlFor="qm-stage">Stage</label>
                  <select
                    id="qm-stage"
                    className={`input select ${formErrors.stage ? "input-error" : ""}`}
                    value={form.stage}
                    onChange={handleStageChange}
                  >
                    {(getGame(form.gameSlug)?.stages || []).map((stage) => (
                      <option key={stage.id} value={stage.id}>
                        Stage {stage.id} · {stage.title}
                      </option>
                    ))}
                  </select>
                  {formErrors.stage ? <p className="field-error">{formErrors.stage}</p> : null}
                </div>
              </div>

              <div className="form-grid-two">
                <div className="form-group">
                  <label className="field-label" htmlFor="qm-topic">Topic</label>
                  <input
                    id="qm-topic"
                    className={`input ${formErrors.topic ? "input-error" : ""}`}
                    value={form.topic}
                    onChange={(event) => updateField("topic", event.target.value)}
                    placeholder="e.g. Plants"
                    maxLength={60}
                  />
                  {formErrors.topic ? <p className="field-error">{formErrors.topic}</p> : null}
                </div>

                <div className="form-group">
                  <label className="field-label" htmlFor="qm-difficulty">Difficulty</label>
                  <select
                    id="qm-difficulty"
                    className="input select"
                    value={form.difficulty}
                    onChange={(event) => updateField("difficulty", event.target.value)}
                  >
                    {DIFFICULTIES.map((difficulty) => (
                      <option key={difficulty.id} value={difficulty.id}>
                        {difficulty.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <div className="flex items-center justify-between gap-3">
                  <label className="field-label" htmlFor="qm-prompt">Question</label>
                  <span className="field-hint">{form.prompt.length}/500</span>
                </div>
                <textarea
                  id="qm-prompt"
                  ref={promptRef}
                  className={`input textarea ${formErrors.prompt ? "input-error" : ""}`}
                  value={form.prompt}
                  onChange={(event) => updateField("prompt", event.target.value)}
                  placeholder="Write a clear, kid-friendly question…"
                  maxLength={500}
                  rows={3}
                />
                {formErrors.prompt ? <p className="field-error">{formErrors.prompt}</p> : null}
              </div>

              <div className="form-group">
                <span className="field-label">Answer options</span>
                <p className="field-hint mb-2">
                  Tap the circle next to the correct answer.
                </p>
                <div className="qm-options">
                  {form.options.map((option, index) => {
                    const isCorrect = Number(form.correctIndex) === index;
                    return (
                      <div
                        key={index}
                        className={`qm-option-row ${isCorrect ? "is-correct" : ""}`}
                      >
                        <span className="option-letter">{LETTERS[index]}</span>
                        <input
                          className="input qm-option-input"
                          value={option}
                          onChange={(event) => updateOption(index, event.target.value)}
                          placeholder={`Option ${LETTERS[index]}`}
                          maxLength={160}
                          aria-label={`Option ${LETTERS[index]}`}
                        />
                        <button
                          type="button"
                          className={`qm-correct-btn ${isCorrect ? "active" : ""}`}
                          onClick={() => setForm((current) => ({ ...current, correctIndex: index }))}
                          aria-pressed={isCorrect}
                          aria-label={`Mark option ${LETTERS[index]} as the correct answer`}
                          title="Mark as correct answer"
                        >
                          {isCorrect ? <Check size={17} strokeWidth={3} /> : null}
                          <span>{isCorrect ? "Correct" : "Mark"}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
                {formErrors.options ? <p className="field-error">{formErrors.options}</p> : null}
                {formErrors.correctIndex ? (
                  <p className="field-error">{formErrors.correctIndex}</p>
                ) : null}
              </div>

              <div className="form-group">
                <div className="flex items-center justify-between gap-3">
                  <label className="field-label" htmlFor="qm-explanation">Explanation</label>
                  <span className="field-hint">{form.explanation.length}/700</span>
                </div>
                <textarea
                  id="qm-explanation"
                  className={`input textarea ${formErrors.explanation ? "input-error" : ""}`}
                  value={form.explanation}
                  onChange={(event) => updateField("explanation", event.target.value)}
                  placeholder="Explain why the answer is correct so students learn from it."
                  maxLength={700}
                  rows={3}
                />
                {formErrors.explanation ? (
                  <p className="field-error">{formErrors.explanation}</p>
                ) : null}
              </div>

              <div className="qm-form-actions">
                <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
                  {saving ? (
                    <LoaderCircle size={19} className="spin" />
                  ) : editing ? (
                    <Save size={19} />
                  ) : (
                    <Plus size={19} />
                  )}
                  {saving ? "Saving…" : editing ? "Save Changes" : "Add Question"}
                </button>
                {editing ? (
                  <button type="button" className="btn btn-white btn-lg" onClick={resetForm}>
                    <X size={18} /> Cancel edit
                  </button>
                ) : null}
              </div>
            </form>
          )}
        </section>

        <section className="eq-card qm-list-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Question Bank</h2>
              <p className="card-sub">
                {loading ? "Loading questions…" : `${filtered.length} of ${questions.length} questions shown`}
              </p>
            </div>
            <span className="card-head-icon card-head-icon-green" aria-hidden="true">
              <Filter size={19} />
            </span>
          </div>

          <div className="qm-filters">
            <div className="field qm-search">
              <Search size={17} className="field-icon" aria-hidden="true" />
              <input
                type="search"
                className="input has-icon"
                placeholder="Search questions or topics…"
                value={filters.query}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, query: event.target.value }))
                }
                aria-label="Search questions"
              />
            </div>
            <select
              className="input select"
              value={filters.game}
              onChange={(event) =>
                setFilters((current) => ({ ...current, game: event.target.value }))
              }
              aria-label="Filter by game"
            >
              <option value="all">All games</option>
              {GAME_CATALOG.map((game) => (
                <option key={game.slug} value={game.slug}>
                  {game.title}
                </option>
              ))}
            </select>
            <select
              className="input select"
              value={filters.stage}
              onChange={(event) =>
                setFilters((current) => ({ ...current, stage: event.target.value }))
              }
              aria-label="Filter by stage"
            >
              <option value="all">All stages</option>
              {[1, 2, 3, 4, 5].map((stage) => (
                <option key={stage} value={stage}>
                  Stage {stage}
                </option>
              ))}
            </select>
            {filtersActive ? (
              <button
                type="button"
                className="btn btn-white btn-sm qm-clear"
                onClick={() => setFilters({ game: "all", stage: "all", query: "" })}
              >
                <X size={15} /> Clear
              </button>
            ) : null}
          </div>

          {loading ? (
            <div className="qm-list-skeleton" aria-hidden="true">
              <div className="skeleton skeleton-row" />
              <div className="skeleton skeleton-row" />
              <div className="skeleton skeleton-row" />
              <div className="skeleton skeleton-row" />
            </div>
          ) : loadError ? (
            <div className="empty-inline">
              <span aria-hidden="true">📡</span>
              <p>{loadError}</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={load}>
                <RotateCcw size={16} /> Try again
              </button>
            </div>
          ) : visibleQuestions.length ? (
            <>
              <ul className="qm-list">
                {visibleQuestions.map((question) => {
                  const game = getGame(question.gameSlug);
                  const stageMeta = getStage(question.gameSlug, question.stage);
                  const difficulty = getDifficulty(question.difficulty);
                  return (
                    <li key={question.id} className="qm-item">
                      <div className="qm-item-top">
                        <div className="qm-item-tags">
                          <span
                            className="chip"
                            style={{ backgroundColor: game?.soft, color: game?.accentDark }}
                          >
                            {game?.emoji} {game?.title}
                          </span>
                          <span className="chip chip-neutral">
                            Stage {question.stage} · {stageMeta?.title || question.topic}
                          </span>
                          <span
                            className="chip"
                            style={{
                              backgroundColor: `${difficulty.color}18`,
                              color: difficulty.color,
                            }}
                          >
                            {difficulty.label}
                          </span>
                          {!question.isSeed ? (
                            <span className="chip chip-custom">Your addition</span>
                          ) : null}
                        </div>
                        <div className="qm-item-actions">
                          <button
                            type="button"
                            className="icon-btn qm-edit-btn"
                            onClick={() => startEdit(question)}
                            aria-label={`Edit question: ${question.prompt}`}
                            title="Edit question"
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn qm-delete-btn"
                            onClick={() => setDeleteTarget(question)}
                            aria-label={`Delete question: ${question.prompt}`}
                            title="Delete question"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>

                      <h3 className="qm-prompt">{question.prompt}</h3>

                      <div className="qm-answer-grid">
                        {question.options.map((option, index) => {
                          const correct = index === Number(question.correctIndex);
                          return (
                            <div
                              key={index}
                              className={`qm-answer ${correct ? "is-correct" : ""}`}
                            >
                              <span className="option-letter option-letter-sm">
                                {LETTERS[index]}
                              </span>
                              <span>{option}</span>
                              {correct ? <Check size={16} strokeWidth={3} /> : null}
                            </div>
                          );
                        })}
                      </div>

                      <p className="qm-explanation">
                        <Lightbulb size={15} />
                        <span>{question.explanation}</span>
                      </p>
                    </li>
                  );
                })}
              </ul>

              {remaining > 0 ? (
                <button
                  type="button"
                  className="btn btn-white btn-block qm-more"
                  onClick={() => setVisibleCount((count) => count + INITIAL_VISIBLE)}
                >
                  Show {Math.min(remaining, INITIAL_VISIBLE)} more questions
                  <span className="qm-more-count">{remaining} remaining</span>
                </button>
              ) : null}
            </>
          ) : (
            <div className="empty-inline">
              <span aria-hidden="true">{filtersActive ? "🔎" : "📝"}</span>
              <p>
                {filtersActive
                  ? "No questions match those filters. Try clearing them."
                  : "No questions yet. Add your first question using the form!"}
              </p>
              {filtersActive ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setFilters({ game: "all", stage: "all", query: "" })}
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          )}
        </section>
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title="Delete this question?"
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn-white"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Keep it
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={confirmDelete}
              disabled={deleting}
            >
              {deleting ? <LoaderCircle size={18} className="spin" /> : <Trash2 size={17} />}
              {deleting ? "Deleting…" : "Delete question"}
            </button>
          </>
        }
      >
        <p className="modal-text">
          This question will be removed from the question bank and won&apos;t appear
          in future quests. This can&apos;t be undone.
        </p>
        {deleteTarget ? (
          <div className="modal-quote">
            <strong>{deleteTarget.prompt}</strong>
            <span>
              {getGame(deleteTarget.gameSlug)?.title} · Stage {deleteTarget.stage}
              {editingStage && editing?.id === deleteTarget.id ? " · currently editing" : ""}
            </span>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
