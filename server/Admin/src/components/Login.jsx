import React, { useState } from 'react';

// Adding a bus needs an admin token, so the panel asks for a login first.
const Login = ({ onLogin }) => {
  const [user, setUser] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const handleInput = (e) => {
    setUser({ ...user, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user),
      });
      if (!response.ok) {
        setError('Invalid credentials');
        return;
      }
      const data = await response.json();
      if (!data.isAdmin) {
        setError('This account is not an admin');
        return;
      }
      onLogin(data.token);
    } catch (err) {
      console.error('login error', err);
      setError('Could not reach the server');
    }
  };

  return (
    <div className="flex h-screen items-center justify-center bg-gray-100">
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded shadow-md w-80">
        <h1 className="text-xl font-semibold text-purple-700 text-center">Admin Login</h1>
        <input
          type="email"
          name="email"
          placeholder="Email"
          value={user.email}
          onChange={handleInput}
          required
          className="w-full p-2 border rounded text-purple-700"
        />
        <input
          type="password"
          name="password"
          placeholder="Password"
          value={user.password}
          onChange={handleInput}
          required
          className="w-full p-2 border rounded text-purple-700"
        />
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <button type="submit" className="w-full bg-purple-600 text-white py-2 px-4 rounded hover:bg-purple-700">
          Login
        </button>
      </form>
    </div>
  );
};

export default Login;
