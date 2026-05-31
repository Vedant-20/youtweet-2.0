import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FiSearch, FiVideo, FiMenu, FiX, FiLogOut, FiMessageCircle } from "react-icons/fi";
import ThemeToggle from "../ui/ThemeToggle";
import { logout } from "../../store/authSlice";
import logo from "../../assets/youtweetlogo.PNG"

const Navbar = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("youtweetToken");
    dispatch(logout());
    navigate("/login");
  };

  return (
    <nav className="sticky top-0 z-50 w-full glass rounded-none border-t-0 border-x-0 border-white/20 dark:border-slate-700/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          
          {/* Logo */}
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
            <img src={logo} alt="logo" className="w-20 h-20" />
          </div>

          {/* Search Bar (Desktop) */}
          <div className="hidden md:flex flex-1 max-w-xl px-8">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search videos, tweets..."
                className="w-full bg-gray-100 dark:bg-slate-800 border-none rounded-full py-2 pl-4 pr-10 focus:ring-2 focus:ring-primary/50 text-sm text-text-light dark:text-text-dark placeholder-gray-400 dark:placeholder-slate-400 transition-all outline-none"
              />
              <button className="absolute right-0 top-0 bottom-0 px-4 text-gray-400 hover:text-primary transition-colors">
                <FiSearch className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Actions */}
          <div className="hidden md:flex items-center gap-4">
            <ThemeToggle />
            
            {user ? (
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => navigate('/messages')}
                  className="p-2 text-text-muted-light dark:text-text-muted-dark hover:text-primary dark:hover:text-primary transition-colors cursor-pointer"
                  aria-label="Messages"
                >
                  <FiMessageCircle className="w-[22px] h-[22px]" />
                </button>
                <div 
                  className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => navigate(`/profile/${user._id}`)}
                >
                  <img
                    src={user.avatar || `https://ui-avatars.com/api/?name=${user.fullname || 'User'}&background=random`}
                    alt="avatar"
                    className="w-8 h-8 rounded-full border-2 border-primary/20 object-cover"
                  />
                  <span className="text-sm font-medium hidden lg:block">{user.username}</span>
                </div>
                <button 
                  onClick={handleLogout}
                  className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                  aria-label="Logout"
                >
                  <FiLogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn-primary py-2 px-6 text-sm">
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex items-center md:hidden gap-2">
            <ThemeToggle />
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 text-text-muted-light dark:text-text-muted-dark hover:text-primary transition-colors"
            >
              {isMenuOpen ? <FiX className="w-6 h-6" /> : <FiMenu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden border-t border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark animate-fade-in">
          <div className="px-4 pt-4 pb-6 space-y-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search..."
                className="w-full bg-gray-100 dark:bg-slate-800 rounded-lg py-2 pl-4 pr-10 focus:ring-2 focus:ring-primary text-sm outline-none"
              />
              <FiSearch className="absolute right-3 top-2.5 text-gray-400" />
            </div>
            
            {user ? (
              <div className="border-t border-border-light dark:border-border-dark pt-4">
                <div className="flex items-center gap-4 mb-4">
                  <button 
                    onClick={() => {
                      setIsMenuOpen(false);
                      navigate('/messages');
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 text-text-light dark:text-text-dark bg-gray-100 dark:bg-slate-800 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    <FiMessageCircle className="w-5 h-5" /> Messages
                  </button>
                </div>
                <div 
                  className="flex items-center gap-3 mb-4 cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => {
                    setIsMenuOpen(false);
                    navigate(`/profile/${user._id}`);
                  }}
                >
                  <img
                    src={user.avatar || `https://ui-avatars.com/api/?name=${user.fullname}&background=random`}
                    alt="avatar"
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div>
                    <p className="font-medium text-text-light dark:text-text-dark">{user.fullname}</p>
                    <p className="text-sm text-text-muted-light dark:text-text-muted-dark">@{user.username}</p>
                  </div>
                </div>
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-2 text-red-500 bg-red-50 dark:bg-red-900/10 rounded-lg"
                >
                  <FiLogOut /> Logout
                </button>
              </div>
            ) : (
              <Link to="/login" className="block w-full text-center btn-primary py-2">
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
