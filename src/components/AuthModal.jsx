import { useState } from "react";

const AuthModal = ({
  isOpen,
  onClose,
  onGoogleSignIn,
  onAdminSignIn,
  isSubmitting,
  errorMessage,
}) => {
  const [mode, setMode] = useState("user");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (!isOpen) {
    return null;
  }

  const handleAdminSubmit = (event) => {
    event.preventDefault();
    onAdminSignIn(email, password);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-white/85 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-2xl text-gray-900 transition-opacity hover:opacity-70"
        >
          x
        </button>

        <h2 className="mb-6 text-2xl font-semibold text-gray-900">Sign In</h2>

        <div className="mb-6 flex rounded-full bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => setMode("user")}
            className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
              mode === "user" ? "bg-blue-600 text-white" : "text-gray-600"
            }`}
          >
            User
          </button>
          <button
            type="button"
            onClick={() => setMode("admin")}
            className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
              mode === "admin" ? "bg-blue-600 text-white" : "text-gray-600"
            }`}
          >
            Admin
          </button>
        </div>

        {mode === "user" ? (
          <button
            type="button"
            onClick={onGoogleSignIn}
            disabled={isSubmitting}
            className="w-full rounded-full bg-blue-600 py-3 text-base font-semibold text-white transition hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:bg-blue-900/70 disabled:text-gray-700"
          >
            {isSubmitting ? "Signing in..." : "Continue with Google"}
          </button>
        ) : (
          <form onSubmit={handleAdminSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm text-gray-600">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl bg-gray-100 px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm text-gray-600">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl bg-gray-100 px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full bg-blue-600 py-3 text-base font-semibold text-white transition hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:bg-blue-900/70 disabled:text-gray-700"
            >
              {isSubmitting ? "Signing in..." : "Sign in as Admin"}
            </button>
          </form>
        )}

        {errorMessage && (
          <p className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-700">
            {errorMessage}
          </p>
        )}
      </div>
    </div>
  );
};

export default AuthModal;


