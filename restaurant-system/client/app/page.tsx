"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { Utensils, Loader2, Receipt } from 'lucide-react';
import { CategorySidebar } from './components/CategorySidebar';
import { FoodCard } from './components/FoodCard';
import { SearchBar } from './components/SearchBar';
import { useAuth } from './hooks/useAuth';

export default function WaiterApp() {
  const { isChecking, waiterName } = useAuth();

  const [table, setTable] = useState('');
  const [cart, setCart] = useState<{ [key: string]: number }>({});
  const [menu, setMenu] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:5000';

  // ✅ Auto-fill table number from QR scan session
  useEffect(() => {
    const savedTable = sessionStorage.getItem('waiter_table');
    if (savedTable) setTable(savedTable);
  }, []);

  useEffect(() => {
    fetch('http://localhost:5001/api/menu')
      .then(async (res) => {
        const contentType = res.headers.get("content-type");
        if (!res.ok || !contentType || !contentType.includes("application/json")) {
          throw new Error("Server did not return JSON.");
        }
        return res.json();
      })
      .then(data => {
        setMenu(data);
        if (data.length > 0) setActiveCategory(data[0].category);
        setLoading(false);
      })
      .catch(err => {
        console.error("Fetch error:", err);
        setLoading(false);
      });
  }, []);

  const categories = useMemo(() => {
    const uniqueCats = Array.from(new Set(menu.map(item => item.category)));
    return uniqueCats.map(name => ({ name, icon: '🍽️' }));
  }, [menu]);

  const cartCount = useMemo(() => Object.values(cart).reduce((a, b) => a + b, 0), [cart]);

  const filteredMenu = useMemo(() => {
    if (!searchQuery.trim()) return menu.filter(item => item.category === activeCategory);
    return menu.filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [menu, activeCategory, searchQuery]);

  const addToCart = (id: string) => setCart(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));

  const removeFromCart = (id: string) => {
    setCart(prev => {
      const newCart = { ...prev };
      if (newCart[id] > 1) newCart[id] -= 1;
      else delete newCart[id];
      return newCart;
    });
  };

  const confirmOrder = async () => {
    if (!table) return alert("Table number missing. Please scan the QR code again.");
    if (cartCount === 0) return alert("Your cart is empty");

    setIsSubmitting(true);
    try {
      const orderItems = Object.entries(cart).map(([id, qty]) => {
        const item = menu.find(m => m._id === id);
        return { name: item?.name, price: Number(item?.price), qty };
      });

      const response = await fetch('http://localhost:5001/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table, items: orderItems }),
      });

      if (response.ok) {
        setOrderPlaced(true);
        alert(`Order sent for Table ${table}!`);
      }
    } catch (error) {
      alert("Server Connection Error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const proceedToBilling = async () => {
    if (!table) return alert("Table number missing");
    setIsSubmitting(true);
    try {
      const orderItems = Object.entries(cart).map(([id, qty]) => {
        const item = menu.find(m => m._id === id);
        return { name: item?.name, price: Number(item?.price), qty };
      });

      const response = await fetch('http://localhost:5001/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table, items: orderItems }),
      });

      if (response.ok) {
        alert(`Bill generated for Table ${table}!`);
        setCart({});
        setTable('');
        setOrderPlaced(false);
        // ✅ Clear table from session after billing
        sessionStorage.removeItem('waiter_table');
      }
    } catch (error) {
      alert("Billing Error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isChecking) return (
    <div className="h-screen flex items-center justify-center bg-slate-50">
      <Loader2 className="animate-spin text-green-600" size={40} />
    </div>
  );

  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-slate-50">
      <Loader2 className="animate-spin text-green-600" size={40} />
    </div>
  );

  return (
    <div className="flex flex-col h-screen bg-[#F8F9FA]">
      <header className="bg-white p-2 md:p-4 flex justify-between items-center gap-2 border-b sticky top-0 z-40">
        <div className="flex items-center gap-2 text-green-600 shrink-0">
          <Utensils size={18} className="md:w-6 md:h-6" />
          <h1 className="font-black text-lg md:text-2xl text-slate-800 tracking-tight">Foodzone</h1>
        </div>

        <SearchBar value={searchQuery} onChange={(val) => setSearchQuery(val)} />

        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          {/* ✅ Show waiter name */}
          {waiterName && (
            <span className="hidden md:block text-slate-400 text-xs font-semibold">
              👋 {waiterName}
            </span>
          )}
          <span className="font-bold text-slate-500 uppercase text-[9px] md:text-xs tracking-widest">Table</span>
          {/* ✅ Table auto-filled from QR, locked once order placed */}
          <input
            type="number"
            placeholder="0"
            disabled={orderPlaced || !!sessionStorage.getItem('waiter_table')}
            className={`w-12 md:w-20 p-1 md:p-2 bg-slate-100 border border-slate-200 rounded-lg text-center font-black text-slate-900 text-base md:text-xl ${
              orderPlaced || sessionStorage.getItem('waiter_table') ? 'opacity-60' : ''
            }`}
            value={table}
            onChange={(e) => setTable(e.target.value)}
          />
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {!searchQuery && (
          <CategorySidebar
            categories={categories}
            activeCategory={activeCategory}
            onSelectCategory={(cat) => { setActiveCategory(cat); setSearchQuery(''); }}
          />
        )}

        <main className="flex-1 overflow-y-auto p-2 md:p-8 pb-32 no-scrollbar">
          {searchQuery && (
            <p className="text-[10px] md:text-sm text-slate-400 font-semibold mb-2 md:mb-4 px-1">
              {filteredMenu.length} result{filteredMenu.length !== 1 ? 's' : ''} for "{searchQuery}"
            </p>
          )}

          {filteredMenu.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400">
              <p className="text-2xl mb-2">🍽️</p>
              <p className="font-semibold text-sm">No dishes found</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 lg:grid-cols-4 gap-2 md:gap-6">
              {filteredMenu.map((item) => (
                <FoodCard
                  key={item._id}
                  item={{
                    ...item,
                    id: String(item._id),
                    price: Number(item.price),
                    image: item.img?.startsWith('/uploads') ? `${ADMIN_URL}${item.img}` : item.img,
                    veg: item.type === "Veg"
                  }}
                  quantity={cart[item._id] || 0}
                  onAdd={addToCart}
                  onRemove={removeFromCart}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      <footer className="fixed bottom-0 left-0 right-0 bg-white border-t p-2 md:p-6 flex justify-between items-center z-50 shadow-lg">
        <button
          onClick={() => {
            setCart({});
            setTable('');
            setOrderPlaced(false);
            setSearchQuery('');
            sessionStorage.removeItem('waiter_table');
          }}
          className="text-slate-800 font-black text-[10px] md:text-lg uppercase"
        >
          Cancel
        </button>

        <div className="flex gap-2 md:gap-4">
          {!orderPlaced ? (
            <button
              onClick={confirmOrder}
              disabled={cartCount === 0 || isSubmitting}
              className="bg-green-600 hover:bg-green-700 disabled:bg-slate-200 disabled:text-slate-400 text-white px-4 md:px-10 py-3 md:py-5 rounded-lg md:rounded-2xl font-black text-[10px] md:text-lg flex items-center gap-2 shadow-lg transition-all active:scale-95"
            >
              {isSubmitting && <Loader2 className="animate-spin w-4 h-4" />}
              CONFIRM ORDER ({cartCount})
            </button>
          ) : (
            <>
              <button
                onClick={confirmOrder}
                disabled={cartCount === 0 || isSubmitting}
                className="bg-orange-500 hover:bg-orange-600 disabled:bg-slate-200 text-white px-4 md:px-8 py-3 md:py-5 rounded-lg md:rounded-2xl font-black text-[10px] md:text-lg flex items-center gap-2 shadow-lg transition-all active:scale-95"
              >
                {isSubmitting && <Loader2 className="animate-spin w-4 h-4" />}
                ADD ADDITION ({cartCount})
              </button>
              <button
                onClick={proceedToBilling}
                disabled={isSubmitting}
                className="bg-slate-900 hover:bg-black disabled:bg-slate-200 text-white px-4 md:px-8 py-3 md:py-5 rounded-lg md:rounded-2xl font-black text-[10px] md:text-lg flex items-center gap-2 shadow-lg transition-all active:scale-95"
              >
                <Receipt size={18} className="hidden md:block" />
                PROCEED BILLING
              </button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}