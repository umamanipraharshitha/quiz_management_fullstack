import React, { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import './App.css';

import SuperadminDashboard from "./SuperadminDashboard";
import Signup from "./Signup";
import Login from "./Login";
import UserDashboard from "./UserDashboard";
import AdminDashboard from "./AdminDashboard";

function App() {
  // Auth state: store user info and token
  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem("token");
    const username = localStorage.getItem("username");
    const role = localStorage.getItem("role");
    return token ? { token, username, role } : null;
  });

  // Login function sets auth and localStorage
  const login = ({ token, username, role }) => {
    localStorage.setItem("token", token);
    localStorage.setItem("username", username);
    localStorage.setItem("role", role);
    setAuth({ token, username, role });
  };

  // Logout clears auth and localStorage
  const logout = () => {
    localStorage.clear();
    setAuth(null);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={auth ? (
          auth.role === "superadmin" ? <Navigate to="/superadmin" /> :
          auth.role === "admin" ? <Navigate to="/admin" /> :
          <Navigate to="/dashboard" />
        ) : (
          <Navigate to="/login" />
        )} />
        
        <Route path="/signup" element={<Signup login={login} />} />
        <Route path="/login" element={<Login login={login} />} />

        <Route path="/dashboard" element={
          auth && auth.role === "user" ? (
            <UserDashboard auth={auth} logout={logout} />
          ) : (
            <Navigate to="/login" />
          )
        } />

        <Route path="/admin" element={
          auth && auth.role === "admin" ? (
            <AdminDashboard auth={auth} logout={logout} />
          ) : (
            <Navigate to="/login" />
          )
        } />

        <Route path="/superadmin" element={
          auth && auth.role === "superadmin" ? (
            <SuperadminDashboard auth={auth} logout={logout} />
          ) : (
            <Navigate to="/login" />
          )
        } />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
