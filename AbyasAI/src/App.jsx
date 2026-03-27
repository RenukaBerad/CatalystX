import React, { useState, useEffect, useMemo } from 'react';
import './App.css';

// --- DATA STRUCTURES ---
const EXAMS = {
  JEE: {
    subjects: {
      Physics: ["Mechanics", "Electrodynamics", "Modern Physics", "Optics"],
      Chemistry: ["Organic", "Inorganic", "Physical"],
      Maths: ["Calculus", "Algebra", "Coordinate Geometry", "Vectors/3D"]
    }
  },
  NEET: {
    subjects: {
      Biology: ["Genetics", "Human Physiology", "Plant Physiology", "Ecology"],
      Physics: ["Mechanics", "Optics", "Modern Physics"],
      Chemistry: ["Organic", "Physical", "Inorganic"]
    }
  }
};

const MOCK_QUESTIONS = [
  { id: 1, text: "What is the work done in an isochoric process?", options: ["PΔV", "0", "W = -Q", "VΔP"], answer: 1, idealTime: 45, topic: "Thermodynamics", weight: 4 },
  { id: 2, text: "Which of the following has the highest electronegativity?", options: ["Oxygen", "Chlorine", "Fluorine", "Nitrogen"], answer: 2, idealTime: 30, topic: "Atomic Structure", weight: 3 },
  { id: 3, text: "The derivative of sin(x^2) is:", options: ["2x cos(x^2)", "cos(x^2)", "2 sin(x)", "x^2 cos(x)"], answer: 0, idealTime: 60, topic: "Calculus", weight: 5 }
];

