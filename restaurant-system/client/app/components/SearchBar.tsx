"use client";
import React, { useRef } from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({ value, onChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  return (
    <div className="relative flex items-center w-full max-w-xs md:max-w-sm">
      {/* Search Icon */}
      <Search
        size={14}
        className="absolute left-2 md:left-3 text-slate-400 pointer-events-none md:w-4 md:h-4"
      />

      {/* Input */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search for your dishes..."
        className="w-full pl-7 md:pl-9 pr-7 md:pr-9 py-1.5 md:py-2.5 bg-slate-100 border border-slate-200 rounded-lg md:rounded-xl text-[10px] md:text-sm font-semibold text-slate-700 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
      />

      {/* Clear Button — only shows when there's text */}
      {value && (
        <button
          onClick={handleClear}
          className="absolute right-2 md:right-3 text-slate-400 hover:text-slate-600 transition-colors"
        >
          <X size={12} className="md:w-4 md:h-4" />
        </button>
      )}
    </div>
  );
};