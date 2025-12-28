import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { ErrorBox, Page } from "../components/Layout.jsx";

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  return (
    <Page title="Register">
      <div className="card" style={{ padding: 16, maxWidth: 520 }}>
        {err ? <ErrorBox>{err}</ErrorBox> : null}

        <div className="row">
          <input className="input" placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <input className="input" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <input className="input" placeholder="Password (min 6)" type="password" value={password} onChange={e => setPassword(e.target.value)} />
        </div>

        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn primary" disabled={loading} onClick={async () => {
            setLoading(true); setErr(null);
            try {
              await register(name, email, password);
              nav("/");
            } catch (e) {
              setErr(e.data?.error || e.message);
            } finally {
              setLoading(false);
            }
          }}>Create</button>
          <Link className="btn" to="/login">I already have an account</Link>
        </div>
      </div>
    </Page>
  );
}
