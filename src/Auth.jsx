
import { useState } from "react";
import { supabase } from "./supabaseClient";

export default function Auth() {
  const [isSignUp, setIsSignUp] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        setMessage(
          data.session
            ? "Account created! You are signed in."
            : "Account created. Check your email to confirm it, then sign in."
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        setMessage("Signed in successfully!");
      }
    } catch (error) {
      setMessage(error.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-panel">
      <h2>{isSignUp ? "Join TripMate" : "Welcome back"}</h2>
      <p>
        {isSignUp
          ? "Create an account to start your travel journey."
          : "Sign in to access your account."}
      </p>

      <form onSubmit={handleSubmit} className="auth-form">
        <label>
          Email address
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            minLength={6}
            required
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading
            ? "Please wait..."
            : isSignUp
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      <p role="status">{message}</p>

      <button
        type="button"
        className="auth-switch"
        onClick={() => {
          setIsSignUp(!isSignUp);
          setMessage("");
        }}
      >
        {isSignUp
          ? "Already have an account? Sign in"
          : "New to TripMate? Create an account"}
      </button>
    </section>
  );
}
