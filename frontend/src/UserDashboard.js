
// src/UserDashboard.js
import React, { useEffect, useState } from "react";

const API_URL = "http://localhost:5000";

export default function UserDashboard({ auth, logout }) {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [score, setScore] = useState(null);

  useEffect(() => {
    fetch(`${API_URL}/questions`, {
      headers: { Authorization: `Bearer ${auth.token}` }
    })
      .then(res => res.json())
      .then(data => setQuestions(data))
      .catch(console.error);

    // Fetch user marks
    fetch(`${API_URL}/marks/${auth.username}`, {
      headers: { Authorization: `Bearer ${auth.token}` }
    })
      .then(res => res.json())
      .then(data => setScore(data.marks))
      .catch(() => setScore(null));
  }, [auth]);

  const handleAnswer = (questionId, option) => {
    setAnswers(prev => ({ ...prev, [questionId]: option }));
  };

  const handleSubmit = async () => {
    const formattedAnswers = Object.entries(answers).map(([questionId, selectedAnswer]) => ({
      questionId,
      selectedAnswer
    }));

    try {
      const res = await fetch(`${API_URL}/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.token}`
        },
        body: JSON.stringify({ answers: formattedAnswers }),
      });

      const data = await res.json();
      if (res.ok) {
        setScore(data.score);
        alert(`Quiz submitted! Your score: ${data.score}`);
      } else {
        alert(data.message);
      }
    } catch (error) {
      alert("Submit failed: " + error.message);
    }
  };

  return (
    <div className="container">
      <h2>Welcome, {auth.username}!</h2>
      <button onClick={logout}>Logout</button>

      <h3>Your Score: {score !== null ? score : "Not attempted yet"}</h3>

      <h3>Quiz Questions</h3>
      {questions.length === 0 ? (
        <p>Loading questions...</p>
      ) : (
        <form onSubmit={e => { e.preventDefault(); handleSubmit(); }}>
          {questions.map((q, idx) => (
            <div key={q._id} style={{ marginBottom: "20px" }}>
              <p><b>{idx + 1}. {q.question}</b></p>
              {q.options.map((opt) => (
                <label key={opt} style={{ display: "block", cursor: "pointer" }}>
                  <input
                    type="radio"
                    name={q._id}
                    value={opt}
                    checked={answers[q._id] === opt}
                    onChange={() => handleAnswer(q._id, opt)}
                    required
                  /> {opt}
                </label>
              ))}
            </div>
          ))}
          <button type="submit">Submit Quiz</button>
        </form>
      )}
    </div>
  );
}




