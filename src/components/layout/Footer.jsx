import React from "react";
import { FiVideo, FiGithub, FiTwitter, FiHeart } from "react-icons/fi";
import logo from "../../assets/youtweetlogo.PNG"

const Footer = () => {
  return (
    <footer className="w-full border-t border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark mt-auto relative z-10 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          
          {/* Branding */}
          <div className="flex items-center gap-2 opacity-80 hover:opacity-100 transition-opacity">
            <img src={logo} alt="logo" className="w-20 h-20" />
          </div>

          {/* Copyright */}
          <p className="text-sm text-text-muted-light dark:text-text-muted-dark flex items-center gap-1">
            Build with <FiHeart className="w-4 h-4 text-red-500 inline fill-red-500/20" /> by Vedant
          </p>

          {/* Social Links */}
          <div className="flex items-center gap-4 text-text-muted-light dark:text-text-muted-dark">
            <a href="#" className="hover:text-primary transition-colors">
              <span className="sr-only">Twitter</span>
              <FiTwitter className="w-5 h-5" />
            </a>
            <a href="#" className="hover:text-primary transition-colors">
              <span className="sr-only">GitHub</span>
              <FiGithub className="w-5 h-5" />
            </a>
          </div>

        </div>
      </div>
    </footer>
  );
};

export default Footer;
