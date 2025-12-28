import React from "react";
import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./lib/auth.jsx";
import { Topbar } from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Upload from "./pages/Upload.jsx";
import ModelPage from "./pages/ModelPage.jsx";
import Me from "./pages/Me.jsx";
import Collections from "./pages/Collections.jsx";
import CollectionPage from "./pages/CollectionPage.jsx";
import PublicProfile from "./pages/PublicProfile.jsx";
import Admin from "./pages/Admin.jsx";

export default function App() {
  return (
    <AuthProvider>
      <Topbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/m/:id" element={<ModelPage />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/me" element={<Me />} />
        <Route path="/collections" element={<Collections />} />
        <Route path="/c/:id" element={<CollectionPage />} />
        <Route path="/u/:id" element={<PublicProfile />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Home />} />
      </Routes>
      <div className="footer">GreenDev — учебный проект • no affiliation with Sketchfab</div>
    </AuthProvider>
  );
}
