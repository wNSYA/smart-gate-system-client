"use client";

import { useState } from "react";
import { Eye, EyeOff, User, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation"; // Added for redirection

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(""); // Added to show login errors

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(""); // Clear previous errors

    try {
      // 1. Call your external backend API
      // Replace with your actual backend URL or use process.env.NEXT_PUBLIC_API_URL
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;

    if (!apiUrl) {
      throw new Error("API URL is not defined");
    }

      const response = await fetch(`${apiUrl}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          username: username, 
          password: password 
        }),
      });

      const data = await response.json();

      // 2. Handle Failed Login (e.g., 401 Unauthorized)
      if (!response.ok) {
        throw new Error(data.message || "Username atau password salah");
      }

      // 3. Extract Token
      // Backend returns { access_token: "..." }
      const token = data.access_token; 

      if (!token) {
        throw new Error("Token tidak ditemukan dalam respon server");
      }
      // 4. Store Token in a Cookie
      // We use a cookie so Next.js Server Components and Middleware can read it.
      // max-age is set to 1 day (86400 seconds). If "Remember Me" is checked, we can extend it.
      const maxAge = rememberMe ? 7 * 24 * 60 * 60 : 86400; // 7 days or 1 day
      document.cookie = `token=${token}; path=/; max-age=${maxAge}; SameSite=Lax; ${
        process.env.NODE_ENV === "production" ? "Secure;" : ""
      }`;

      // 5. Redirect to Dashboard
      router.push("/dashboard");

    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-bg h-screen flex items-center justify-center p-4 overflow-hidden">
      <div className="login-card w-full max-w-sm rounded-2xl px-8 py-6 flex flex-col items-center">
        {/* Logo */}
        <div className="mb-3 flex flex-col items-center">
          <div className="logo-hex mb-3">
            <svg width="44" height="50" viewBox="0 0 56 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M28 0L54 15.5V48.5L28 64L2 48.5V15.5L28 0Z" fill="url(#hexGrad)" />
              <path
                d="M22 20L28 24L34 20M22 44L28 40L34 44M28 24V40M22 20V32L28 36M34 20V32L28 36"
                stroke="white"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <defs>
                <linearGradient id="hexGrad" x1="2" y1="0" x2="54" y2="64" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#3B82F6" />
                  <stop offset="1" stopColor="#1D4ED8" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">Guest Management</h1>
          <p className="text-blue-400 font-semibold text-sm mt-0.5 tracking-wide">BGC</p>
        </div>

        {/* Divider */}
        <div className="w-full border-t border-white/10 mb-4" />

        <p className="text-slate-400 text-xs mb-5">Silakan masuk untuk melanjutkan</p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
          {/* Username */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-300">Username</label>
            <div className="input-wrapper flex items-center gap-3 rounded-xl px-4 py-3">
              <User size={16} className="text-slate-500 shrink-0" />
              <input
                type="text"
                placeholder="Masukkan username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="bg-transparent flex-1 text-slate-200 placeholder-slate-600 text-sm outline-none"
                autoComplete="username"
                suppressHydrationWarning
                required
              />
            </div>
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-300">Password</label>
            <div className="input-wrapper flex items-center gap-3 rounded-xl px-4 py-3">
              <Lock size={16} className="text-slate-500 shrink-0" />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-transparent flex-1 text-slate-200 placeholder-slate-600 text-sm outline-none"
                autoComplete="current-password"
                suppressHydrationWarning
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-500 hover:text-slate-300 transition-colors"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer group">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="sr-only"
                />
                <div
                  onClick={() => setRememberMe(!rememberMe)}
                  className={`w-4 h-4 rounded border transition-all ${
                    rememberMe ? "bg-blue-500 border-blue-500" : "border-slate-600 bg-transparent"
                  } flex items-center justify-center`}
                >
                  {rememberMe && (
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              </div>
              <span className="text-xs text-slate-400 group-hover:text-slate-300 transition-colors select-none">
                Ingat saya
              </span>
            </label>
            <Link href="/forgot-password" className="text-xs text-blue-400 hover:text-blue-300 transition-colors font-medium">
              Lupa password?
            </Link>
          </div>

          {/* Error Message Display */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 mt-2">
              <p className="text-red-400 text-xs text-center font-medium">{error}</p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            suppressHydrationWarning
            className="login-btn w-full rounded-xl py-3 text-white font-semibold text-sm tracking-wide mt-1 transition-all disabled:opacity-70"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Memproses...
              </span>
            ) : (
              "Masuk"
            )}
          </button>
        </form>

        {/* Footer */}
        <p className="text-slate-600 text-xs mt-5">© 2024 BGC. All rights reserved.</p>
      </div>
    </div>
  );
}