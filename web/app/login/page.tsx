"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useSettings } from "@/context/SettingsContext";

/** Internal paths only: no absolute/protocol-relative/backslash URLs. */
function safeInternalRedirect(raw: string | null): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (
    value !== "/" &&
    !/^\/[a-zA-Z0-9]/.test(value)
  ) {
    return null;
  }
  if (/[\\\s\u0000-\u001f]/.test(value) || value.includes("://")) {
    return null;
  }
  try {
    const parsed = new URL(value, "https://internal.invalid");
    if (parsed.origin !== "https://internal.invalid") return null;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const explicitRedirect = safeInternalRedirect(searchParams.get("redirect"));

  const { login } = useAuth();
  const { getSettingValue } = useSettings();
  const rawLogo = getSettingValue("site_logo", "");
  const headerLogoUrl =
    rawLogo && !/lirisha|camera-logo|SPE-logo/i.test(rawLogo)
      ? rawLogo
      : "/images/onenine-logo-dark.png";

  // Sign In Fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      setError("Please enter both email and password.");
      setIsLoading(false);
      return;
    }

    try {
      const loggedInUser = await login({
        email: cleanEmail,
        password: cleanPassword,
      });

      // Intelligent auto-routing:
      // If explicit redirect was requested, route there.
      // Otherwise, route admins to /admin and clients to /portal automatically.
      if (explicitRedirect) {
        router.push(explicitRedirect);
      } else if (loggedInUser?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/portal");
      }
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : "Invalid email or password. Please verify your credentials.";
      setError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white p-5 sm:p-10 border border-slate-200 rounded-2xl sm:rounded-3xl shadow-2xl space-y-5 sm:space-y-6">
      {/* Brand Header */}
      <div className="text-center space-y-3">
        <Link href="/" className="inline-flex items-center justify-center group">
          <img
            src={headerLogoUrl}
            alt="One Nine"
            className="h-14 sm:h-16 w-auto max-w-[220px] object-contain mx-auto transition-transform group-hover:scale-[1.03]"
            onError={(e) => {
              const target = e.currentTarget;
              if (target.src !== "/images/onenine-logo-dark.png" && !target.src.endsWith("/images/onenine-logo-dark.png")) {
                target.src = "/images/onenine-logo-dark.png";
              }
            }}
          />
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 font-heading">
            Sign In
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Sign in to access your account, client deliverables, or dashboard.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 text-xs bg-red-50 border border-red-200 text-red-700 rounded-2xl flex items-start gap-2.5">
          <i className="fa-solid fa-circle-exclamation mt-0.5 text-red-500 shrink-0"></i>
          <div>
            <span className="font-bold block">Sign In Failed</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
            Email Address
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <i className="fa-solid fa-envelope text-xs"></i>
            </span>
            <input
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full pl-10 pr-3.5 py-3 text-sm bg-slate-50 border border-[#E5DCE8] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#331638]/20 focus:border-[#331638] transition-all text-[#1B0B1E]"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Password
            </label>
          </div>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <i className="fa-solid fa-lock text-xs"></i>
            </span>
            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full pl-10 pr-10 py-3 text-sm bg-slate-50 border border-[#E5DCE8] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#331638]/20 focus:border-[#331638] transition-all text-[#1B0B1E] font-mono"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
              title={showPassword ? "Hide password" : "Show password"}
            >
              <i className={`fa-solid ${showPassword ? "fa-eye-slash" : "fa-eye"} text-xs`}></i>
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white shadow-md bg-[#331638] hover:bg-[#4A2052] transition-all flex items-center justify-center gap-2 disabled:opacity-75"
        >
          {isLoading ? (
            <>
              <i className="fa-solid fa-circle-notch fa-spin"></i>
              <span>Signing In...</span>
            </>
          ) : (
            <>
              <span>Sign In</span>
              <i className="fa-solid fa-arrow-right text-xs"></i>
            </>
          )}
        </button>
      </form>

      {/* Secure Access Notice */}
      <div className="p-3 text-xs bg-slate-50 border border-slate-100 rounded-xl text-slate-500 text-center flex items-center justify-center gap-2">
        <i className="fa-solid fa-shield-halved text-slate-400"></i>
        <span>Secure sign-in for clients and administrators.</span>
      </div>

      {/* Footer Navigation */}
      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <Link
          href="/"
          className="hover:text-[#331638] transition-colors inline-flex items-center gap-1.5"
        >
          <i className="fa-solid fa-arrow-left text-[10px]"></i>
          <span>Back to Homepage</span>
        </Link>
        <Link
          href="/sample-images"
          className="hover:text-[#331638] transition-colors inline-flex items-center gap-1.5"
        >
          <span>Sample Gallery</span>
          <i className="fa-solid fa-arrow-right text-[10px]"></i>
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen min-h-[100dvh] w-full flex items-center justify-center px-4 py-8 sm:py-12 bg-slate-50 text-slate-900">
      <Suspense
        fallback={
          <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#331638] flex items-center justify-center mx-auto text-white">
              <i className="fa-solid fa-circle-notch fa-spin"></i>
            </div>
            <p className="text-sm font-semibold text-slate-600">Loading sign-in...</p>
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
