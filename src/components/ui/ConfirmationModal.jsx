import React, { useEffect } from "react";
import { FiAlertCircle } from "react-icons/fi";

const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message, confirmText = "Confirm", isDestructive = false }) => {
  useEffect(() => {
    if (isOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "unset";
    return () => { document.body.style.overflow = "unset"; };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[200] flex items-center justify-center px-4 animate-in fade-in duration-200"
      onClick={(e) => e.stopPropagation()} 
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 md:p-8 animate-in zoom-in-95 duration-200 mx-auto">
        
        <div className="flex flex-col items-center text-center">
          <div className={`p-4 rounded-full mb-5 ${isDestructive ? 'bg-red-50 text-red-500 dark:bg-red-500/10 dark:text-red-400' : 'bg-primary/10 text-primary'}`}>
            <FiAlertCircle className="w-8 h-8" />
          </div>
          
          <h3 className="text-xl font-bold text-text-light dark:text-text-dark mb-2">{title}</h3>
          <p className="text-sm text-text-muted-light dark:text-text-muted-dark mb-8">{message}</p>
          
          <div className="w-full flex gap-3">
            <button 
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-text-light dark:text-text-dark bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                onConfirm(); 
                onClose(); 
              }}
              className={`flex-1 px-4 py-2.5 rounded-xl font-semibold text-white transition-all shadow-md hover:shadow-lg ${
                isDestructive ? 'bg-red-500 hover:bg-red-600' : 'bg-primary hover:bg-primary-dark'
              }`}
            >
              {confirmText}
            </button>
          </div>
        </div>
        
      </div>
    </div>
  );
};

export default ConfirmationModal;
