"use client";
import React from 'react';
import { Plus, Minus, Ban } from 'lucide-react';

interface MenuItem {
  id: number;
  name: string;
  price: number;
  image: string;
  veg: boolean;
  available: boolean; // New property to track stock status
}

interface FoodCardProps {
  item: MenuItem;
  quantity: number;
  onAdd: (id: number) => void;
  onRemove: (id: number) => void;
}

export const FoodCard: React.FC<FoodCardProps> = ({ item, quantity, onAdd, onRemove }) => {
  // If unavailable, we disable all pointer events and apply visual "disabled" styles
  const isUnavailable = item.available === false;

  return (
    <div className={`bg-white rounded-xl md:rounded-3xl overflow-hidden shadow-sm md:shadow-md relative border border-slate-100 flex flex-col min-h-[145px] md:min-h-[260px] transition-all duration-300 ${
      isUnavailable ? 'grayscale opacity-60 pointer-events-none' : ''
    }`}>
      
      {/* 1. Veg/Non-Veg Indicator (Top Left) */}
      <div className="absolute top-2 left-2 z-10 bg-white/80 p-0.5 rounded-sm backdrop-blur-sm">
        <div className={`w-3 h-3 md:w-4 md:h-4 border-2 flex items-center justify-center rounded-[1px] ${item.veg ? 'border-green-600' : 'border-red-600'}`}>
          <div className={`w-1.5 h-1.5 md:w-2 md:h-2 rounded-full ${item.veg ? 'bg-green-600' : 'bg-red-600'}`}></div>
        </div>
      </div>

      {/* 2. Unavailable Overlay Label */}
      {isUnavailable && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-900/10 backdrop-blur-[1px]">
          <div className="bg-red-600 text-white text-[10px] md:text-xs font-black px-3 py-1 rounded-full shadow-lg flex items-center gap-1 uppercase tracking-tighter">
            <Ban size={12} /> Currently Unavailable
          </div>
        </div>
      )}

      {/* Image Section */}
      <div className="h-18 md:h-40 overflow-hidden">
        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
      </div>
      
      {/* Text Content Section */}
      <div className="p-1 md:p-4 flex-1 flex flex-col items-center justify-center text-center">
        <h3 className="font-black text-slate-700 text-[9px] md:text-base leading-[1.1] px-1 w-full break-words mb-0.5 md:mb-2">
          {item.name}
        </h3>
        <div className="flex items-center gap-1 md:gap-2">
          <div className="w-1 h-1 md:w-2 md:h-2 rounded-full bg-green-500"></div>
          <p className="text-slate-400 font-bold text-[8px] md:text-sm">₹{item.price.toFixed(2)}</p>
        </div>
      </div>

      {/* Centered Counter Logic (Only renders if available) */}
      {!isUnavailable && (
        <>
          {quantity > 0 ? (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-white/10 backdrop-blur-[1px]">
              <div className="flex items-center gap-3 md:gap-6 pointer-events-auto animate-in zoom-in-50 duration-200">
                <button 
                  onClick={() => onRemove(item.id)} 
                  className="bg-white/90 border-2 border-green-600 text-green-600 p-1 md:p-2 rounded-full shadow-lg active:scale-90 transition-transform"
                >
                  <Minus size={14} className="md:w-6 md:h-6" strokeWidth={3} />
                </button>
                
                <span className="text-xl md:text-4xl font-black text-green-700 drop-shadow-[0_2px_2px_rgba(255,255,255,0.8)]">
                  {quantity}
                </span>
                
                <button 
                  onClick={() => onAdd(item.id)}
                  className="bg-green-600 text-white p-1 md:p-2 rounded-full shadow-lg active:scale-90 transition-transform"
                >
                  <Plus size={14} className="md:w-6 md:h-6" strokeWidth={3} />
                </button>
              </div>
            </div>
          ) : (
            <button 
              onClick={() => onAdd(item.id)}
              className="absolute top-1 right-1 md:top-3 md:right-3 bg-white/90 p-1 md:p-2 rounded-md md:rounded-xl text-slate-800 shadow-sm hover:scale-110 transition-transform border border-slate-100"
            >
              <Plus size={12} className="md:w-[18px] md:h-[18px]" />
            </button>
          )}
        </>
      )}
    </div>
  );
};