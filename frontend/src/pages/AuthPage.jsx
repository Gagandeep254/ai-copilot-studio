import { useState } from "react";
import { Link } from "react-router-dom";
import { Bot, Code2, Mail, GraduationCap } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../api/client";
import { Button, ErrorBox, Field, Input, Select } from "../components/ui";

export default function AuthPage({ mode }) {
  const { login, signup } = useAuth();
  const isSignup = mode === "signup";
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "Developer" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      if (isSignup) await signup(form); else await login(form.email, form.password);
    } catch (err) { setError(errorMessage(err)); } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-center gap-8 bg-gradient-to-br from-indigo-700 to-slate-900 text-white p-16">
        <div className="flex items-center gap-3 text-3xl font-bold"><Bot size={40} /> AI Copilot Studio</div>
        <p className="text-indigo-100 text-lg">All-in-one AI assistant for developers & professionals. Runs on free, local AI models.</p>
        <ul className="space-y-4 text-indigo-100">
          <li className="flex gap-3"><Code2 /> Find bugs, fix code & generate tests</li>
          <li className="flex gap-3"><GraduationCap /> Learn step by step with an AI mentor</li>
          <li className="flex gap-3"><Mail /> Write cold emails and simulate replies</li>
        </ul>
      </div>
      <div className="flex items-center justify-center p-8">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <h1 className="text-2xl font-semibold">{isSignup ? "Create your account" : "Welcome back"}</h1>
          <p className="text-sm text-slate-500">{isSignup ? "Start using your AI copilot for free." : "Log in to continue."}</p>
          {isSignup && <Field label="Name"><Input required minLength={2} value={form.name} onChange={set("name")} /></Field>}
          <Field label="Email"><Input type="email" required value={form.email} onChange={set("email")} /></Field>
          <Field label="Password"><Input type="password" required minLength={6} value={form.password} onChange={set("password")} /></Field>
          {isSignup && (
            <Field label="I am a"><Select value={form.role} onChange={set("role")} options={["Developer", "Student", "Job Seeker", "Professional"]} /></Field>
          )}
          <ErrorBox message={error} />
          <Button type="submit" loading={loading} className="w-full">{isSignup ? "Sign up" : "Log in"}</Button>
          <p className="text-sm text-center text-slate-500">
            {isSignup ? "Already have an account? " : "New here? "}
            <Link to={isSignup ? "/login" : "/signup"} className="text-indigo-600 font-medium">{isSignup ? "Log in" : "Create an account"}</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
