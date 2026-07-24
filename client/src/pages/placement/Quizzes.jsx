import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAtssStatus, AtssLocked } from "./useAtssStatus";

const API = "http://localhost:5000/api/placement";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const CATEGORIES = [
  { value: "aptitude", label: "Aptitude" },
  { value: "coding", label: "Coding" },
  { value: "technical", label: "Technical" },
  { value: "communication", label: "Communication" },
  { value: "hr", label: "HR" },
];

const emptyQuizForm = { title: "", category: "aptitude", description: "", durationMinutes: 15, questions: [] };
const emptyQuestion = { questionText: "", options: ["", ""], correctOptionIndex: 0 };

function Quizzes() {
  const { isAtss, checked, isStaff } = useAtssStatus();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("");
  const [showBuilder, setShowBuilder] = useState(false);
  const [quizForm, setQuizForm] = useState(emptyQuizForm);

  // Active attempt state
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [myResults, setMyResults] = useState([]);
  const [showResults, setShowResults] = useState(false);

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/quizzes`, { ...authHeader(), params: { category } });
      setQuizzes(res.data.data);
    } catch (err) {
      console.error("Fetch quizzes failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (checked && (isAtss || isStaff)) fetchQuizzes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked, isAtss, isStaff, category]);

  const handleDeleteQuiz = async (id) => {
    if (!window.confirm("Delete this quiz?")) return;
    try {
      await axios.delete(`${API}/quizzes/${id}`, authHeader());
      fetchQuizzes();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  const startQuiz = async (id) => {
    try {
      const res = await axios.get(`${API}/quizzes/${id}/attempt`, authHeader());
      setActiveQuiz(res.data.data);
      setAnswers({});
      setResult(null);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to load quiz");
    }
  };

  const submitQuiz = async () => {
    const payload = {
      answers: Object.entries(answers).map(([questionIndex, selectedOptionIndex]) => ({
        questionIndex: Number(questionIndex),
        selectedOptionIndex,
      })),
    };
    try {
      const res = await axios.post(`${API}/quizzes/${activeQuiz._id}/submit`, payload, authHeader());
      setResult(res.data.data);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to submit quiz");
    }
  };

  const fetchMyResults = async () => {
    try {
      const res = await axios.get(`${API}/quizzes/my-results`, authHeader());
      setMyResults(res.data.data);
      setShowResults(true);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to fetch results");
    }
  };

  // Quiz builder helpers
  const addQuestion = () => setQuizForm({ ...quizForm, questions: [...quizForm.questions, { ...emptyQuestion, options: ["", ""] }] });
  const updateQuestion = (i, field, value) => {
    const updated = [...quizForm.questions];
    updated[i] = { ...updated[i], [field]: value };
    setQuizForm({ ...quizForm, questions: updated });
  };
  const updateOption = (qIndex, optIndex, value) => {
    const updated = [...quizForm.questions];
    const opts = [...updated[qIndex].options];
    opts[optIndex] = value;
    updated[qIndex] = { ...updated[qIndex], options: opts };
    setQuizForm({ ...quizForm, questions: updated });
  };
  const addOption = (qIndex) => {
    const updated = [...quizForm.questions];
    updated[qIndex] = { ...updated[qIndex], options: [...updated[qIndex].options, ""] };
    setQuizForm({ ...quizForm, questions: updated });
  };
  const removeQuestion = (i) => setQuizForm({ ...quizForm, questions: quizForm.questions.filter((_, idx) => idx !== i) });

  const handleCreateQuiz = async (e) => {
    e.preventDefault();
    if (quizForm.questions.length === 0) return alert("Add at least one question");
    try {
      await axios.post(`${API}/quizzes`, quizForm, authHeader());
      setShowBuilder(false);
      setQuizForm(emptyQuizForm);
      fetchQuizzes();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create quiz");
    }
  };

  if (!checked) return <p>Checking access…</p>;
  if (!isAtss && !isStaff) return <AtssLocked />;

  // ── ACTIVE QUIZ ATTEMPT VIEW ──────────────────────────────────
  if (activeQuiz) {
    return (
      <div>
        <div className="placement-page-header">
          <h2>{activeQuiz.title}</h2>
          <button className="placement-btn secondary" onClick={() => setActiveQuiz(null)}>
            Exit
          </button>
        </div>

        {result ? (
          <div className="placement-table-wrap" style={{ padding: 24, textAlign: "center" }}>
            <h3>
              Score: {result.score} / {result.totalQuestions}
            </h3>
            <button className="placement-btn" onClick={() => setActiveQuiz(null)}>
              Back to Quizzes
            </button>
          </div>
        ) : (
          <div className="placement-table-wrap" style={{ padding: 20 }}>
            {activeQuiz.questions.map((q) => (
              <div key={q.index} style={{ marginBottom: 18, paddingBottom: 14, borderBottom: "1px solid #eef1f6" }}>
                <p style={{ fontWeight: 600 }}>
                  {q.index + 1}. {q.questionText}
                </p>
                {q.options.map((opt, i) => (
                  <label key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, marginBottom: 4 }}>
                    <input
                      type="radio"
                      name={`q-${q.index}`}
                      checked={answers[q.index] === i}
                      onChange={() => setAnswers({ ...answers, [q.index]: i })}
                    />
                    {opt}
                  </label>
                ))}
              </div>
            ))}
            <button className="placement-btn" onClick={submitQuiz}>
              Submit Quiz
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="placement-page-header">
        <h2>Quizzes</h2>
        <div>
          {!isStaff && (
            <button className="placement-btn secondary" onClick={fetchMyResults} style={{ marginRight: 8 }}>
              My Results
            </button>
          )}
          {isStaff && (
            <button className="placement-btn" onClick={() => setShowBuilder(true)}>
              + New Quiz
            </button>
          )}
        </div>
      </div>

      <div className="placement-toolbar">
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="placement-cards-grid">
        {loading ? (
          <p>Loading...</p>
        ) : quizzes.length === 0 ? (
          <p>No quizzes available yet.</p>
        ) : (
          quizzes.map((q) => (
            <div className="placement-card" key={q._id}>
              <div className="label">{CATEGORIES.find((c) => c.value === q.category)?.label}</div>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{q.title}</div>
              <p style={{ fontSize: 13, color: "#667085" }}>
                {q.questionCount || q.questions?.length || 0} questions • {q.durationMinutes} min
              </p>
              {!isStaff && (
                <button className="placement-btn" onClick={() => startQuiz(q._id)}>
                  Start Quiz
                </button>
              )}
              {isStaff && (
                <button className="placement-btn danger" onClick={() => handleDeleteQuiz(q._id)}>
                  Delete
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {showResults && (
        <div className="placement-modal-overlay" onClick={() => setShowResults(false)}>
          <div className="placement-modal" onClick={(e) => e.stopPropagation()}>
            <h3>My Quiz Results</h3>
            <div className="placement-table-wrap">
              <table className="placement-table">
                <thead>
                  <tr>
                    <th>Quiz</th>
                    <th>Score</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {myResults.length === 0 ? (
                    <tr>
                      <td colSpan={3}>No attempts yet.</td>
                    </tr>
                  ) : (
                    myResults.map((r) => (
                      <tr key={r._id}>
                        <td>{r.quiz?.title || "—"}</td>
                        <td>
                          {r.score}/{r.totalQuestions}
                        </td>
                        <td>{new Date(r.submittedAt).toLocaleDateString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="placement-modal-actions">
              <button className="placement-btn secondary" onClick={() => setShowResults(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showBuilder && (
        <div className="placement-modal-overlay" onClick={() => setShowBuilder(false)}>
          <div className="placement-modal" style={{ maxWidth: 700 }} onClick={(e) => e.stopPropagation()}>
            <h3>New Quiz</h3>
            <form onSubmit={handleCreateQuiz}>
              <div className="placement-form-grid">
                <label className="full-width">
                  Title
                  <input required value={quizForm.title} onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })} />
                </label>
                <label>
                  Category
                  <select value={quizForm.category} onChange={(e) => setQuizForm({ ...quizForm, category: e.target.value })}>
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Duration (min)
                  <input
                    type="number"
                    value={quizForm.durationMinutes}
                    onChange={(e) => setQuizForm({ ...quizForm, durationMinutes: e.target.value })}
                  />
                </label>
                <label className="full-width">
                  Description
                  <textarea rows={2} value={quizForm.description} onChange={(e) => setQuizForm({ ...quizForm, description: e.target.value })} />
                </label>
              </div>

              <h4>Questions</h4>
              {quizForm.questions.map((q, qi) => (
                <div key={qi} style={{ border: "1px solid #eef1f6", borderRadius: 8, padding: 12, marginBottom: 10 }}>
                  <input
                    placeholder="Question text"
                    style={{ width: "100%", marginBottom: 8 }}
                    value={q.questionText}
                    onChange={(e) => updateQuestion(qi, "questionText", e.target.value)}
                  />
                  {q.options.map((opt, oi) => (
                    <div key={oi} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
                      <input
                        type="radio"
                        name={`correct-${qi}`}
                        checked={q.correctOptionIndex === oi}
                        onChange={() => updateQuestion(qi, "correctOptionIndex", oi)}
                      />
                      <input
                        placeholder={`Option ${oi + 1}`}
                        style={{ flex: 1 }}
                        value={opt}
                        onChange={(e) => updateOption(qi, oi, e.target.value)}
                      />
                    </div>
                  ))}
                  <button type="button" className="placement-btn secondary" onClick={() => addOption(qi)}>
                    + Option
                  </button>{" "}
                  <button type="button" className="placement-btn danger" onClick={() => removeQuestion(qi)}>
                    Remove Question
                  </button>
                </div>
              ))}
              <button type="button" className="placement-btn secondary" onClick={addQuestion}>
                + Add Question
              </button>

              <div className="placement-modal-actions">
                <button type="button" className="placement-btn secondary" onClick={() => setShowBuilder(false)}>
                  Cancel
                </button>
                <button type="submit" className="placement-btn">
                  Create Quiz
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Quizzes;
