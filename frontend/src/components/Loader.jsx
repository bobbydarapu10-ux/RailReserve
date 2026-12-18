import React from 'react';

const Loader = ({ size = 'md', label = '' }) => {
  const sizes = {
    sm: 'h-5 w-5 border-2',
    md: 'h-9 w-9 border-[3px]',
    lg: 'h-12 w-12 border-4'
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`${sizes[size]} animate-spin rounded-full border-indigo-500 border-t-transparent`}
      />
      {label && <p className="text-sm text-slate-400">{label}</p>}
    </div>
  );
};

export default Loader;
