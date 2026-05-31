import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import axios from "axios";
import { loginSuccess, logout } from "./store/authSlice";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Home from "./pages/Home";
import VideoDetails from "./pages/VideoDetails";
import Profile from "./pages/Profile";
import ChatLayout from "./pages/ChatLayout";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem("youtweetToken");
      if (token && !isAuthenticated) {
        try {
          const response = await axios.get(
            `${import.meta.env.VITE_BACKEND_PROD_URL}/users/current-user`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          );

          if (response.data.success) {
            dispatch(loginSuccess({ user: response.data.data, token }));
          } else {
            throw new Error("Invalid token session");
          }
        } catch (error) {
          console.error("Session rehydration failed:", error);
          localStorage.removeItem("youtweetToken");
          dispatch(logout());
        }
      }
    };

    verifySession();
  }, [dispatch, isAuthenticated]);

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark font-sans text-text-light dark:text-text-dark transition-colors duration-300">
      <Routes>
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/" /> : <Login />}
        />
        <Route
          path="/signup"
          element={isAuthenticated ? <Navigate to="/" /> : <Signup />}
        />
        <Route
          path="/"
          element={
            isAuthenticated ? (
              <div className="flex flex-col min-h-screen">
                <Navbar />
                <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col">
                  <Home />
                </main>
                <Footer />
              </div>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        {/* Protected route mapping root to individual parameter media instances */}
        <Route
          path="/video/:videoId"
          element={
            isAuthenticated ? (
              <div className="flex flex-col min-h-screen">
                <Navbar />
                <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col">
                  <VideoDetails />
                </main>
                <Footer />
              </div>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        {/* Profile User specific routing component logic */}
        <Route
          path="/profile/:uid"
          element={
            isAuthenticated ? (
              <div className="flex flex-col min-h-screen">
                <Navbar />
                <main className="flex-1 w-full max-w-7xl mx-auto py-8 lg:px-8 xl:max-w-screen-2xl">
                  <Profile />
                </main>
                <Footer />
              </div>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        {/* Full Screen Interactive Socket Real-Time Chat System */}
        <Route
          path="/messages"
          element={
            isAuthenticated ? (
              <div className="flex flex-col h-screen overflow-hidden">
                <Navbar />
                <main className="flex-1 w-full max-w-7xl mx-auto py-4 sm:py-6 px-4 sm:px-6 lg:px-8">
                  <ChatLayout />
                </main>
              </div>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/messages/:uid"
          element={
            isAuthenticated ? (
              <div className="flex flex-col h-screen overflow-hidden">
                <Navbar />
                <main className="flex-1 w-full max-w-7xl mx-auto py-4 sm:py-6 px-4 sm:px-6 lg:px-8">
                  <ChatLayout />
                </main>
              </div>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}

export default App;
