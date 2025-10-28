// src/AdminDashboard.js
import React, { useEffect, useState } from "react";

const API_URL = "http://localhost:5000";

export default function AdminDashboard({ auth, logout }) {
  const [questions, setQuestions] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({
    question: "",
    options: ["", "", "", ""],
    correctAnswer: "",
  });
  const [editingId, setEditingId] = useState(null);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [userFetchError, setUserFetchError] = useState(null);
  const [questionsFetchError, setQuestionsFetchError] = useState(null);

  // Fetch questions from admin route (includes correctAnswer)
  const fetchQuestions = () => {
    setQuestionsFetchError(null);

    fetch(`${API_URL}/questions/admin`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch questions");
        return res.json();
      })
      .then(setQuestions)
      .catch((err) => {
        console.error(err);
        setQuestionsFetchError(err.message);
      });
  };

  const fetchUsers = () => {
    setLoadingUsers(true);
    setUserFetchError(null);

    fetch(`${API_URL}/users`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
      .then((res) => {
        if (!res.ok) {
          if (res.status === 401)
            throw new Error("Unauthorized access - invalid token");
          else throw new Error("Failed to fetch users");
        }
        return res.json();
      })
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error("Unexpected users data format");
        }
        setUsers(data);
        setLoadingUsers(false);
      })
      .catch((err) => {
        console.error(err);
        setUserFetchError(err.message);
        setLoadingUsers(false);
      });
  };

  useEffect(() => {
    fetchQuestions();
    fetchUsers();
  }, []);

  const handleInputChange = (idx, value) => {
    const newOptions = [...form.options];
    newOptions[idx] = value;
    setForm({ ...form, options: newOptions });
  };

  const resetForm = () => {
    setForm({ question: "", options: ["", "", "", ""], correctAnswer: "" });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.question || form.options.some((o) => !o) || !form.correctAnswer) {
      alert("Fill all fields");
      return;
    }

    const payload = {
      question: form.question,
      options: form.options,
      correctAnswer: form.correctAnswer,
    };

    try {
      const method = editingId ? "PUT" : "POST";
      const url = editingId
        ? `${API_URL}/questions/${editingId}`
        : `${API_URL}/questions`;

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to save question");

      alert(editingId ? "Question updated" : "Question added");
      resetForm();
      fetchQuestions();
    } catch (error) {
      alert(error.message);
    }
  };

  const handleEdit = (q) => {
    setForm({
      question: q.question,
      options: q.options,
      correctAnswer: q.correctAnswer,
    });
    setEditingId(q._id);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this question?")) return;
    try {
      const res = await fetch(`${API_URL}/questions/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${auth.token}` },
      });
      if (!res.ok) throw new Error("Failed to delete");
      alert("Question deleted");
      fetchQuestions();
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <div className="container">
      <h2>Admin Dashboard</h2>
      <button onClick={logout}>Logout</button>

      <h3>Add / Edit Question</h3>
      <form onSubmit={handleSubmit}>
        <input
          placeholder="Question"
          value={form.question}
          onChange={(e) => setForm({ ...form, question: e.target.value })}
          required
        />
        {form.options.map((opt, i) => (
          <input
            key={i}
            placeholder={`Option ${i + 1}`}
            value={opt}
            onChange={(e) => handleInputChange(i, e.target.value)}
            required
          />
        ))}
        <input
          placeholder="Correct Answer"
          value={form.correctAnswer}
          onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })}
          required
        />
        <button type="submit">{editingId ? "Update" : "Add"} Question</button>
        {editingId && (
          <button type="button" onClick={resetForm}>
            Cancel
          </button>
        )}
      </form>

      <h3>Existing Questions</h3>
      {questionsFetchError ? (
        <p style={{ color: "red" }}>Error loading questions: {questionsFetchError}</p>
      ) : questions.length === 0 ? (
        <p>No questions found</p>
      ) : (
        <ul>
          {questions.map((q) => (
            <li key={q._id}>
              <b>{q.question}</b>
              <br />
              Options: {q.options.join(", ")}
              <br />
              Correct Answer: {q.correctAnswer}
              <br />
              <button onClick={() => handleEdit(q)}>Edit</button>
              <button onClick={() => handleDelete(q._id)}>Delete</button>
            </li>
          ))}
        </ul>
      )}

      <h3>User Marks</h3>
      {loadingUsers ? (
        <p>Loading users...</p>
      ) : userFetchError ? (
        <p style={{ color: "red" }}>Error loading users: {userFetchError}</p>
      ) : users.length === 0 ? (
        <p>No users found</p>
      ) : (
        <ul>
          {users.map((u) => (
            <li key={u._id}>
              {u.username} - {u.marks} marks
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