const App = () => {
  const [user, setUser] = useState(null); 
  const [view, setView] = useState('login'); 
  const [logs, setLogs] = useState([]); 
  const [exam, setExam] = useState('JEE');
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [isPressureMode, setIsPressureMode] = useState(false);
  const [mastery, setMastery] = useState({}); // {topic: confidence_score}
  const [recommendation, setRecommendation] = useState(null);

  // --- API INTEGRATION ---
  const syncTelemetry = async (log) => {
    try {
      const response = await fetch('http://localhost:8000/v2/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(log)
      });
      const data = await response.json();
      setMastery(prev => ({ ...prev, [log.topic]: data.new_confidence }));
      return data;
    } catch (e) { console.error("Sync Failed", e); return null; }
  };

  const getRecommendation = async (topic) => {
    if (!user) return;
    try {
      const response = await fetch(`http://localhost:8000/v2/recommendation/${user.name}/${topic}`);
      const data = await response.json();
      setRecommendation(data);
    } catch (e) { console.error("Recommendation Failed", e); }
  };

  const Login = () => {
    const [role, setRole] = useState('student');
    const [name, setName] = useState('');
    return (
      <div className="login-page">
        <div className="login-card">
          <h1 className="logo-ai">ABHYAS AI</h1>
          <p style={{ color: 'var(--text-sub)', marginBottom: '2rem' }}>Senior Architect Portal</p>
          <div className="role-selector">
            <button className={role === 'student' ? 'active' : ''} onClick={() => setRole('student')}>Student</button>
            <button className={role === 'instructor' ? 'active' : ''} onClick={() => setRole('instructor')}>Instructor</button>
          </div>
          <input 
            type="text" placeholder="Enter Name" className="opt-btn" style={{ width: '100%', marginBottom: '1rem' }}
            value={name} onChange={(e) => setName(e.target.value)}
          />
          <button className="finish-btn" style={{ width: '100%' }} onClick={() => { if(name) { setUser({ role, name }); setView(role === 'student' ? 'dashboard' : 'ins-dashboard'); } }}>
            Initialize System
          </button>
        </div>
      </div>
    );
  };

  const TestPortal = ({ onFinish, pressure }) => {
    const [curr, setCurr] = useState(0);
    const [selected, setSelected] = useState({});
    const [startTime, setStartTime] = useState(Date.now());
    const [telemetry, setTelemetry] = useState({}); 
    const [timeLeft, setTimeLeft] = useState(180); 

    useEffect(() => {
      const timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) { clearInterval(timer); finish(); return 0; }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }, []);

    const handleSelect = (idx) => {
      const qId = MOCK_QUESTIONS[curr].id;
      const changes = (telemetry[qId]?.changes || 0) + 1;
      setSelected({ ...selected, [curr]: idx });
      setTelemetry({ ...telemetry, [qId]: { ...telemetry[qId], changes } });
    };

    const nextQ = async () => {
      const q = MOCK_QUESTIONS[curr];
      const timeSpent = Math.floor((Date.now() - startTime) / 1000);
      
      const log = {
        user_id: user.name,
        topic: q.topic,
        q_id: q.id,
        dwell_time: (telemetry[q.id]?.dwell || 0) + timeSpent,
        changes: telemetry[q.id]?.changes || 0,
        is_correct: selected[curr] === q.answer,
        ideal_time: q.idealTime
      };

      // REAL-TIME SYNC
      await syncTelemetry(log);

      setTelemetry({ ...telemetry, [q.id]: { ...telemetry[q.id], dwell: log.dwell_time } });
      setStartTime(Date.now());
      if (curr < MOCK_QUESTIONS.length - 1) setCurr(curr + 1);
    };

    const finish = () => {
      const sessionLogs = MOCK_QUESTIONS.map(q => ({
        qId: q.id,
        dwell: telemetry[q.id]?.dwell || 0,
        changes: telemetry[q.id]?.changes || 0,
        correct: selected[MOCK_QUESTIONS.indexOf(q)] === q.answer
      }));
      onFinish(sessionLogs);
    };

    const q = MOCK_QUESTIONS[curr];
    const isPanic = pressure && timeLeft < 30;

    return (
      <div className={`test-full-screen ${isPanic ? 'panic-bg' : ''}`}>
        <header className="test-header">
          <span>{exam} - {pressure ? 'PRESSURE MODE' : 'MOCK #1'}</span>
          <div style={{ color: isPanic ? 'red' : 'inherit' }}>Time: {Math.floor(timeLeft/60)}:{String(timeLeft%60).padStart(2,'0')}</div>
          <button className="finish-btn" onClick={finish}>Submit System</button>
        </header>
        <div className="test-grid">
          <div className="q-side">
            <div className="q-box">
              <span className="q-num">ID: {q.id} | Topic: {q.topic}</span>
              <p>{q.text}</p>
              <div className="opts">
                {q.options.map((opt, i) => (
                  <button key={i} className={`opt-btn ${selected[curr] === i ? 'selected' : ''}`} onClick={() => handleSelect(i)}>{opt}</button>
                ))}
              </div>
              <div className="nav-btns">
                <button onClick={() => setCurr(Math.max(0, curr - 1))}>Back</button>
                <button style={{ background: 'var(--primary)', color: 'white' }} onClick={nextQ}>Commit & Next</button>
              </div>
            </div>
          </div>
          <div className="nav-side">
            <h3>Matrix Status</h3>
            <div className="nav-grid">
              {MOCK_QUESTIONS.map((_, i) => (
                <div key={i} className={`nav-i ${curr === i ? 'current' : ''} ${selected[i] !== undefined ? 'answered' : ''}`}>{i + 1}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const StudentDashboard = () => {
    return (
      <div style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto' }}>
        <div className="navbar" style={{ marginBottom: '2rem', borderRadius: '1rem' }}>
          <h2 className="logo-ai">Architect Console: {user.name}</h2>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button onClick={() => { setIsPressureMode(true); setView('test'); }} className="finish-btn" style={{ background: 'var(--danger)' }}>Pressure Mode</button>
            <button onClick={() => { setIsPressureMode(false); setView('test'); }} className="finish-btn">Standard Test</button>
          </div>
        </div>

        <div className="intelligence-grid" style={{ gridTemplateColumns: '2fr 1fr' }}>
          <div className="intel-card">
            <h3>Deterministic Confidence Matrix</h3>
            <div style={{ display: 'flex', gap: '5px', marginTop: '1rem' }}>
              {Object.keys(EXAMS[exam].subjects).map(sub => (
                <button key={sub} className={`tab ${selectedSubject === sub ? 'active' : ''}`} onClick={() => setSelectedSubject(sub)}>{sub}</button>
              ))}
            </div>
            {selectedSubject && (
              <div style={{ marginTop: '1.5rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                {EXAMS[exam].subjects[selectedSubject].map(topic => (
                  <div key={topic} className="beh-tag" onClick={() => getRecommendation(topic)}>
                    <span>{topic}</span>
                    <span style={{ color: 'var(--secondary)' }}>CI: {mastery[topic] || '--'}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="intel-card predictive">
            <p className="beh-type">AI Recommendation Engine</p>
            {recommendation ? (
              <div style={{ marginTop: '1rem' }}>
                <h3 style={{ color: 'var(--primary)' }}>{recommendation.action}</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-sub)' }}>{recommendation.reason}</p>
                <div style={{ marginTop: '1rem', background: 'var(--bg-main)', padding: '1rem', borderRadius: '0.5rem' }}>
                  Target Difficulty: {recommendation.difficulty_target}
                </div>
              </div>
            ) : (
              <p>Select a topic to generate action path.</p>
            )}
          </div>
        </div>
      </div>
    );
  };

  const InstructorDashboard = () => (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div className="navbar" style={{ marginBottom: '2rem' }}>
        <h1 className="logo-ai">Instructor Intervention System</h1>
        <button className="finish-btn" onClick={() => setView('login')}>Logout</button>
      </div>
      <div className="intelligence-grid">
        <div className="intel-card" style={{ borderLeft: '8px solid var(--danger)' }}>
          <p className="beh-type">At-Risk Students (Overthinkers)</p>
          <div className="behavior-tags">
            <div className="beh-tag"><span>Rahul Sharma</span><button className="tab" style={{ padding: '2px 8px' }}>Assign Drill</button></div>
          </div>
        </div>
      </div>
    </div>
  );

  return view === 'login' ? <Login /> : (
    view === 'dashboard' ? <StudentDashboard /> : (
      view === 'test' ? <TestPortal pressure={isPressureMode} onFinish={(l) => { setLogs(l); setView('dashboard'); }} /> : <InstructorDashboard />
    )
  );
};

export default App;
