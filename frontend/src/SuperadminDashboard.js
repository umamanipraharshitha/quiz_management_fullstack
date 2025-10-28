
import React, { useState, useEffect } from "react";

const API_URL = "http://localhost:5000";

export default function SuperadminDashboard() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [admins, setAdmins] = useState([]);
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("token");

  // Fetch all admins on component mount
  useEffect(() => {
    fetch(`${API_URL}/admins`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setAdmins(data);
      })
      .catch((err) => {
        setMessage("Failed to fetch admins");
      });
  }, [token]);

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const res = await fetch(`${API_URL}/add-admin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fullName, email, username, password }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage("Admin added successfully!");

        // Clear inputs
        setFullName("");
        setEmail("");
        setUsername("");
        setPassword("");

        // Refresh admin list
        const adminsRes = await fetch(`${API_URL}/admins`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const adminsData = await adminsRes.json();
        setAdmins(adminsData);
      } else {
        setMessage(data.message || "Failed to add admin");
      }
    } catch (error) {
      setMessage("Error: " + error.message);
    }
  };

  return (
    <div>
      <h2>Superadmin Dashboard - Add Admin</h2>

      {message && <p>{message}</p>}

      <form onSubmit={handleAddAdmin}>
        <input
          type="text"
          placeholder="Full Name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit">Add Admin</button>
      </form>

      <h3>Admin Users List</h3>
      <ul>
        {admins.length > 0 ? (
          admins.map((admin) => (
            <li key={admin._id}>
              {admin.fullName} - {admin.email} - {admin.username}
            </li>
          ))
        ) : (
          <li>No admins found</li>
        )}
      </ul>
    </div>
  );
}
