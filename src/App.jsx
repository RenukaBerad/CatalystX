import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css'; // Make sure App.css is imported!

// --- CONFIGURATION ---
const API_KEY = import.meta.env.VITE_GEMINI_KEY;
const AI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`;

const QUESTION = {
  text: "Which data structure follows the Last-In-First-Out (LIFO) principle?",
  options: ["Queue", "Linked List", "Stack", "Array"],
  correct: "Stack"
};

export default function App() {
  const [selected, setSelected] = useState('');
  const [status, setStatus] = useState('idle'); // idle, loading, correct, wrong
  const [explanation, setExplanation] = useState('');
  const [highData, setHighData] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('abhyas_scores') || '[]');
    setLeaderboard(saved);
  }, []);

  const handleSubmit = async () => {
    if (selected === QUESTION.correct) {
      setStatus('correct');
      setExplanation('');
      updateLeaderboard();
    } else {
      fetchAIExplanation();
    }
  };

  const fetchAIExplanation = async () => {
    setStatus('loading');
    try {
      const prompt = `Explain briefly why "${selected}" is wrong and why "${QUESTION.correct}" is the correct answer for the question: "${QUESTION.text}". Keep it vividly simple and under 30 words.`;

      const response = await axios.post(AI_URL, {
        contents: [{ parts: [{ text: prompt }] }]
      }, {
        headers: { 'Content-Type': 'application/json' }
      });

      const aiText = response.data.candidates[0].content.parts[0].text;
      setExplanation(aiText);
      setStatus('wrong');
    } catch (error) {
      console.error("API Error:", error);
      // FALLBACK: Keep the demo moving even if the API fails
      setExplanation(`Actually, ${selected} follows a different logic. A Stack is correct because it uses LIFO (Last-In-First-Out), just like a real stack of plates.`);
      setStatus('wrong');
    }
  };

  const updateLeaderboard = () => {
    const newEntry = { name: "Player_" + Math.floor(Math.random() * 900 + 100), score: 10 };
    const updated = [newEntry, ...leaderboard].slice(0, 5);
    setLeaderboard(updated);
    localStorage.setItem('abhyas_scores', JSON.stringify(updated));
  };

  return (
    <div className={`app-wrapper ${highData ? 'light-theme' : ''}`}>
      <div className="app-container">
        
        <header className="header">
          <h1 className="logo-text">Abhyas AI</h1>
          <button
            onClick={() => setHighData(!highData)}
            className="theme-toggle"
          >
            {highData ? (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
                Dark Mode
              </>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
                Light Mode
              </>
            )}
          </button>
        </header>

        {/* Question Card */}
        <div className="glass-card">
          <h3 className="question-text">{QUESTION.text}</h3>

          <div className="options-container">
            {QUESTION.options.map((opt, i) => (
              <label 
                key={opt} 
                className={`option-label ${selected === opt ? 'selected' : ''}`}
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <input
                  type="radio"
                  name="quiz"
                  value={opt}
                  checked={selected === opt}
                  onChange={(e) => setSelected(e.target.value)}
                  className="option-input"
                />
                {opt}
              </label>
            ))}
          </div>

          <button
            onClick={handleSubmit}
            disabled={!selected || status === 'loading'}
            className="submit-btn"
          >
            {status === 'loading' ? (
              <><span className="loading-spinner"></span> AI IS ANALYZING</>
            ) : 'SUBMIT ANSWER'}
          </button>
        </div>

        {/* Feedback Area */}
        {status === 'correct' && (
          <div className="feedback-area feedback-correct">
            <div className="feedback-correct-icon">✓</div>
            <div>
              <strong style={{ display: 'block', fontSize: '1.1rem', marginBottom: '4px' }}>Brilliant!</strong>
              <span style={{ opacity: 0.9 }}>That's the correct answer. You've earned a spot on the leaderboard.</span>
            </div>
          </div>
        )}

        {status === 'wrong' && explanation && (
          <div className="feedback-area feedback-wrong">
            <div className="ai-tutor-badge">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
              AI Tutor
            </div>
            <p className="explanation-text">{explanation}</p>
          </div>
        )}

        {/* Leaderboard */}
        <div className="leaderboard-container">
          <h4 className="leaderboard-title">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline></svg>
            Top Performers
          </h4>
          
          {leaderboard.length === 0 ? (
            <div className="empty-leaderboard">
              Be the first to score points and join the leaderboard!
            </div>
          ) : (
            <ul className="leaderboard-list">
              {leaderboard.map((entry, i) => (
                <li key={i} className="leaderboard-item">
                  <div className="player-info">
                    <span className={`player-rank ${i < 3 ? 'rank-' + (i + 1) : ''}`}>
                      {i + 1}
                    </span>
                    <span className="player-name">{entry.name}</span>
                  </div>
                  <strong className="player-score">{entry.score} pts</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
        
      </div>
    </div>
  );
}