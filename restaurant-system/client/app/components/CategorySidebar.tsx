"use client";
import React from 'react';

interface Category {
  name: string;
  icon: string;
}

interface CategorySidebarProps {
  categories: Category[];
  activeCategory: string;
  onSelectCategory: (name: string) => void;
}

export const CategorySidebar: React.FC<CategorySidebarProps> = ({ 
  categories, 
  activeCategory, 
  onSelectCategory 
}) => {
  return (
    <div className="w-16 md:w-28 bg-white overflow-y-auto pb-24 border-r no-scrollbar">
      {categories.map((cat) => (
        <button
          key={cat.name}
          onClick={() => onSelectCategory(cat.name)}
          className={`w-full py-5 md:py-8 flex flex-col items-center gap-1 md:gap-3 transition-all ${
            activeCategory === cat.name ? 'bg-slate-50 text-slate-900' : 'text-slate-400'
          }`}
        >
          <div className={`w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl flex items-center justify-center text-xl md:text-2xl shadow-sm border transition-all ${
            activeCategory === cat.name ? 'bg-white border-green-200 shadow-md scale-105' : 'bg-slate-50 border-transparent'
          }`}>
            {cat.icon}
          </div>
          <span className={`text-[9px] md:text-[11px] uppercase tracking-tight ${activeCategory === cat.name ? 'font-black' : 'font-bold'}`}>
            {cat.name}
          </span>
        </button>
      ))}
    </div>
  );
};