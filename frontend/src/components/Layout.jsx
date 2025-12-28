import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";

export function Topbar() {
  const { user, logout, ready } = useAuth();
  const nav = useNavigate();

  return (
    <div className="topbar">
      <div className="brand">
        <div className="logo" />
        <Link to="/" aria-label="GreenDev home">GreenDev</Link>
        <span className="pill">3D gallery</span>
      </div>

      <div className="nav">
        <Link className="btn primary" to="/upload">Upload</Link>
        <Link className="btn" to="/collections">Collections</Link>
        {ready && user ? (
          <>
            <Link className="btn" to="/me">Profile</Link>
            {user.role === "admin" ? <Link className="btn" to="/admin">Admin</Link> : null}
            <button className="btn" onClick={() => { logout(); nav("/"); }}>
              Logout <span className="muted">({user.name})</span>
            </button>
          </>
        ) : (
          <>
            <Link className="btn" to="/login">Login</Link>
            <Link className="btn primary" to="/register">Register</Link>
          </>
        )}
      </div>
    </div>
  );
}

export function Page({ title, children }) {
  return (
    <div className="container">
      {title ? <h1 className="h1">{title}</h1> : null}
      {children}
    </div>
  );
}

export function InfoBox({ children }) {
  return <div className="notice">{children}</div>;
}

export function ErrorBox({ children }) {
  return <div className="err">{children}</div>;
}
