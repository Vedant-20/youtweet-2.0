import React, { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  FiUser,
  FiMail,
  FiLock,
  FiCamera,
  FiImage,
  FiAtSign,
} from "react-icons/fi";
import axios from "axios";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import ThemeToggle from "../components/ui/ThemeToggle";
import { loginStart, loginFailure, logout } from "../store/authSlice";
import { useToast } from "../context/ToastContext";

const Signup = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { status, error } = useSelector((state) => state.auth);
  const { addToast } = useToast();

  const [formData, setFormData] = useState({
    fullname: "",
    email: "",
    username: "",
    password: "",
  });

  const [avatar, setAvatar] = useState(null);
  const [coverImage, setCoverImage] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);

  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === "avatar") {
          setAvatar(file);
          setAvatarPreview(reader.result);
        } else {
          setCoverImage(file);
          setCoverPreview(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      !formData.email ||
      !formData.password ||
      !formData.username ||
      !formData.fullname
    ) {
      addToast("Please fill all required fields.", "error");
      return;
    }

    dispatch(loginStart());

    // Creating FormData for API submission
    const data = new FormData();
    data.append("fullname", formData.fullname);
    data.append("email", formData.email);
    data.append("username", formData.username);
    data.append("password", formData.password);
    if (avatar) data.append("avatar", avatar);
    if (coverImage) data.append("coverImage", coverImage);

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/users/register`,
        data,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );

      const { data: resData } = response;
      if (resData.success) {
        // Reset the loading status since we don't return a token from this API.
        dispatch(logout());
        addToast("Account created successfully! Please log in.", "success");
        navigate("/login");
      } else {
        throw new Error(resData.message || "Registration failed.");
      }
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.message ||
        "An unexpected error occurred.";
      dispatch(loginFailure(errorMsg));
      addToast(errorMsg, "error");
    }
  };

  return (
    <div className="min-h-screen flex bg-background-light dark:bg-background-dark relative">
      <div className="absolute top-6 right-6 z-50">
        <ThemeToggle />
      </div>

      <div className="w-full flex justify-center py-10 px-4 sm:px-6 lg:px-8 animate-fade-in relative">
        <div className="max-w-2xl w-full space-y-8 glass p-8 sm:p-12 rounded-3xl relative overflow-hidden my-auto border-t border-l border-white/40 dark:border-white/10">
          {/* Decorative background blobs for the form */}
          <div className="absolute -top-24 -right-24 w-60 h-60 bg-primary/20 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-24 -left-24 w-60 h-60 bg-purple-500/20 rounded-full blur-3xl pointer-events-none"></div>

          <div className="text-center relative z-10">
            <h2 className="text-4xl font-extrabold text-text-light dark:text-text-dark tracking-tight">
              Join Youtweet
            </h2>
            <p className="mt-2 text-sm text-text-muted-light dark:text-text-muted-dark">
              Create an account to start sharing and connecting.
            </p>
          </div>

          <form
            className="mt-8 space-y-6 relative z-10"
            onSubmit={handleSubmit}
          >
            {/* Image Upload Section */}
            <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-end justify-center mb-8">
              {/* Cover Image */}
              <div
                className="w-full sm:w-2/3 h-32 rounded-xl border-2 border-dashed border-border-light dark:border-border-dark flex items-center justify-center relative overflow-hidden group cursor-pointer transition-colors hover:border-primary dark:hover:border-primary-dark bg-gray-50/50 dark:bg-slate-800/50"
                onClick={() => coverInputRef.current.click()}
              >
                {coverPreview ? (
                  <img
                    src={coverPreview}
                    alt="Cover Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center text-text-muted-light dark:text-text-muted-dark group-hover:text-primary transition-colors">
                    <FiImage className="w-6 h-6 mb-1" />
                    <span className="text-xs font-medium">Add Cover</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <FiCamera className="text-white w-6 h-6" />
                </div>
                <input
                  type="file"
                  ref={coverInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, "cover")}
                />
              </div>

              {/* Avatar */}
              <div
                className="w-24 h-24 rounded-full border-4 border-surface-light dark:border-surface-dark shadow-lg absolute sm:-bottom-8 sm:left-12 flex items-center justify-center overflow-hidden group cursor-pointer bg-gray-100 dark:bg-slate-700 z-20"
                onClick={() => avatarInputRef.current.click()}
              >
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Avatar Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <FiUser className="w-8 h-8 text-text-muted-light dark:text-text-muted-dark group-hover:text-primary transition-colors" />
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-full">
                  <FiCamera className="text-white w-5 h-5" />
                </div>
                <input
                  type="file"
                  ref={avatarInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, "avatar")}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-10">
              <div className="relative">
                <FiUser className="absolute top-1/2 -translate-y-[20%] lg:-translate-y-1/2 left-4 text-gray-400 w-5 h-5 pointer-events-none" />
                <Input
                  className="pl-11"
                  label="Full Name"
                  id="fullname"
                  name="fullname"
                  type="text"
                  required
                  placeholder="John Doe"
                  value={formData.fullname}
                  onChange={handleChange}
                />
              </div>

              <div className="relative">
                <FiMail className="absolute top-1/2 -translate-y-[20%] lg:-translate-y-1/2 left-4 text-gray-400 w-5 h-5 pointer-events-none" />
                <Input
                  className="pl-11"
                  label="Email address"
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>

              <div className="relative">
                <FiAtSign className="absolute top-1/2 -translate-y-[20%] lg:-translate-y-1/2 left-4 text-gray-400 w-5 h-5 pointer-events-none" />
                <Input
                  className="pl-11"
                  label="Username"
                  id="username"
                  name="username"
                  type="text"
                  required
                  placeholder="johndoe123"
                  value={formData.username}
                  onChange={handleChange}
                />
              </div>

              <div className="relative">
                <FiLock className="absolute top-1/2 -translate-y-[20%] lg:-translate-y-1/2 left-4 text-gray-400 w-5 h-5 pointer-events-none" />
                <Input
                  className="pl-11"
                  label="Password"
                  id="password"
                  name="password"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                />
              </div>
            </div>

            {error && (
              <p className="text-red-500 text-sm text-center bg-red-50 dark:bg-red-900/20 py-2 rounded-lg">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={status === "loading"}
              className="mt-8"
            >
              {status === "loading" ? "Creating account..." : "Sign up"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-text-muted-light dark:text-text-muted-dark relative z-10">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-primary hover:text-primary-dark transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
