import { useState, useCallback, useEffect } from "react";
import { getQuizQuestions } from "./constants.js";
import GlobeQuiz from "./GlobeQuiz.jsx";
import AuthScreen from "./screens/AuthScreen.jsx";
import LandingScreen from "./screens/LandingScreen.jsx";
import QuizScreen from "./screens/QuizScreen.jsx";
import ResultScreen from "./screens/ResultScreen.jsx";
import PixelProgressBar from "./components/PixelProgressBar.jsx";
import { getCurrentUser, signOut } from "./lib/api.js";

function pickQuestions(subjectId) {
  return getQuizQuestions(subjectId);
}

export default function LearnifyApp() {
  const [screen,       setScreen]       = useState("landing");
  const [subject,      setSubject]      = useState(null);
  const [qIndex,       setQIndex]       = useState(0);
  const [selected,     setSelected]     = useState(null);
  const [score,        setScore]        = useState(0);
  const [visible,      setVisible]      = useState(true);
  const [quizQuestions,setQuizQuestions]= useState([]);
  const [user,         setUser]         = useState(null);
  const [authMode,     setAuthMode]     = useState("login");

  const [completed, setCompleted] = useState(() => {
    try { return JSON.parse(localStorage.getItem("learnify_completed") || "[]"); }
    catch { return []; }
  });

  const markCompleted = useCallback((id) => {
    setCompleted(prev => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try { localStorage.setItem("learnify_completed", JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    getCurrentUser().then(setUser).catch(() => setUser(null));
  }, []);

  const go = useCallback((nextScreen, setup) => {
    setVisible(false);
    setTimeout(() => { setup?.(); setScreen(nextScreen); setVisible(true); }, 300);
  }, []);

  // Go back to landing and scroll to the quiz menu section
  const goMenu = useCallback(() => {
    if (screen === "landing") {
      document.getElementById("quiz-menu")?.scrollIntoView({ behavior: "smooth" });
    } else {
      go("landing", () => {
        setTimeout(() => {
          document.getElementById("quiz-menu")?.scrollIntoView({ behavior: "smooth" });
        }, 50);
      });
    }
  }, [go, screen]);

  const goLanding = useCallback(() => go("landing"), [go]);

  const openAuth = useCallback((mode = "login") => {
    setAuthMode(mode);
    go("auth");
  }, [go]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut();
    } finally {
      setUser(null);
    }
  }, []);

  const startQuiz = useCallback((subj) => {
    if (subj.id === "geography") {
      setVisible(false);
      setTimeout(() => { setScreen("globequiz"); setVisible(true); }, 300);
      return;
    }
    const questions = pickQuestions(subj.id);
    go("quiz", () => { setSubject(subj); setQIndex(0); setSelected(null); setScore(0); setQuizQuestions(questions); });
  }, [go]);

  const handleAnswer = useCallback((idx) => {
    if (selected !== null) return;
    setSelected(idx);
    const newScore = quizQuestions[qIndex].ans === idx ? score + 1 : score;
    setTimeout(() => {
      if (qIndex + 1 < quizQuestions.length) {
        setQIndex(q => q + 1); setSelected(null); setScore(newScore);
      } else {
        if (newScore === quizQuestions.length) markCompleted(subject.id);
        go("result", () => setScore(newScore));
      }
    }, 900);
  }, [selected, quizQuestions, qIndex, score, go, markCompleted, subject]);

  return (
    <>
      {screen === "globequiz" && (
        <GlobeQuiz
          onExit={goMenu}
          onComplete={(finalScore) => { if (finalScore === 10) markCompleted("geography"); }}
        />
      )}
      {screen === "landing" && (
        <LandingScreen
          visible={visible}
          goMenu={goMenu}
          startQuiz={startQuiz}
          completed={completed}
          user={user}
          openAuth={openAuth}
          onSignOut={handleSignOut}
        />
      )}
      {screen === "auth" && (
        <AuthScreen
          initialMode={authMode}
          onBack={goLanding}
          onAuthenticated={(authenticatedUser) => {
            setUser(authenticatedUser);
            goLanding();
          }}
        />
      )}
      {screen === "quiz" && (
        <QuizScreen
          visible={visible}
          subject={subject}
          qIndex={qIndex}
          selected={selected}
          score={score}
          questions={quizQuestions}
          handleAnswer={handleAnswer}
          goMenu={goMenu}
        />
      )}
      {screen === "result" && (
        <ResultScreen
          visible={visible}
          subject={subject}
          score={score}
          total={quizQuestions.length}
          onPlayAgain={() => {
            const questions = pickQuestions(subject.id);
            go("quiz", () => { setSubject(subject); setQIndex(0); setSelected(null); setScore(0); setQuizQuestions(questions); });
          }}
          onBackToMenu={goMenu}
        />
      )}
      {screen === "landing" && <PixelProgressBar completed={completed} />}
    </>
  );
}
