import { useState } from "react";
import { P } from "../constants";
import { signIn, signUp } from "../lib/api";

const inputStyle = {
  width: "100%",
  border: "1px solid rgba(255,255,255,0.22)",
  borderRadius: 12,
  background: "rgba(255,255,255,0.08)",
  color: "#fff",
  padding: "12px 14px",
  font: "inherit",
  outline: "none",
};

export default function AuthScreen({ initialMode = "login", onBack, onAuthenticated }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isSignUp = mode === "signup";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (isSignUp && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      if (isSignUp) {
        const data = await signUp({ email, password, display_name: name });
        if (data.requires_email_confirmation) {
          setNotice("Check your email to confirm your account, then log in.");
          setMode("login");
          setPassword("");
          setConfirmPassword("");
        } else {
          onAuthenticated(data.user);
        }
      } else {
        const data = await signIn({ email, password });
        onAuthenticated(data.user);
      }
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setNotice("");
    setPassword("");
    setConfirmPassword("");
  }

  return (
    <main style={{ minHeight: "100vh", background: P.salmon, display: "grid", placeItems: "center", padding: 24, fontFamily: "'Poppins', sans-serif" }}>
      <section style={{ width: "min(100%, 430px)", background: P.navyDark, borderRadius: 24, padding: "clamp(28px, 5vw, 42px)", boxShadow: "0 20px 50px rgba(17,29,74,0.32)" }}>
        <button onClick={onBack} type="button" style={{ background: "none", border: 0, color: "rgba(255,255,255,0.7)", padding: 0, cursor: "pointer", font: "inherit", fontWeight: 600 }}>← Back to quizzes</button>
        <p style={{ margin: "32px 0 6px", color: P.salmon, fontSize: 13, fontWeight: 800, letterSpacing: "0.1em" }}>TOOGOOD?</p>
        <h1 style={{ margin: 0, color: "#fff", fontSize: 30, lineHeight: 1.15 }}>{isSignUp ? "Create your account" : "Welcome back"}</h1>
        <p style={{ margin: "10px 0 28px", color: "rgba(255,255,255,0.65)", fontSize: 14, lineHeight: 1.55 }}>{isSignUp ? "Save your quiz progress and pick up where you left off." : "Log in to keep your progress in one place."}</p>
        <form onSubmit={handleSubmit}>
          {isSignUp && <label style={{ display: "block", color: "#fff", fontSize: 13, fontWeight: 700, marginBottom: 16 }}>Display name<input style={{ ...inputStyle, marginTop: 7 }} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required maxLength="50" /></label>}
          <label style={{ display: "block", color: "#fff", fontSize: 13, fontWeight: 700, marginBottom: 16 }}>Email<input style={{ ...inputStyle, marginTop: 7 }} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
          <label style={{ display: "block", color: "#fff", fontSize: 13, fontWeight: 700, marginBottom: 16 }}>Password<input style={{ ...inputStyle, marginTop: 7 }} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isSignUp ? "new-password" : "current-password"} required minLength="8" /></label>
          {isSignUp && <label style={{ display: "block", color: "#fff", fontSize: 13, fontWeight: 700, marginBottom: 16 }}>Confirm password<input style={{ ...inputStyle, marginTop: 7 }} type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" required minLength="8" /></label>}
          {error && <p role="alert" style={{ color: "#fca5a5", fontSize: 13, margin: "0 0 16px" }}>{error}</p>}
          {notice && <p role="status" style={{ color: "#86efac", fontSize: 13, margin: "0 0 16px" }}>{notice}</p>}
          <button disabled={submitting} type="submit" style={{ width: "100%", border: 0, borderRadius: 12, padding: "13px 16px", background: P.salmon, color: P.navyDark, font: "inherit", fontWeight: 800, cursor: submitting ? "wait" : "pointer", opacity: submitting ? 0.7 : 1 }}>{submitting ? "Please wait…" : isSignUp ? "Create account" : "Log in"}</button>
        </form>
        <p style={{ margin: "22px 0 0", color: "rgba(255,255,255,0.7)", fontSize: 13, textAlign: "center" }}>{isSignUp ? "Already have an account?" : "New to TooGood?"}{" "}<button type="button" onClick={() => switchMode(isSignUp ? "login" : "signup")} style={{ color: P.salmon, background: "none", border: 0, padding: 0, cursor: "pointer", font: "inherit", fontWeight: 800 }}>{isSignUp ? "Log in" : "Create one"}</button></p>
      </section>
    </main>
  );
}
