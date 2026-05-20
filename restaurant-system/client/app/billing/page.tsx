"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { Search, Calculator, Receipt, CreditCard, Banknote, Smartphone, Wallet, X, Clock } from 'lucide-react';
import { apiUrl } from '@/lib/api';

interface BillingItem {
  name: string;
  qty: number;
  price: number;
  subtotal: number;
}

interface Bill {
  _id: string;
  table: string;
  items: BillingItem[];
  grandTotal: number;
  createdAt: string;
}

export default function BillingPage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [discount, setDiscount] = useState<number>(0);
  const [discountType, setDiscountType] = useState<'%' | '₹'>('₹');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Card' | 'Wallet'>('Cash');
  const [showReceipt, setShowReceipt] = useState(false);

  useEffect(() => {
    fetch(apiUrl('/api/billing'))
      .then(res => res.json())
      .then(data => { if (Array.isArray(data)) setBills(data); })
      .catch(err => console.error("Fetch billing error:", err));
  }, []);

  const breakdown = useMemo(() => {
    if (!selectedBill) {
      return { subtotal: 0, discAmt: 0, taxable: 0, cgst: 0, sgst: 0, total: 0 };
    }
    const subtotal = selectedBill.items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discAmt = discountType === '%' ? (subtotal * discount) / 100 : discount;
    const taxable = Math.max(0, subtotal - discAmt);
    const cgst = taxable * 0.025;
    const sgst = taxable * 0.025;
    const total = Math.round(taxable + cgst + sgst);
    return { subtotal, discAmt, taxable, cgst, sgst, total };
  }, [selectedBill, discount, discountType]);

  const stats = useMemo(() => {
    const revenue = bills.reduce((sum, b) => sum + b.grandTotal, 0);
    const count = bills.length;
    return { revenue, bills: count, avg: count > 0 ? revenue / count : 0 };
  }, [bills]);

  const filteredBills = bills.filter(b =>
    b.table.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Sends breakdown to backend, saves to history, deletes from billing
  const handleCloseBill = async () => {
    if (!selectedBill) return;
    try {
      await fetch(apiUrl(`/api/billing/${selectedBill._id}`), {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod,
          discount,
          discountType,
          discountAmount: breakdown.discAmt,
          taxableAmount: breakdown.taxable,
          cgst: breakdown.cgst,
          sgst: breakdown.sgst,
          netPayable: breakdown.total
        })
      });
    } catch (e) {
      console.error("Failed to close bill:", e);
    }
    setBills(prev => prev.filter(b => b._id !== selectedBill._id));
    setSelectedBill(null);
    setShowReceipt(false);
    setDiscount(0);
  };

  return (
    <div className="h-screen flex flex-col bg-slate-50 text-slate-900 font-sans overflow-hidden">

      {/* TOP STATS BAR */}
      <div className="bg-white border-b border-slate-200 p-3 px-6 flex justify-between items-center shrink-0 shadow-sm">
        <div className="flex gap-8">
          <StatItem label="TODAY'S REVENUE" value={`₹${stats.revenue.toFixed(0)}`} color="text-emerald-600" />
          <StatItem label="BILLS GENERATED" value={stats.bills} color="text-orange-600" />
          <StatItem label="PENDING TABLES" value={filteredBills.length} color="text-amber-600" />
          <StatItem label="AVG. BILL VALUE" value={`₹${stats.avg.toFixed(0)}`} color="text-blue-600" />
        </div>
        <div className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Restrosmart POS Engine</div>
      </div>

      <div className="flex flex-1 overflow-hidden">

        {/* LEFT PANEL */}
        <div className="w-[320px] bg-white border-r border-slate-200 flex flex-col">
          <div className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input
                placeholder="Search table..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 text-sm outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 pt-0 space-y-2 no-scrollbar">
            {filteredBills.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs italic">No proceeded bills</div>
            ) : filteredBills.map(bill => (
              <button
                key={bill._id}
                onClick={() => { setSelectedBill(bill); setDiscount(0); }}
                className={`w-full p-4 rounded-2xl border text-left transition-all ${
                  selectedBill?._id === bill._id
                    ? 'bg-orange-50 border-orange-200 shadow-sm'
                    : 'bg-white border-slate-100 hover:border-slate-300'
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="text-xl font-black text-slate-800">Table {bill.table}</span>
                  <span className="text-[9px] px-2 py-0.5 rounded-full font-bold uppercase bg-emerald-100 text-emerald-700">
                    Ready
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 mt-1 font-bold uppercase tracking-tight">
                  {bill.items.length} Items • ₹{bill.grandTotal}
                </div>
                <div className="text-[9px] text-slate-400 mt-0.5">
                  {new Date(bill.createdAt).toLocaleTimeString()}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* MIDDLE PANEL */}
        <div className="flex-1 bg-white flex flex-col">
          {selectedBill ? (
            <>
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-black italic uppercase tracking-tighter text-slate-800">
                    Table #{selectedBill.table}
                  </h2>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                    Verification & Breakdown
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200 px-4 py-2 rounded-xl flex items-center gap-3">
                  <Clock size={14} className="text-orange-500" />
                  <span className="text-sm font-black text-slate-700">
                    {new Date(selectedBill.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-3 no-scrollbar">
                {selectedBill.items.map((item, i) => (
                  <div key={i} className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <div className="flex items-center gap-4">
                      <div className="w-9 h-9 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600 font-black text-sm">
                        {item.qty}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-slate-800">{item.name}</div>
                        <div className="text-[10px] text-slate-400 font-medium italic">₹{item.price} per unit</div>
                      </div>
                    </div>
                    <div className="font-black text-slate-700">₹{item.price * item.qty}</div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
              <Calculator size={64} strokeWidth={1} className="mb-4 opacity-40" />
              <p className="font-bold italic tracking-wide">Select a table to initiate billing</p>
            </div>
          )}
        </div>

        {/* RIGHT PANEL */}
        <div className="w-[380px] bg-slate-50 border-l border-slate-200 p-6 flex flex-col">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-8">Settlement Summary</h3>

          <div className="space-y-4 flex-1 text-sm font-bold text-slate-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="text-slate-900 font-black">₹{breakdown.subtotal}</span>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span>Discount</span>
                <div className="flex bg-white rounded-lg border border-slate-200 p-0.5 shadow-sm">
                  <button onClick={() => setDiscountType('₹')} className={`px-2 py-0.5 rounded text-[10px] transition-colors ${discountType === '₹' ? 'bg-orange-600 text-white' : 'text-slate-400'}`}>₹</button>
                  <button onClick={() => setDiscountType('%')} className={`px-2 py-0.5 rounded text-[10px] transition-colors ${discountType === '%' ? 'bg-orange-600 text-white' : 'text-slate-400'}`}>%</button>
                </div>
              </div>
              <input
                type="number"
                className="w-full bg-white border border-slate-200 rounded-xl p-3 text-right font-black text-orange-600 outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 shadow-sm"
                value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
              />
            </div>

            <div className="h-px bg-slate-200 my-4" />
            <div className="flex justify-between text-xs uppercase tracking-tighter text-slate-500">
              <span>Taxable Amount</span><span>₹{breakdown.taxable.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>CGST (2.5%)</span><span>₹{breakdown.cgst.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>SGST (2.5%)</span><span>₹{breakdown.sgst.toFixed(2)}</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm mt-6">
              <div className="flex justify-between items-center">
                <span className="text-orange-600 uppercase tracking-widest text-[9px] font-black">Grand Total</span>
                <span className="text-3xl font-black italic text-slate-900 tracking-tighter">₹{breakdown.total}</span>
              </div>
            </div>

            <div className="pt-6">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-4">Payment Method</span>
              <div className="grid grid-cols-2 gap-2">
                <PaymentBtn icon={<Banknote size={16}/>} label="Cash" active={paymentMethod === 'Cash'} onClick={() => setPaymentMethod('Cash')} />
                <PaymentBtn icon={<Smartphone size={16}/>} label="UPI" active={paymentMethod === 'UPI'} onClick={() => setPaymentMethod('UPI')} />
                <PaymentBtn icon={<CreditCard size={16}/>} label="Card" active={paymentMethod === 'Card'} onClick={() => setPaymentMethod('Card')} />
                <PaymentBtn icon={<Wallet size={16}/>} label="Wallet" active={paymentMethod === 'Wallet'} onClick={() => setPaymentMethod('Wallet')} />
              </div>
            </div>
          </div>

          <button
            disabled={!selectedBill}
            onClick={() => setShowReceipt(true)}
            className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black py-4 rounded-2xl shadow-lg shadow-orange-600/20 transition-all flex items-center justify-center gap-2 mt-6 active:scale-95"
          >
            <Receipt size={18} /> COLLECT & PRINT
          </button>
        </div>
      </div>

      {/* RECEIPT MODAL */}
      {showReceipt && selectedBill && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white text-black w-full max-w-[350px] rounded-sm p-8 shadow-2xl font-mono text-[11px] relative">
            <button onClick={() => setShowReceipt(false)} className="absolute top-4 right-4 text-slate-300 hover:text-slate-900"><X size={20}/></button>

            <div className="text-center mb-6">
              <h1 className="text-xl font-black tracking-tighter uppercase">Restrosmart Cafe</h1>
              <p className="text-[9px] text-slate-600">123 Startup Valley, Elamkulam Ward</p>
              <p className="text-[9px] text-slate-600">GSTIN: 32AAAAA0000A1Z5</p>
            </div>

            <div className="border-b border-dashed border-slate-300 pb-3 mb-3 text-[10px]">
              <div className="flex justify-between">
                <span>TABLE: {selectedBill.table}</span>
                <span>KOT-{selectedBill._id.slice(-4).toUpperCase()}</span>
              </div>
              <div>DATE: {new Date().toLocaleDateString()}</div>
              <div>TIME: {new Date().toLocaleTimeString()}</div>
            </div>

            <table className="w-full mb-4">
              <thead>
                <tr className="border-b border-slate-300 text-left">
                  <th className="pb-1 font-bold">ITEM</th>
                  <th className="pb-1 text-center font-bold">QTY</th>
                  <th className="pb-1 text-right font-bold">PRICE</th>
                </tr>
              </thead>
              <tbody>
                {selectedBill.items.map((item, i) => (
                  <tr key={i}>
                    <td className="py-1 uppercase">{item.name}</td>
                    <td className="text-center font-bold">{item.qty}</td>
                    <td className="text-right">₹{item.price * item.qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-dashed border-slate-300 pt-3 space-y-1.5">
              <div className="flex justify-between"><span>SUBTOTAL:</span><span>₹{breakdown.subtotal}</span></div>
              {breakdown.discAmt > 0 && (
                <div className="flex justify-between italic text-orange-600">
                  <span>DISCOUNT ({discountType}):</span><span>-₹{breakdown.discAmt.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600"><span>CGST 2.5%:</span><span>₹{breakdown.cgst.toFixed(2)}</span></div>
              <div className="flex justify-between text-slate-600"><span>SGST 2.5%:</span><span>₹{breakdown.sgst.toFixed(2)}</span></div>
              <div className="flex justify-between font-black text-sm border-t border-slate-900 mt-2 pt-2 uppercase">
                <span>NET PAYABLE:</span><span>₹{breakdown.total}</span>
              </div>
            </div>

            <div className="mt-6 text-center border-t border-slate-200 pt-4">
              <div className="font-black mb-1 italic uppercase underline">Paid via {paymentMethod}</div>
              <p className="text-[9px] text-slate-500 mt-2">THANK YOU FOR DINING WITH US!</p>
              <p className="text-[9px] text-slate-400">RESTROSMART POS v2.0</p>
            </div>

            <button
              onClick={handleCloseBill}
              className="w-full mt-8 bg-slate-900 text-white py-4 rounded-lg font-black uppercase tracking-widest hover:bg-black transition-colors shadow-lg"
            >
              Close Table & Clear KOT
            </button>
          </div>
        </div>
      )}

      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}

function StatItem({ label, value, color }: { label: string; value: any; color: string }) {
  return (
    <div>
      <div className="text-[9px] font-black text-slate-400 tracking-widest uppercase mb-0.5">{label}</div>
      <div className={`text-lg font-black italic tracking-tighter ${color}`}>{value}</div>
    </div>
  );
}

function PaymentBtn({ icon, label, active, onClick }: { icon: any; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-center gap-3 p-3.5 rounded-xl border font-black transition-all ${
        active
          ? 'bg-orange-50 border-orange-500 text-orange-600 shadow-sm ring-1 ring-orange-500'
          : 'bg-white border-slate-200 text-slate-400 hover:border-slate-400 hover:text-slate-600 shadow-sm'
      }`}
    >
      {icon} <span className="text-[10px] uppercase tracking-tighter">{label}</span>
    </button>
  );
}