import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { ErrorBox, Page } from "../components/Layout.jsx";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  return (
    <Page title="Login">
      <div className="card" style={{ padding: 16, maxWidth: 520 }}>
        {err ? <ErrorBox>{err}</ErrorBox> : null}
        <div className="row">
          <input className="input" placeholder="Email or nickname" value={identifier} onChange={e => setIdentifier(e.target.value)} />
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <input className="input" placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn primary" disabled={loading} onClick={async () => {
            setLoading(true); setErr(null);
            try {
              await login(identifier, password);
              nav("/");
            } catch (e) {
              setErr(e.data?.error || e.message);
            } finally {
              setLoading(false);
            }
          }}>Login</button>
          <Link className="btn" to="/register">Create account</Link>
        </div>
      </div>
    </Page>
  );
}
