import React, { useState, useMemo } from 'react';
import { Invoice } from '../types';
import {
  Search, Receipt, CreditCard, Coins, Smartphone, Globe,
  User, Calendar, FileText, MapPin, Phone, Mail, Building2,
  ChevronRight, TrendingUp, IndianRupee, Package
} from 'lucide-react';

interface PaymentHistoryViewProps {
  invoices: Invoice[];
}

export default function PaymentHistoryView({ invoices }: PaymentHistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return invoices;
    return invoices.filter(inv =>
      inv.patientName.toLowerCase().includes(q) ||
      inv.patientId.toLowerCase().includes(q) ||
      inv.invoiceId.toLowerCase().includes(q) ||
      inv.paymentMethod.toLowerCase().includes(q)
    );
  }, [invoices, searchQuery]);

  const formatCurrency = (val: number) => `₹${Math.round(val).toLocaleString('en-IN')}`;

  const paymentMethodIcon = (method: string) => {
    switch (method) {
      case 'cash': return <Coins className="w-3.5 h-3.5" />;
      case 'card': return <CreditCard className="w-3.5 h-3.5" />;
      case 'upi': return <Smartphone className="w-3.5 h-3.5" />;
      case 'netbanking': return <Globe className="w-3.5 h-3.5" />;
      default: return <CreditCard className="w-3.5 h-3.5" />;
    }
  };

  const paymentMethodColor = (method: string) => {
    switch (method) {
      case 'cash': return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'card': return 'text-blue-700 bg-blue-50 border-blue-200';
      case 'upi': return 'text-purple-700 bg-purple-50 border-purple-200';
      case 'netbanking': return 'text-teal-700 bg-teal-50 border-teal-200';
      default: return 'text-slate-700 bg-slate-50 border-slate-200';
    }
  };

  // Stats
  const totalRevenue = invoices.reduce((acc, inv) => acc + inv.amount, 0);
  const todayRevenue = invoices
    .filter(inv => inv.date === new Date().toISOString().split('T')[0])
    .reduce((acc, inv) => acc + inv.amount, 0);

  return (
    <div className="space-y-6 text-left font-sans animate-fade-in-up pb-10">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border-2 border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-teal-600 rounded-xl flex items-center justify-center shadow-md shadow-teal-600/25">
                <Receipt className="w-4.5 h-4.5 text-white" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-950 tracking-tight">Payment History</h2>
            </div>
            <p className="text-xs text-slate-700 font-medium pl-11.5">All checkout transactions with full receipt details.</p>
          </div>
          {/* Summary cards */}
          <div className="flex gap-3 flex-wrap">
            <div className="bg-slate-100 rounded-2xl px-4 py-3 border border-slate-300 text-center">
              <p className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">All Time Revenue</p>
              <p className="text-base font-extrabold text-slate-950 mt-0.5 tabular-nums">{formatCurrency(totalRevenue)}</p>
            </div>
            <div className="bg-teal-50 rounded-2xl px-4 py-3 border border-teal-300 text-center">
              <p className="text-[11px] font-extrabold text-teal-900 uppercase tracking-wider">Today's Revenue</p>
              <p className="text-base font-extrabold text-teal-950 mt-0.5 tabular-nums">{formatCurrency(todayRevenue)}</p>
            </div>
            <div className="bg-slate-100 rounded-2xl px-4 py-3 border border-slate-300 text-center">
              <p className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">Total Invoices</p>
              <p className="text-base font-extrabold text-slate-950 mt-0.5 tabular-nums">{invoices.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Master–Detail Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* LEFT - Transaction List */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col">
          {/* Search */}
          <div className="p-4 border-b border-slate-100">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
              <input
                type="text"
                placeholder="Search by name, ID or receipt..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all"
              />
            </div>
            <p className="text-[11px] text-slate-600 mt-2 font-medium">{filteredInvoices.length} transaction{filteredInvoices.length !== 1 ? 's' : ''} found</p>
          </div>

          {/* Scrollable List — 5 items visible at a time */}
          <div className="overflow-y-auto" style={{ maxHeight: '432px' }}>
            {filteredInvoices.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Receipt className="w-10 h-10 text-slate-200 mx-auto" />
                <p className="text-sm font-bold text-slate-700">No transactions found</p>
                <p className="text-xs text-slate-600">Completed checkouts will appear here.</p>
              </div>
            ) : (
              filteredInvoices.map((inv) => {
                const isSelected = selectedInvoice?.invoiceId === inv.invoiceId;
                return (
                  <button
                    key={inv.invoiceId}
                    type="button"
                    onClick={() => setSelectedInvoice(inv)}
                    className={`w-full text-left px-4 py-3.5 border-b border-slate-50 flex items-center gap-3 transition-all hover:bg-slate-50 group ${
                      isSelected ? 'bg-blue-50 border-l-4 border-l-blue-600' : 'border-l-4 border-l-transparent'
                    }`}
                    style={{ minHeight: '80px' }}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 border ${paymentMethodColor(inv.paymentMethod)}`}>
                      {paymentMethodIcon(inv.paymentMethod)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-extrabold text-slate-900 text-xs truncate">{inv.patientName}</p>
                        <p className="font-black text-blue-700 text-xs font-mono flex-shrink-0">{formatCurrency(inv.amount)}</p>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-[11px] text-slate-500 font-mono">{inv.invoiceId}</p>
                        <p className="text-[11px] text-slate-600">{inv.date}</p>
                      </div>
                      <p className="text-[11px] text-slate-600 font-mono mt-0.5">{inv.patientId}</p>
                    </div>
                    <ChevronRight className={`w-4 h-4 flex-shrink-0 transition-colors ${isSelected ? 'text-blue-600' : 'text-slate-300 group-hover:text-slate-500'}`} />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT - Invoice Detail */}
        <div className="lg:col-span-3">
          {!selectedInvoice ? (
            <div className="bg-white border border-slate-200 rounded-3xl h-full min-h-80 flex flex-col items-center justify-center text-center p-10 shadow-sm space-y-3">
              <div className="w-16 h-16 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-center">
                <Receipt className="w-8 h-8 text-slate-300" />
              </div>
              <p className="font-extrabold text-slate-700">Select a transaction</p>
              <p className="text-xs text-slate-600 max-w-xs">Click any item on the left to view the full invoice details and payment information.</p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
              {/* Professional Invoice */}
              <div className="text-xs text-slate-900">
                
                {/* Clinic Header */}
                <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white px-6 py-5 flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center border border-blue-400/20">
                        <Building2 className="w-4 h-4 text-blue-300" />
                      </div>
                      <div>
                        <p className="text-sm font-extrabold tracking-tight text-white leading-none">OCULARIS PRO</p>
                        <p className="text-[11px] text-blue-300 font-bold tracking-widest uppercase">Eye & Ophthalmic Clinic</p>
                      </div>
                    </div>
                    <div className="space-y-0.5 pt-2">
                      <p className="text-[11px] text-slate-600 flex items-center gap-1"><MapPin className="w-3 h-3" /> 12, Rajaji Nagar, Bangalore — 560 010</p>
                      <p className="text-[11px] text-slate-600 flex items-center gap-1"><Phone className="w-3 h-3" /> +91 80 4567 8900</p>
                      <p className="text-[11px] text-slate-600 flex items-center gap-1"><Mail className="w-3 h-3" /> billing@ocularispro.in</p>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-[11px] text-blue-300 font-bold uppercase tracking-widest">TAX INVOICE</p>
                    <p className="text-xl font-black font-mono text-white tracking-tight">{selectedInvoice.invoiceId}</p>
                    <p className="text-[11px] text-slate-600">
                      {new Date(selectedInvoice.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </p>
                    <div className="inline-flex items-center gap-1 bg-emerald-500/20 border border-emerald-400/30 rounded-lg px-2 py-0.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider">PAID</span>
                    </div>
                  </div>
                </div>

                {/* Patient & Payment Info */}
                <div className="grid grid-cols-2 gap-0 border-b border-slate-100">
                  <div className="p-4 border-r border-slate-100">
                    <p className="text-[11px] font-black text-slate-600 uppercase tracking-wider mb-2">Bill To</p>
                    <p className="font-extrabold text-slate-900 text-sm leading-tight">{selectedInvoice.patientName}</p>
                    <p className="text-[11px] font-mono text-blue-700 font-bold">{selectedInvoice.patientId}</p>
                    {selectedInvoice.patientPhone && <p className="text-[11px] text-slate-500 mt-0.5">{selectedInvoice.patientPhone}</p>}
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] font-black text-slate-600 uppercase tracking-wider mb-2">Payment Details</p>
                    <div className="space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-[11px] text-slate-500">Method</span>
                        <span className={`text-[11px] font-extrabold uppercase px-2 py-0.5 rounded border ${paymentMethodColor(selectedInvoice.paymentMethod)}`}>
                          {selectedInvoice.paymentMethod}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[11px] text-slate-500">Report Ref.</span>
                        <span className="text-[11px] font-mono font-bold text-slate-700">{selectedInvoice.reportId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[11px] text-slate-500">Status</span>
                        <span className="text-[11px] font-extrabold text-emerald-700">Cleared</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Line Items Table */}
                <div className="px-4 py-3">
                  <table className="w-full text-[11px]">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="text-left pb-2 text-[11px] font-black text-slate-600 uppercase tracking-wider">Description</th>
                        <th className="text-center pb-2 text-[11px] font-black text-slate-600 uppercase tracking-wider">Qty</th>
                        <th className="text-right pb-2 text-[11px] font-black text-slate-600 uppercase tracking-wider">Unit</th>
                        <th className="text-right pb-2 text-[11px] font-black text-slate-600 uppercase tracking-wider">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {selectedInvoice.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="py-2 font-semibold text-slate-800 pr-2">{item.name}</td>
                          <td className="py-2 text-center text-slate-600">{item.quantity}</td>
                          <td className="py-2 text-right font-mono text-slate-600">{formatCurrency(item.unitPrice)}</td>
                          <td className="py-2 text-right font-mono font-bold text-slate-900">{formatCurrency(item.total)}</td>
                        </tr>
                      ))}
                      {selectedInvoice.consultationFee > 0 && (
                        <tr>
                          <td className="py-2 font-semibold text-slate-800">Clinical Consultation Fee</td>
                          <td className="py-2 text-center text-slate-600">1</td>
                          <td className="py-2 text-right font-mono text-slate-600">{formatCurrency(selectedInvoice.consultationFee)}</td>
                          <td className="py-2 text-right font-mono font-bold text-slate-900">{formatCurrency(selectedInvoice.consultationFee)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="border-t border-slate-100 px-4 py-3 space-y-1.5">
                  <div className="flex justify-between items-center border-t-2 border-slate-900 pt-2">
                    <span className="font-extrabold text-slate-900">Total Paid</span>
                    <span className="text-base font-black font-mono text-blue-700">{formatCurrency(selectedInvoice.amount)}</span>
                  </div>
                </div>

                {/* Footer */}
                <div className="bg-slate-50 border-t border-slate-100 px-4 py-3 flex justify-between items-end">
                  <div>
                    <p className="text-[11px] text-slate-600 font-semibold">This is a computer-generated invoice.</p>
                    <p className="text-[11px] text-slate-600">No signature required.</p>
                  </div>
                  <p className="text-[11px] text-slate-500 italic text-right">Thank you for choosing Ocularis Pro.<br />Take care of your vision! 👁️</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
