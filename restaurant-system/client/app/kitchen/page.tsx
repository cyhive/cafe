"use client";
import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle, Loader2, Play, Coffee, Utensils, Box, Check, Ban, PlusCircle } from 'lucide-react';

type OrderStatus = 'pending' | 'preparing' | 'ready' | 'served';

interface OrderItem { 
  name: string; 
  qty: number; 
  itemStatus: 'pending' | 'accepted'; 
}
interface Order { _id: string; table: number | string; status: OrderStatus; createdAt: string; items: OrderItem[]; }
interface MenuItem { _id: string; name: string; available: boolean; category: string; }

export default function KitchenPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');

  const fetchData = useCallback(async () => {
    try {
      const [ordersRes, menuRes] = await Promise.all([
        fetch('http://localhost:5001/api/orders'),
        fetch('http://localhost:5001/api/menu')
      ]);
      const ordersData = await ordersRes.json();
      const menuData = await menuRes.json();
      
      setOrders(ordersData.filter((o: Order) => o.status !== 'served'));
      setMenuItems(menuData);
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000); // Poll every 5s for fast updates
    return () => clearInterval(interval);
  }, [fetchData]);

  const toggleAvailability = async (id: string, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    setMenuItems(prev => prev.map(item => item._id === id ? { ...item, available: newStatus } : item));
    try {
      await fetch(`http://localhost:5001/api/menu/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ available: newStatus })
      });
    } catch (error) {
      console.error("Menu update failed:", error);
      fetchData();
    }
  };

  // NEW: Accept an individual item from the add-on collection list
  const acceptIndividualItem = async (orderId: string, itemName: string) => {
    // Optimistic UI Update
    setOrders(prev => prev.map(o => {
      if (o._id === orderId) {
        return {
          ...o,
          items: o.items.map(i => i.name === itemName ? { ...i, itemStatus: 'accepted' } : i)
        };
      }
      return o;
    }));

    try {
      await fetch(`http://localhost:5001/api/orders/${orderId}/item/${encodeURIComponent(itemName)}/accept`, {
        method: 'PATCH'
      });
    } catch (error) {
      console.error("Item acceptance error:", error);
      fetchData();
    }
  };

  const updateCardStatus = async (orderId: string, newStatus: OrderStatus) => {
    setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: newStatus } : o).filter(o => !(o._id === orderId && newStatus === 'served')));
    try {
      await fetch(`http://localhost:5001/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      fetchData();
    } catch (error) { console.error("Update error:", error); }
  };

  const getTimeElapsed = (createdAt: string) => {
    const diff = Date.now() - new Date(createdAt).getTime();
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    return { mins, str: `${mins}:${secs < 10 ? '0' : ''}${secs}` };
  };

  const [, setTick] = useState(0);
  useEffect(() => {
    const clock = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(clock);
  }, []);

  if (loading) return <div className="h-screen flex items-center justify-center bg-slate-50"><Loader2 className="animate-spin text-orange-500" size={40} /></div>;

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      
      {/* LEFT SIDEBAR: MENU AVAILABILITY */}
      <aside className="w-80 bg-white border-r border-slate-200 flex flex-col shadow-sm">
        <div className="p-6 border-b border-slate-100 bg-white sticky top-0">
          <h2 className="text-sm font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <Box size={16} /> Item Availability
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2 no-scrollbar">
          {menuItems.map((item) => (
            <div key={item._id} className="flex items-center justify-between p-3 rounded-xl border border-slate-50 bg-slate-50/50 hover:bg-slate-100 transition-colors">
              <span className={`text-xs font-bold ${item.available ? 'text-slate-700' : 'text-slate-400 line-through'}`}>{item.name}</span>
              <button 
                onClick={() => toggleAvailability(item._id, item.available)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${item.available ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}
              >
                {item.available ? <Check size={12} /> : <Ban size={12} />}
                {item.available ? 'INSTOCK' : 'OUT'}
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* MAIN CONTENT: ORDERS */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4 shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-black tracking-tighter text-slate-800 uppercase">Restrosmart KDS</h1>
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              {(['all', 'pending', 'preparing', 'ready'] as const).map((f) => (
                <button key={f} onClick={() => setFilter(f)} className={`px-4 py-1.5 rounded-lg text-[10px] font-bold transition-all capitalize ${filter === f ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>{f}</button>
              ))}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 no-scrollbar">
          {orders.filter(o => filter === 'all' || o.status === filter).length === 0 ? (
            <div className="text-center py-32 bg-white rounded-[2rem] border-2 border-dashed border-slate-200">
              <Coffee className="mx-auto text-slate-200 mb-4" size={48} />
              <p className="text-slate-400 text-xl font-bold italic">No active orders</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {orders.filter(o => filter === 'all' || o.status === filter).map((order) => {
                const time = getTimeElapsed(order.createdAt);
                const isLate = time.mins >= 10;
                
                // Segregate base list items from pending unaccepted additions
                const acceptedItems = order.items.filter(i => i.itemStatus === 'accepted');
                const pendingAddOns = order.items.filter(i => i.itemStatus === 'pending');

                return (
                  <div key={order._id} className={`bg-white rounded-3xl shadow-sm border-t-8 flex flex-col transition-all hover:shadow-xl ${isLate ? 'border-red-500' : 'border-orange-500'}`}>
                    <div className="p-5 border-b border-slate-50 flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Table</span>
                          {order.status === 'preparing' && <span className="text-[10px] font-bold text-orange-500 uppercase animate-pulse">● Preparing</span>}
                          {order.status === 'ready' && <span className="text-[10px] font-bold text-emerald-500 uppercase">● Prepared</span>}
                        </div>
                        <h2 className="text-3xl font-black text-slate-800 leading-none">#{order.table}</h2>
                      </div>
                      <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center ${isLate ? 'border-red-100 animate-pulse' : 'border-slate-100'}`}>
                        <span className={`text-[10px] font-black leading-none ${isLate ? 'text-red-600' : 'text-slate-400'}`}>{time.str}</span>
                      </div>
                    </div>
                    
                    {/* Items Processing Area */}
                    <div className="p-5 flex-1 space-y-4 overflow-y-auto max-h-[350px] no-scrollbar">
                      {/* Section A: Accepted & Cooking Core List */}
                      {acceptedItems.length > 0 && (
                        <ul className="space-y-3">
                          {acceptedItems.map((item, idx) => (
                            <li key={idx} className="flex gap-3 items-center">
                              <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center text-xs font-black shrink-0">{item.qty}</div>
                              <div className="text-sm font-bold text-slate-700 uppercase">{item.name}</div>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Section B: Dynamic Add-On List Section with Action Triggers */}
                      {pendingAddOns.length > 0 && (
                        <div className="border-t border-dashed border-slate-200 pt-3">
                          <h4 className="text-[10px] font-black text-orange-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                            <PlusCircle size={12} /> ADD-ON ITEMS (PENDING)
                          </h4>
                          <ul className="space-y-3">
                            {pendingAddOns.map((item, idx) => (
                              <li key={idx} className="flex justify-between items-center bg-orange-50/50 p-2 rounded-xl border border-orange-100/50">
                                <div className="flex gap-3 items-center">
                                  <div className="w-6 h-6 rounded-md bg-orange-500 text-white flex items-center justify-center text-xs font-black shrink-0">{item.qty}</div>
                                  <div className="text-xs font-black text-slate-800 uppercase">{item.name}</div>
                                </div>
                                <button 
                                  onClick={() => acceptIndividualItem(order._id, item.name)}
                                  className="text-[9px] font-black bg-slate-900 text-white px-2.5 py-1.5 rounded-lg hover:bg-black uppercase tracking-wider shadow-sm"
                                >
                                  Accept
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Master Actions Footing */}
                    <div className="p-4 bg-slate-50 rounded-b-3xl flex">
                      {order.status === 'pending' && <button onClick={() => updateCardStatus(order._id, 'preparing')} className="flex-1 py-3 bg-slate-900 text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 hover:bg-black transition-colors"><Play size={14} fill="currentColor" /> ACCEPT ALL ITEMS</button>}
                      {order.status === 'preparing' && <button onClick={() => updateCardStatus(order._id, 'ready')} className="flex-1 py-3 bg-orange-600 text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 hover:bg-orange-700 transition-colors"><CheckCircle size={14} /> MARK READY</button>}
                      {order.status === 'ready' && <button onClick={() => updateCardStatus(order._id, 'served')} className="flex-1 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 hover:bg-emerald-700 transition-colors"><Utensils size={14} /> SERVED</button>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}