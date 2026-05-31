import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FiMail, FiLock, FiVideo, FiTwitter } from "react-icons/fi";
import axios from "axios";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import ThemeToggle from "../components/ui/ThemeToggle";
import { loginStart, loginSuccess, loginFailure } from "../store/authSlice";
import { useToast } from "../context/ToastContext";
import logo from "../assets/youtweetlogo.PNG";

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { status, error } = useSelector((state) => state.auth);
  const { addToast } = useToast();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [rememberMe, setRememberMe] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      addToast("Please enter both email and password.", "error");
      return;
    }

    dispatch(loginStart());

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/users/login`,
        {
          email: formData.email,
          password: formData.password,
        },
      );

      const { data } = response;
      if (data.success) {
        // Dispatch success to Redux
        dispatch(
          loginSuccess({ user: data.data.user, token: data.data.accessToken }),
        );

        // Store Token if 'Remember Me' is clicked
        if (rememberMe) {
          localStorage.setItem("youtweetToken", data.data.accessToken);
        }

        addToast("Successfully logged in!", "success");
        navigate("/");
      } else {
        throw new Error(data.message || "Failed to log in.");
      }
    } catch (err) {
      const errorMsg =
        err.response?.data?.message || err.message || "Something went wrong.";
      dispatch(loginFailure(errorMsg));
      addToast(errorMsg, "error");
    }
  };

  return (
    <div className="min-h-screen flex bg-background-light dark:bg-background-dark relative">
      {/* Absolute Header for Theme Toggle */}
      <div className="absolute top-6 right-6 z-50">
        <ThemeToggle />
      </div>

      {/* Left side: Hero/Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-primary dark:bg-primary-dark overflow-hidden flex-col justify-center items-center text-white px-12">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-600/40 mix-blend-overlay"></div>
        {/* Abstract shapes */}
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-300/20 rounded-full blur-3xl"></div>

        <div className="relative z-10 w-full max-w-md animate-fade-in text-center flex flex-col items-center">
          <div className="flex space-x-4 mb-1">
            <img src={logo} alt="logo" />
          </div>
          <h1 className="text-5xl font-bold mb-6 tracking-tight">
            Meet Youtweet
          </h1>
          <p className="text-lg text-white/80 leading-relaxed font-light">
            The ultimate convergence of long-form video content and real-time
            short-form social interactions. Connect, share, and experience
            everything in one place.
          </p>
        </div>
      </div>

      {/* Right side: Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 animate-slide-up">
        <div className="w-full max-w-md space-y-8 glass p-10 rounded-3xl relative">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-text-light dark:text-text-dark tracking-tight">
              Welcome back
            </h2>
            <p className="mt-2 text-sm text-text-muted-light dark:text-text-muted-dark">
              Enter your credentials to access your account.
            </p>
          </div>

          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-5">
              <div className="relative">
                <FiMail className="absolute top-1/2 -translate-y-1/2 left-4 text-gray-400 w-5 h-5 pointer-events-none" />
                <Input
                  className="pl-11"
                  label="Email address"
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>

              <div className="relative">
                <FiLock className="absolute top-1/2 -translate-y-1/2 left-4 text-gray-400 w-5 h-5 pointer-events-none" />
                <Input
                  className="pl-11"
                  label="Password"
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded cursor-pointer"
                />
                <label
                  htmlFor="remember-me"
                  className="ml-2 block text-sm text-text-light dark:text-text-dark cursor-pointer"
                >
                  Remember me
                </label>
              </div>

              <div className="text-sm">
                <a
                  href="#"
                  className="font-medium text-primary hover:text-primary-dark transition-colors"
                >
                  Forgot password?
                </a>
              </div>
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            <Button type="submit" disabled={status === "loading"}>
              {status === "loading" ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-text-muted-light dark:text-text-muted-dark">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="font-semibold text-primary hover:text-primary-dark transition-colors"
            >
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
