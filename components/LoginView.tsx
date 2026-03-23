import React, { useState } from 'react';
import { LockClosedIcon } from './icons';

interface LoginViewProps {
  onLoginSuccess: () => void;
  onBackToShop: () => void;
}

const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess, onBackToShop }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (username === 'admin' && password === 'password123') {
      onLoginSuccess();
    } else {
      setError('Invalid username or password. Please try again.');
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10">
      <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg text-center">
        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-primary/10">
            <LockClosedIcon className="h-6 w-6 text-primary" />
        </div>
        <h2 className="text-2xl font-bold mt-4 text-gray-900 dark:text-white">Admin Login</h2>
        <p className="text-gray-600 dark:text-gray-300 mb-6">Please sign in to access the dashboard.</p>
        
        {error && (
            <div className="bg-red-100 border border-danger text-danger px-4 py-3 rounded-lg relative mb-4" role="alert">
                <span className="block sm:inline">{error}</span>
            </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
          <div>
            <label htmlFor="username" className="sr-only">Username</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary bg-transparent"
              required
              autoComplete="username"
            />
          </div>
          <div>
            <label htmlFor="password-login" className="sr-only">Password</label>
            <input
              id="password-login"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary bg-transparent"
              required
              autoComplete="current-password"
            />
          </div>
          <button type="submit" className="w-full bg-primary text-white font-bold py-3 px-4 rounded-lg hover:bg-secondary transition-colors">
            Sign In
          </button>
        </form>
         <button onClick={onBackToShop} className="mt-4 text-sm text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-primary">
            &larr; Back to Shopping
        </button>
      </div>
    </div>
  );
};

export default LoginView;