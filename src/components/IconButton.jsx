import React from 'react';

const IconButton = ({ onClick, className = '', ...props }) => {
  return (
    <button
      type="button" // Important: prevents form submission
      onClick={onClick}
      className={`
        p-1.5 rounded-full 
        bg-zinc-700 text-zinc-300 
        hover:bg-red-600 hover:text-white 
        focus:outline-none focus:ring-2 focus:ring-red-500
        transition-all duration-150
        ${className}
      `}
      {...props}
    >
      {/* Heroicons 'X' icon */}
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        fill="none" 
        viewBox="0 0 24 24" 
        strokeWidth={2} 
        stroke="currentColor" 
        className="w-4 h-4"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  );
};

export default IconButton;
