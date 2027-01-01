import React, { useState } from 'react';
import { api } from '../api';

const Login = ({ notice, onLogin }) => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleInput = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const { data } = await api('/api/auth/login', { method: 'POST', body: form });
      if (data.user.isAdmin) {
        onLogin(data.user);
        return;
      }
      // A customer account: do not leave its session open here.
      await api('/api/auth/logout', { method: 'POST' });
      setError('This account does not have admin access.');
    } catch (err) {
      setError(err.message);
    }
    setIsLoading(false);
  };

  const message = error || notice;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 bg-white p-6 rounded-lg shadow-md">
        <h1 className="text-2xl font-bold text-center text-blue-700">YataYat Admin</h1>
        {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
        <div>
          <label htmlFor="email" className="block mb-1 text-gray-700">Email:</label>
          <input
            id="email"
            type="email"
            name="email"
            value={form.email}
            onChange={handleInput}
            autoComplete="username"
            required
            className="w-full p-2 border rounded"
          />
        </div>
        <div>
          <label htmlFor="password" className="block mb-1 text-gray-700">Password:</label>
          <input
            id="password"
            type="password"
            name="password"
            value={form.password}
            onChange={handleInput}
            autoComplete="current-password"
            required
            className="w-full p-2 border rounded"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-2 rounded bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
        >
          {isLoading ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  );
};

export default Login;
