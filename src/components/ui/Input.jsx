import React, { forwardRef, useId } from "react";

const Input = forwardRef(function Input(
  { label, type = "text", className = "", error, ...props },
  ref
) {
  const id = useId();
  return (
    <div className="w-full relative flex flex-col space-y-1">
      {label && (
        <label
          htmlFor={id}
          className="text-sm font-medium text-text-light dark:text-text-dark/80 ml-1"
        >
          {label}
        </label>
      )}
      <input
        type={type}
        id={id}
        ref={ref}
        className={`input-field ${
          error ? "border-red-500 focus:border-red-500 focus:ring-red-500/20" : ""
        } ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-red-500 ml-1 bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded-md self-start">{error}</span>}
    </div>
  );
});

export default Input;
