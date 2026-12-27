import React, { useState, useMemo } from 'react';
import { InventoryItem, Appointment, ClinicalReport } from '../types';
import { 
  TrendingUp, Package, Calendar, 
  Sparkles, AlertCircle, ShoppingBag, 
  Activity, Coins, Info, ArrowRight
} from 'lucide-react';

interface RevenueViewProps {
  inventory: InventoryItem[];
  appointments: Appointment[];
  reports: ClinicalReport[];
}

interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  patientName: string;
  category: 'medicines' | 'drops' | 'glasses' | 'service';
  itemName: string;
  quantity: number;
  revenue: number;
  cost: number;
  profit: number;
  description: string;
}

export default function RevenueView({ inventory, appointments, reports }: RevenueViewProps) {
  const [filterType, setFilterType] = useState<'weekly' | 'monthly' | 'all' | 'day'>('weekly');
  const [selectedDay, setSelectedDay] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  // Compile all historical transactions from reports and appointments
  const allTransactions = useMemo(() => {
    const transactions: Transaction[] = [];

    // Helper to find inventory item
    const findInventoryItem = (name: string) => {
      if (!name) return null;
      const lowerName = name.toLowerCase();
      return inventory.find(item => 
        item.name.toLowerCase().includes(lowerName) || 
        lowerName.includes(item.name.toLowerCase())
      ) || null;
    };

    // 1. Compile product sales from confirmed reports
    reports.forEach(report => {
      if (!report.isConfirmed) return;

      // A. Medicine prescriptions
      if (report.medicinePrescription) {
        report.medicinePrescription.forEach((med, idx) => {
          if (!med.name) return;
          const invItem = findInventoryItem(med.name);
          const qty = med.quantity || 1;
          const sellingPrice = invItem ? invItem.sellingPrice : 150;
          const unitPrice = invItem ? invItem.unitPrice : 50;

          transactions.push({
            id: `${report.id}-med-${idx}`,
            date: report.date,
            patientName: report.patientName,
            category: med.category || 'medicines',
            itemName: med.name,
            quantity: qty,
            revenue: sellingPrice * qty,
            cost: unitPrice * qty,
            profit: (sellingPrice - unitPrice) * qty,
            description: `Prescribed in Rx ${report.id}`
          });
        });
      }

      // B. Glasses prescriptions
      if (report.glassesPrescription) {
        const glassesItem = inventory.find(item => item.category === 'glasses') || {
          sellingPrice: 3500,
          unitPrice: 1200,
          name: 'Prescription Spectacles'
        };
        
        transactions.push({
          id: `${report.id}-glasses`,
          date: report.date,
          patientName: report.patientName,
          category: 'glasses',
          itemName: report.glassesPrescription.lensType 
            ? `Spectacles (${report.glassesPrescription.lensType})`
            : 'Prescription Spectacles',
          quantity: 1,
          revenue: glassesItem.sellingPrice,
          cost: glassesItem.unitPrice,
          profit: glassesItem.sellingPrice - glassesItem.unitPrice,
          description: `Dispensed in Rx ${report.id}`
        });
      }
    });

    // 2. Compile service sales from completed appointments
    appointments.forEach(apt => {
      if (apt.status !== 'completed') return;

      let revenue = 500;
      let cost = 0;
      let name = 'General Consultation';

      switch (apt.type) {
        case 'consultation':
          revenue = 500;
          cost = 0;
          name = 'Clinical Consultation';
          break;
        case 'follow-up':
          revenue = 250;
          cost = 0;
          name = 'Follow-up Evaluation';
          break;
        case 'refraction':
          revenue = 300;
          cost = 0;
          name = 'Refraction & Power Check';
          break;
        case 'surgery':
          revenue = 15000;
          cost = 3000;
          name = 'Ophthalmic Surgery';
          break;
      }

      transactions.push({
        id: `APT-${apt.id}`,
        date: apt.date,
        patientName: apt.patientName,
        category: 'service',
        itemName: name,
        quantity: 1,
        revenue,
        cost,
        profit: revenue - cost,
        description: `Service rendered`
      });
    });

    return transactions.sort((a, b) => b.date.localeCompare(a.date));
  }, [inventory, appointments, reports]);

  // Determine baseline date for relative filters (anchor to the latest transaction if system time differs)
  const anchorDateStr = useMemo(() => {
    if (allTransactions.length > 0) {
      return allTransactions[0].date;
    }
    return new Date().toISOString().split('T')[0];
  }, [allTransactions]);

  // Sync selected day to latest transaction day on initial load
  React.useEffect(() => {
    if (allTransactions.length > 0 && !allTransactions.some(t => t.date === selectedDay)) {
      setSelectedDay(anchorDateStr);
    }
  }, [anchorDateStr, allTransactions]);

  // Filtered transactions computed list
  const filteredTransactions = useMemo(() => {
    const anchorDate = new Date(anchorDateStr);
    if (isNaN(anchorDate.getTime())) return allTransactions;

    return allTransactions.filter(t => {
      if (filterType === 'all') return true;
      if (filterType === 'day') return t.date === selectedDay;

      const tDate = new Date(t.date);
      if (isNaN(tDate.getTime())) return false;

      const diffTime = anchorDate.getTime() - tDate.getTime();
      const diffDays = diffTime / (1000 * 60 * 60 * 24);

      if (filterType === 'weekly') {
        return diffDays >= 0 && diffDays < 7;
      }
      if (filterType === 'monthly') {
        return diffDays >= 0 && diffDays < 30;
      }
      return true;
    });
  }, [allTransactions, filterType, selectedDay, anchorDateStr]);

  // Aggregate totals
  const totals = useMemo(() => {
    let revenue = 0;
    let cost = 0;
    let profit = 0;
    let unitsSold = 0;

    filteredTransactions.forEach(t => {
      revenue += t.revenue;
      cost += t.cost;
      profit += t.profit;
      if (t.category !== 'service') {
        unitsSold += t.quantity;
      }
    });

    return { revenue, cost, profit, unitsSold };
  }, [filteredTransactions]);

  // Current stock valuation metrics
  const stockValuation = useMemo(() => {
    let costValue = 0;
    let retailValue = 0;
    let totalItems = 0;
    let lowStockCount = 0;

    inventory.forEach(item => {
      costValue += item.stockCount * item.unitPrice;
      retailValue += item.stockCount * item.sellingPrice;
      totalItems += item.stockCount;
      if (item.stockCount <= item.minStockCount) {
        lowStockCount += 1;
      }
    });

    return { costValue, retailValue, totalItems, lowStockCount };
  }, [inventory]);

  // Sales category stats
  const categoryStats = useMemo(() => {
    const stats: Record<string, { revenue: number; profit: number; count: number }> = {
      glasses: { revenue: 0, profit: 0, count: 0 },
      medicines: { revenue: 0, profit: 0, count: 0 },
      drops: { revenue: 0, profit: 0, count: 0 },
      service: { revenue: 0, profit: 0, count: 0 }
    };

    filteredTransactions.forEach(t => {
      const cat = t.category;
      if (stats[cat]) {
        stats[cat].revenue += t.revenue;
        stats[cat].profit += t.profit;
        stats[cat].count += t.quantity;
      }
    });

    return Object.entries(stats).map(([key, data]) => {
      let label = 'Other';
      if (key === 'glasses') label = 'Optical Dispensing';
      else if (key === 'medicines') label = 'Pharmaceuticals (Meds)';
      else if (key === 'drops') label = 'Ophthalmic Drops';
      else if (key === 'service') label = 'Clinical Service Fees';

      return {
        key,
        label,
        revenue: data.revenue,
        profit: data.profit,
        count: data.count,
        margin: data.revenue > 0 ? Math.round((data.profit / data.revenue) * 100) : 0
      };
    }).sort((a, b) => b.revenue - a.revenue);
  }, [filteredTransactions]);

  // Dynamic Analysis insights list
  const insights = useMemo(() => {
    const list: string[] = [];
    if (filteredTransactions.length === 0) {
      list.push("No transaction activity recorded for this period.");
      return list;
    }

    const topCategory = categoryStats[0];
    if (topCategory && topCategory.revenue > 0) {
      const share = totals.revenue > 0 ? Math.round((topCategory.revenue / totals.revenue) * 100) : 0;
      list.push(`🏆 **${topCategory.label}** is the primary revenue driver, contributing **₹${topCategory.revenue.toLocaleString()}** (${share}% of total revenue) with a **${topCategory.margin}%** profit margin.`);
    }

    const services = categoryStats.find(s => s.key === 'service');
    if (services && services.revenue > 0) {
      list.push(`⚡ **Clinical consultations & surgeries** generated **₹${services.revenue.toLocaleString()}** in pure service revenue, operating at a **100% margin** (excluding baseline clinic consumables).`);
    }

    const productRevs: Record<string, number> = {};
    filteredTransactions.forEach(t => {
      productRevs[t.itemName] = (productRevs[t.itemName] || 0) + t.revenue;
    });
    const topProduct = Object.entries(productRevs).sort((a, b) => b[1] - a[1])[0];
    if (topProduct && topProduct[1] > 0) {
      list.push(`💎 **Top Grossing Product/Service**: "${topProduct[0]}" generated **₹${topProduct[1].toLocaleString()}** in total sales during this period.`);
    }

    const avgTicket = Math.round(totals.revenue / filteredTransactions.length);
    list.push(`🎟️ **Average Billing Size**: The average revenue per invoice/interaction is **₹${avgTicket.toLocaleString()}**.`);

    if (stockValuation.lowStockCount > 0) {
      let lockedPotential = 0;
      inventory.forEach(item => {
        if (item.stockCount <= item.minStockCount) {
          lockedPotential += (item.minStockCount - item.stockCount) * (item.sellingPrice - item.unitPrice);
        }
      });
      list.push(`⚠️ **Restock Opportunity**: **${stockValuation.lowStockCount} items** are currently below their minimum thresholds. Replenishing stock to minimum safety levels could unlock an estimated **₹${Math.round(lockedPotential).toLocaleString()}** in potential retail profit.`);
    }

    return list;
  }, [filteredTransactions, categoryStats, totals, stockValuation, inventory]);

  const formatCurrency = (val: number) => {
    return `₹${Math.round(val).toLocaleString()}`;
  };

  const getFilterBadgeLabel = () => {
    if (filterType === 'weekly') return `Weekly (Last 7 Days from ${anchorDateStr})`;
    if (filterType === 'monthly') return `Monthly (Last 30 Days from ${anchorDateStr})`;
    if (filterType === 'all') return 'All Time Record';
    return `Single Day: ${selectedDay}`;
  };

  return (
    <div className="space-y-6 text-left font-sans animate-fade-in-up pb-10">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border-2 border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 text-amber-950 rounded-full text-[11px] font-extrabold uppercase tracking-wider mb-2 border border-amber-300">
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            Financial Intelligence
          </div>
          <h2 className="text-2xl font-extrabold text-slate-950 tracking-tight">Ocularis Revenue & Sales Control</h2>
          <p className="text-xs text-slate-700 font-medium max-w-xl mt-0.5">
            Audit clinical fees, optical prescriptions dispensing sales, and active pharmaceutical ledger values.
          </p>
        </div>

        <div className="self-start md:self-center bg-emerald-50 border-2 border-emerald-200 rounded-2xl px-4 py-2.5 text-right relative z-10">
          <span className="text-[11px] text-emerald-900 font-bold uppercase block tracking-wider">Sync Status</span>
          <span className="text-xs text-emerald-800 font-extrabold flex items-center gap-1.5 justify-end">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-ring" />
            Live Ledger Sync
          </span>
        </div>
      </div>

      {/* FILTER BAR CONTROLS */}
      <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-700 font-bold uppercase tracking-wider mr-2 hidden sm:inline-block">Period:</span>
          {(['weekly', 'monthly', 'all', 'day'] as const).map(type => {
            const isActive = filterType === type;
            let label = '';
            if (type === 'weekly') label = 'Weekly';
            else if (type === 'monthly') label = 'Monthly';
            else if (type === 'all') label = 'All-Time';
            else label = 'Select Day';

            return (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isActive 
                    ? 'bg-slate-950 text-white shadow-sm border border-slate-950' 
                    : 'bg-slate-100 text-slate-700 hover:text-slate-950 hover:bg-slate-200 border border-slate-300'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {filterType === 'day' ? (
            <div className="flex items-center gap-2 w-full animate-fade-in">
              <span className="text-xs text-slate-600 font-bold uppercase tracking-wider whitespace-nowrap">Pick Date:</span>
              <input
                type="date"
                value={selectedDay}
                onChange={e => setSelectedDay(e.target.value)}
                className="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white transition-all w-full md:w-auto"
              />
            </div>
          ) : (
            <div className="text-right">
              <span className="text-[11px] text-slate-600 font-bold uppercase block tracking-wider">Filtered View</span>
              <span className="text-xs text-slate-700 font-extrabold">{getFilterBadgeLabel()}</span>
            </div>
          )}
        </div>
      </div>

      {/* CORE FINANCIAL CARDS GRID */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* REVENUE CARD */}
        <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 text-white p-5 rounded-3xl shadow-md shadow-blue-500/10 relative overflow-hidden flex flex-col justify-between h-36 animate-scale-up">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-widest font-extrabold text-blue-100">Period Revenue</span>
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-blue-100" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-black tracking-tight">{formatCurrency(totals.revenue)}</h3>
            <p className="text-[11px] text-blue-100 font-semibold mt-1">
              {filteredTransactions.length} interactions/sales
            </p>
          </div>
        </div>

        {/* COST OF GOODS SOLD (COGS) CARD */}
        <div className="bg-gradient-to-tr from-amber-500 to-orange-500 text-white p-5 rounded-3xl shadow-md shadow-orange-500/10 relative overflow-hidden flex flex-col justify-between h-36 animate-scale-up">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-widest font-extrabold text-amber-100">Stock & Consumable COGS</span>
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-amber-100" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-black tracking-tight">{formatCurrency(totals.cost)}</h3>
            <p className="text-[11px] text-amber-100 font-semibold mt-1">
              Markup margin: {totals.revenue > 0 ? Math.round(((totals.revenue - totals.cost) / totals.revenue) * 100) : 0}%
            </p>
          </div>
        </div>

        {/* NET PROFIT CARD */}
        <div className="bg-gradient-to-tr from-emerald-600 to-teal-600 text-white p-5 rounded-3xl shadow-md shadow-emerald-500/10 relative overflow-hidden flex flex-col justify-between h-36 animate-scale-up">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-widest font-extrabold text-emerald-100">Net Profit</span>
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <Coins className="w-4 h-4 text-emerald-100" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-black tracking-tight">{formatCurrency(totals.profit)}</h3>
            <p className="text-[11px] text-emerald-100 font-semibold mt-1">
              Net margin: {totals.revenue > 0 ? Math.round((totals.profit / totals.revenue) * 100) : 0}%
            </p>
          </div>
        </div>

        {/* STOCK ASSET VALUE CARD */}
        <div className="bg-gradient-to-tr from-slate-800 to-slate-900 text-white p-5 rounded-3xl shadow-md shadow-slate-900/10 relative overflow-hidden flex flex-col justify-between h-36 animate-scale-up">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-widest font-extrabold text-slate-300">Stock Asset Valuation</span>
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <Package className="w-4 h-4 text-slate-300" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-black tracking-tight">{formatCurrency(stockValuation.costValue)}</h3>
            <p className="text-[11px] text-slate-300 font-semibold mt-1">
              Retail: {formatCurrency(stockValuation.retailValue)} • {stockValuation.totalItems} items
            </p>
          </div>
        </div>
      </div>

      {/* ANALYTICAL MIX AND INSIGHTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* SALES MIX BREAKDOWN COLUMN */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
                <Activity className="w-4.5 h-4.5 text-blue-600" />
                Sales & Service Revenue Mix
              </h3>
              <p className="text-[11px] text-slate-600 font-medium">Categorized breakdown of fees and sales volume.</p>
            </div>

            <div className="space-y-4 pt-1">
              {categoryStats.map(stat => {
                const sharePercent = totals.revenue > 0 ? Math.round((stat.revenue / totals.revenue) * 100) : 0;
                let barColor = 'bg-blue-600';
                if (stat.key === 'glasses') barColor = 'bg-indigo-600';
                else if (stat.key === 'drops') barColor = 'bg-amber-500';
                else if (stat.key === 'service') barColor = 'bg-emerald-600';

                return (
                  <div key={stat.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">{stat.label}</span>
                      <span className="font-mono text-slate-900 font-bold">
                        {formatCurrency(stat.revenue)} 
                        <span className="text-[11px] text-slate-600 font-medium ml-1">({sharePercent}%)</span>
                      </span>
                    </div>
                    
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${barColor} rounded-full transition-all duration-500`}
                        style={{ width: `${sharePercent}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {stat.key === 'service' ? 'Consultations/Surgeries' : `Prescribed: ${stat.count} units`}
                      </span>
                      <span className="font-medium text-slate-650">
                        Profit: {formatCurrency(stat.profit)} ({stat.margin}% margin)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* CLINICAL FINANCIAL HEALTH INSIGHTS COLUMN */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
                <Info className="w-4.5 h-4.5 text-indigo-600" />
                Clinic Financial Health Insights
              </h3>
              <p className="text-[11px] text-slate-600 font-medium">Textual intelligence analysis compiled from active logs.</p>
            </div>

            <div className="space-y-3.5 pt-1">
              {insights.map((insight, idx) => {
                const parts = insight.split(/\*\*(.*?)\*\*/g);
                return (
                  <div key={idx} className="flex gap-2.5 items-start bg-slate-50/50 hover:bg-slate-50 border border-slate-100 rounded-2xl p-3.5 transition-colors text-xs text-slate-650 leading-relaxed font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 mt-2" />
                    <p className="flex-1">
                      {parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-extrabold text-slate-900">{part}</strong> : part)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-[11px] text-slate-600 font-semibold uppercase tracking-wider">
            <span>Data Analysis Base: {allTransactions.length} events</span>
            <span className="flex items-center gap-1 text-blue-600">
              Ocularis Ledger Engine
              <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </div>

      {/* DETAILED TRANSACTIONS LEDGER LIST */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
              <Calendar className="w-4.5 h-4.5 text-blue-600" />
              Itemized Sales & Services Ledger
            </h3>
            <p className="text-[11px] text-slate-600 font-medium">Historical register of pharmacy disbursements and consult collection records.</p>
          </div>
          <span className="text-[11px] font-bold bg-slate-100 text-slate-600 px-3 py-1 rounded-full border border-slate-200">
            Showing {filteredTransactions.length} of {allTransactions.length} logs
          </span>
        </div>

        <div className="border border-slate-150 rounded-2xl overflow-hidden overflow-x-auto custom-scrollbar text-xs">
          <table className="w-full text-left border-collapse min-w-[700px] lg:min-w-0">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-150 font-bold text-slate-600">
                <th className="p-3.5">Tx Date</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Item/Service Details</th>
                <th className="p-3.5">Recipient Patient</th>
                <th className="p-3.5 text-center">Qty</th>
                <th className="p-3.5 text-right">Revenue</th>
                <th className="p-3.5 text-right">Cost</th>
                <th className="p-3.5 text-right">Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-600 space-y-1 bg-slate-50/20">
                    <AlertCircle className="w-8 h-8 text-slate-200 mx-auto" />
                    <p className="font-bold text-slate-600">No transactions match your search</p>
                    <p className="text-[11px]">Try expanding your range filter or pick another day.</p>
                  </td>
                </tr>
              ) : (
                filteredTransactions.map(t => {
                  let badgeStyles = 'bg-blue-50 text-blue-700 border-blue-100';
                  let label = 'Meds';
                  if (t.category === 'glasses') {
                    badgeStyles = 'bg-indigo-50 text-indigo-700 border-indigo-100';
                    label = 'Glasses';
                  } else if (t.category === 'drops') {
                    badgeStyles = 'bg-amber-50 text-amber-700 border-amber-100';
                    label = 'Drops';
                  } else if (t.category === 'service') {
                    badgeStyles = 'bg-emerald-50 text-emerald-700 border-emerald-100';
                    label = 'Service';
                  }

                  return (
                    <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-3.5 font-semibold whitespace-nowrap text-slate-500">{t.date}</td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 text-[11px] font-extrabold uppercase rounded border ${badgeStyles}`}>
                          {label}
                        </span>
                      </td>
                      <td className="p-3.5 font-bold text-slate-900">
                        {t.itemName}
                        <span className="block text-[11px] text-slate-450 font-medium mt-0.5">{t.description}</span>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-805">{t.patientName}</td>
                      <td className="p-3.5 text-center font-mono font-bold text-slate-500">{t.quantity}</td>
                      <td className="p-3.5 text-right font-bold text-slate-900">{formatCurrency(t.revenue)}</td>
                      <td className="p-3.5 text-right font-mono text-slate-600">{formatCurrency(t.cost)}</td>
                      <td className={`p-3.5 text-right font-extrabold ${t.profit > 0 ? 'text-emerald-700' : 'text-slate-700'}`}>
                        {formatCurrency(t.profit)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile layout */}
        <div className="space-y-3 md:hidden">
          <div className="border-t border-slate-100 pt-3">
            <span className="text-[11px] text-slate-600 font-bold uppercase tracking-wider">Mobile Card Overview</span>
          </div>
          {filteredTransactions.slice(0, 10).map(t => (
            <div key={t.id} className="bg-slate-50/50 rounded-2xl p-4 border border-slate-150 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-600 font-bold">{t.date}</span>
                <span className={`px-2 py-0.5 text-[11px] font-extrabold uppercase rounded border ${
                  t.category === 'glasses' ? 'bg-indigo-50 text-indigo-700 border-indigo-100' :
                  t.category === 'drops' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                  t.category === 'service' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                  'bg-blue-50 text-blue-700 border-blue-100'
                }`}>
                  {t.category === 'glasses' ? 'Glasses' : t.category === 'drops' ? 'Drops' : t.category === 'service' ? 'Service' : 'Meds'}
                </span>
              </div>
              <div>
                <h4 className="font-bold text-slate-900">{t.itemName}</h4>
                <p className="text-[11px] text-slate-600 mt-0.5">For {t.patientName} • {t.description}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                <div className="flex items-center gap-3">
                  <div>
                    <span className="text-[11px] text-slate-600 block font-semibold uppercase">Qty</span>
                    <span className="font-bold">{t.quantity}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-600 block font-semibold uppercase">Rev</span>
                    <span className="font-bold">{formatCurrency(t.revenue)}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-600 block font-semibold uppercase">Net Profit</span>
                  <span className="font-extrabold text-emerald-700">{formatCurrency(t.profit)}</span>
                </div>
              </div>
            </div>
          ))}
          {filteredTransactions.length > 10 && (
            <p className="text-center text-[11px] text-slate-600 py-1 font-semibold">
              + {filteredTransactions.length - 10} more transactions. Rotate device or use desktop for the full table view.
            </p>
          )}
        </div>
      </div>
      
    </div>
  );
}
