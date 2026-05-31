import React, { createContext, useContext, useState, useCallback } from "react";
import { FiCheckCircle, FiXCircle, FiX } from "react-icons/fi";

// Toast Context
const ToastContext = createContext(null);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};

// Toast Provider
export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);

    // Auto remove after 4 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-3 pointer-events-none">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// Individual Toast Component
const ToastItem = ({ toast, onRemove }) => {
  const { id, message, type } = toast;

  const isSuccess = type === "success";

  return (
    <div className={`pointer-events-auto flex items-center justify-between gap-4 p-4 min-w-[300px] max-w-sm rounded-2xl shadow-xl transition-all animate-slide-up backdrop-blur-md border ${
      isSuccess 
        ? "bg-green-50/90 dark:bg-green-900/40 border-green-200 dark:border-green-800 text-green-800 dark:text-green-100" 
        : "bg-red-50/90 dark:bg-red-900/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-100"
    }`}>
      <div className="flex items-center gap-3">
        {isSuccess ? (
          <FiCheckCircle className="w-6 h-6 text-green-500 dark:text-green-400 flex-shrink-0" />
        ) : (
          <FiXCircle className="w-6 h-6 text-red-500 dark:text-red-400 flex-shrink-0" />
        )}
        <p className="text-sm font-medium leading-relaxed">{message}</p>
      </div>
      <button 
        onClick={() => onRemove(id)} 
        className={`p-1 rounded-full transition-colors ${
          isSuccess 
            ? "hover:bg-green-200 dark:hover:bg-green-800 text-green-600 dark:text-green-300" 
            : "hover:bg-red-200 dark:hover:bg-red-800 text-red-600 dark:text-red-300"
        }`}
      >
        <FiX className="w-4 h-4" />
      </button>
    </div>
  );
};
