"use client";

import { useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Simulation de connexion : stocke un cookie de session
    const sessionCookie = btoa(`${email}:MELHOR:${Date.now()}`);
    const minutes = 8 * 60;
    const expires = new Date(Date.now() + minutes * 60 * 1000).toUTCString();
    document.cookie = `neon_auth_session=${sessionCookie}; expires=${expires}; path=/; HttpOnly; SameSite=lax`;
    window.location.href = "/admin";
  };

  return (
    <div className="max-w-md mx-auto min-h-screen flex items-center justify-center p-4 bg-[#1E2226]">
      <div className="bg-[#272C31] p-8 rounded-3xl border border-white/10 w-full max-w-md">
        <h2 className="text-2xl font-black text-center text-[#19B5D8] mb-6">
          Connexion Admin
        </h2>
        
        {error && (
          <div className="bg-[#F44336] text-white p-3 rounded mb-4 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Adresse e-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-[#1E2226] border border-white/15 text-sm focus:outline-none focus:border-[#19B5D8]"
              placeholder="admin@nouvelle-com.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Mot de passe
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-[#1E2226] border border-white/15 text-sm focus:outline-none focus:border-[#19B5D8]"
              placeholder="••••••••••••••••"
            />
          </div>

          <button
            type="submit"
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#19B5D8] to-[#F59E0B] text-[#1E2226] font-black text-base"
          >
            Se connecter
          </button>
        </form>
      </div>
    </div>
  );
}