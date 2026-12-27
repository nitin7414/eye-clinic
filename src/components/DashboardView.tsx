/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { Patient, InventoryItem, Appointment, ClinicalReport } from '../types';
import {
  Users, Calendar as CalendarIcon, Package, FileText,
  AlertTriangle, Check, X, ArrowRight, UserPlus, FilePlus,
  Sparkles, ShieldCheck, ShoppingCart, RefreshCw, Clock, Edit3, Trash2
} from 'lucide-react';

interface DashboardViewProps {
  patients: Patient[];
  inventory: InventoryItem[];
  appointments: Appointment[];
  reports: ClinicalReport[];
  onNavigateToTab: (tab: 'website' | 'dashboard' | 'patients' | 'inventory' | 'reports') => void;
  onUpdateAppointmentStatus: (id: string, status: Appointment['status']) => void;
  onQuickRestock: (id: string, quantity: number) => void;
  onStartReportForPatient: (patientId: string, appointmentId?: string) => void;
  onDeleteAppointment?: (id: string) => void;
  onUpdateAppointment?: (updatedApt: Appointment) => void;
}

export default function DashboardView({
  patients,
  inventory,
  appointments,
  reports,
  onNavigateToTab,
  onUpdateAppointmentStatus,
  onQuickRestock,
  onStartReportForPatient,
  onDeleteAppointment,
  onUpdateAppointment
}: DashboardViewProps) {
  const [restockAmount, setRestockAmount] = useState<{ [id: string]: number }>({});
  const [isEditingApt, setIsEditingApt] = useState(false);
  const [editAptData, setEditAptData] = useState({
    id: '',
    patientName: '',
    patientPhone: '',
    patientEmail: '',
    date: '',
    time: '',
    type: 'consultation' as Appointment['type'],
    status: 'scheduled' as Appointment['status'],
    notes: ''
  });

  const handleEditAptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAptData.patientName || !editAptData.patientPhone || !editAptData.date || !editAptData.time) return;

    if (onUpdateAppointment) {
      onUpdateAppointment({
        id: editAptData.id,
        patientName: editAptData.patientName,
        patientPhone: editAptData.patientPhone,
        patientEmail: editAptData.patientEmail,
        date: editAptData.date,
        time: editAptData.time,
        type: editAptData.type,
        status: editAptData.status,
        notes: editAptData.notes
      });
    }
    setIsEditingApt(false);
  };

  const systemToday = new Date().toISOString().split('T')[0];
  const hasRealTodayApts = appointments.some(apt => apt.date === systemToday);
  const todayStr = hasRealTodayApts ? systemToday : "2026-07-04";
  const formattedToday = new Date(`${todayStr}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Compute metrics
  const totalPatientsCount = patients.length;

  const todayAppointments = appointments.filter(apt => apt.date === todayStr);
  const scheduledTodayCount = todayAppointments.filter(apt => apt.status === 'scheduled').length;
  const completedTodayCount = todayAppointments.filter(apt => apt.status === 'completed').length;

  const lowStockItems = inventory.filter(item => item.stockCount <= item.minStockCount);
  const lowStockCount = lowStockItems.length;

  const totalReportsCount = reports.length;

  const handleRestockClick = (itemId: string) => {
    const qty = restockAmount[itemId] || 10;
    onQuickRestock(itemId, qty);
    setRestockAmount(prev => ({ ...prev, [itemId]: 10 })); // reset
  };

  const handleAmountChange = (itemId: string, val: string) => {
    const qty = parseInt(val) || 0;
    setRestockAmount(prev => ({ ...prev, [itemId]: qty }));
  };

  return (
    <div className="space-y-6 text-left font-sans">
      {/* Top Welcome Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 p-6 md:p-7 rounded-[24px] border border-slate-800 shadow-xl relative overflow-hidden">
        {/* Glow accent */}
        <div className="absolute -top-12 right-0 w-72 h-72 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-1.5 relative z-10">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Ophthalmic Admin Console</h2>
            <span className="px-3 py-1 bg-cyan-500/20 text-cyan-200 text-[11px] font-extrabold rounded-full uppercase tracking-wider flex items-center gap-1.5 border border-cyan-400/40 backdrop-blur-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
              Dr. Vance (MD)
            </span>
          </div>
          <p className="text-sm text-slate-200 font-medium">
            Clinical Summary for <span className="font-bold text-cyan-300">{formattedToday}</span>. Manage clinical lists, inventory, and prescriptions.
          </p>
        </div>

        {/* Quick Actions Panel */}
        <div className="flex flex-wrap gap-2.5 relative z-10">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onNavigateToTab('patients')}
            className="px-5 py-2.5 bg-blue-500 hover:bg-blue-400 text-white rounded-full text-xs font-extrabold transition-colors shadow-lg shadow-blue-950/50 flex items-center gap-2 cursor-pointer border border-blue-400/40"
          >
            <UserPlus className="w-4 h-4" />
            Register Patient
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onNavigateToTab('reports')}
            className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-full text-xs font-extrabold transition-colors shadow-lg shadow-emerald-950/40 flex items-center gap-2 cursor-pointer"
          >
            <FilePlus className="w-4 h-4" />
            New Clinical Report
          </motion.button>
        </div>
      </div>

      {/* Metrics Grid - Daylight-Crisp Cards with Vivid Top Accents */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.03 }}
          className="clinic-card p-5 rounded-2xl flex items-center gap-4 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-blue-600/25 group-hover:scale-105 transition-transform">
            <Users className="w-6 h-6" />
          </div>
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] text-slate-700 font-extrabold uppercase tracking-wider block">Total Patients</span>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-extrabold text-slate-950 tracking-tight tabular-nums">{totalPatientsCount}</h3>
              <span className="text-[11px] font-extrabold text-blue-900 bg-blue-100 border border-blue-300 px-2 py-0.5 rounded-md uppercase tracking-wider">Active</span>
            </div>
          </div>
        </motion.div>

        {/* Metric 2 */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.08 }}
          className="clinic-card p-5 rounded-2xl flex items-center gap-4 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center flex-shrink-0 shadow-md shadow-amber-500/25 group-hover:scale-105 transition-transform">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] text-slate-700 font-extrabold uppercase tracking-wider block">Today's Visits</span>
            <div className="flex items-baseline gap-2 flex-wrap">
              <h3 className="text-3xl font-extrabold text-slate-950 tracking-tight tabular-nums">{todayAppointments.length}</h3>
              <span className="text-[11px] font-extrabold text-amber-950 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                {scheduledTodayCount} wait • {completedTodayCount} done
              </span>
            </div>
          </div>
        </motion.div>

        {/* Metric 3 */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.13 }}
          className="clinic-card p-5 rounded-2xl flex items-center gap-4 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center flex-shrink-0 relative shadow-md shadow-rose-600/25 group-hover:scale-105 transition-transform">
            <Package className="w-6 h-6" />
            {lowStockCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-slate-950 text-white rounded-full text-[11px] font-extrabold flex items-center justify-center border-2 border-white">
                {lowStockCount}
              </span>
            )}
          </div>
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] text-slate-700 font-extrabold uppercase tracking-wider block">Low Stock Alerts</span>
            <div className="flex items-baseline gap-2 flex-wrap">
              <h3 className="text-3xl font-extrabold text-slate-950 tracking-tight tabular-nums">{lowStockCount}</h3>
              <span className="text-[11px] font-extrabold text-rose-900 bg-rose-100 border border-rose-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                Needs attention
              </span>
            </div>
          </div>
        </motion.div>

        {/* Metric 4 */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.18 }}
          className="clinic-card p-5 rounded-2xl flex items-center gap-4 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-violet-600/25 group-hover:scale-105 transition-transform">
            <FileText className="w-6 h-6" />
          </div>
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] text-slate-700 font-extrabold uppercase tracking-wider block">Clinical Reports</span>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-extrabold text-slate-950 tracking-tight tabular-nums">{totalReportsCount}</h3>
              <span className="text-[11px] font-extrabold text-violet-900 bg-violet-100 border border-violet-300 px-2 py-0.5 rounded-md uppercase tracking-wider">Prescribed</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Main Core Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Grid Area: Today's Appointments (8 columns on large screens) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border-2 border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-950 text-base">Today's Appointment Schedule</h3>
                <p className="text-[11px] text-slate-500">Manage arrivals, mark check-ups, and trigger clinical templates.</p>
              </div>
              <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[11px] font-bold rounded">
                {todayAppointments.length} Total
              </span>
            </div>

            <div className="max-h-[380px] overflow-y-auto custom-scrollbar divide-y divide-slate-100 pr-1">
              {todayAppointments.length === 0 ? (
                <div className="p-8 text-center text-slate-500 space-y-1">
                  <CalendarIcon className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">No appointments scheduled for today.</p>
                  <p className="text-[11px] text-slate-500">Use the clinical booking panel on the Patient Portal to create one.</p>
                </div>
              ) : (
                todayAppointments.map((apt) => {
                  const correspondingPatient = patients.find(p => p.name === apt.patientName);
                  return (
                    <div key={apt.id} className="p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                      {/* Appointment Time, Name, Reason */}
                      <div className="flex items-start gap-4">
                        <div className="w-16 py-2 bg-slate-100 text-slate-800 text-center rounded-xl flex-shrink-0 flex flex-col justify-center border border-slate-200/50">
                          <Clock className="w-3.5 h-3.5 mx-auto text-slate-500 mb-0.5" />
                          <span className="text-[11px] font-black">{apt.time.split(' ')[0]}</span>
                          <span className="text-[11px] font-bold text-slate-500 uppercase">{apt.time.split(' ')[1]}</span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-slate-800 text-sm">{apt.patientName}</h4>
                            <span className={`text-[11px] font-extrabold px-1.5 py-0.5 rounded border uppercase tracking-wider ${apt.type === 'surgery' ? 'bg-rose-50 text-rose-800 border-rose-200' :
                                apt.type === 'refraction' ? 'bg-blue-50 text-blue-800 border-blue-200' :
                                  apt.type === 'follow-up' ? 'bg-teal-50 text-teal-800 border-teal-200' :
                                    'bg-amber-50 text-amber-800 border-amber-200'
                              }`}>
                              {apt.type}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 font-medium">Phone: {apt.patientPhone}</p>
                          {apt.notes && (
                            <p className="text-[11px] text-slate-600 bg-slate-50/70 p-2 rounded-lg border border-slate-100 max-w-md">
                              <span className="font-bold text-slate-500">Note: </span>
                              {apt.notes}
                            </p>
                          )}
                        </div>
                      </div>                      {/* Action buttons based on status */}
                      <div className="flex items-center gap-2 self-end md:self-center">
                        {apt.status === 'scheduled' ? (
                          <>
                            <button
                              onClick={() => {
                                if (correspondingPatient) {
                                  onStartReportForPatient(correspondingPatient.id, apt.id);
                                } else {
                                  // Patient not registered yet - prompt navigation or create default patient
                                  onStartReportForPatient("NEW", apt.id);
                                }
                              }}
                              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full text-xs font-bold transition-all flex items-center gap-1 shadow-md shadow-blue-100 cursor-pointer"
                            >
                              <FilePlus className="w-3.5 h-3.5" />
                              Diagnose & Prescribe
                            </button>
                            <button
                              onClick={() => onUpdateAppointmentStatus(apt.id, 'cancelled')}
                              title="Cancel slot"
                              className="p-1.5 border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        ) : apt.status === 'completed' ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                            <Check className="w-3.5 h-3.5" />
                            Completed Visited
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-semibold bg-slate-100 px-2.5 py-1 rounded-full">
                            Cancelled
                          </span>
                        )}

                        {/* Always available Edit / Delete for appointments */}
                        <div className="flex items-center gap-1 ml-2">
                          <button
                            onClick={() => {
                              setEditAptData({
                                id: apt.id,
                                patientName: apt.patientName,
                                patientPhone: apt.patientPhone,
                                patientEmail: apt.patientEmail || '',
                                date: apt.date,
                                time: apt.time,
                                type: apt.type,
                                status: apt.status,
                                notes: apt.notes || ''
                              });
                              setIsEditingApt(true);
                            }}
                            title="Edit Appointment"
                            className="p-1.5 border border-slate-200 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (onDeleteAppointment) onDeleteAppointment(apt.id);
                            }}
                            title="Delete Appointment"
                            className="p-1.5 border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
        {/* Right Grid Area: Low Stock Warnings & Inventory Alerts (4 columns on large screens) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border-2 border-slate-200 rounded-2xl shadow-sm overflow-hidden text-left">
            <div className="px-5 py-4 bg-rose-50/70 border-b border-rose-200/70 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-950 text-base">Low Stock Inventory Alerts</h3>
                <p className="text-[11px] text-slate-700 font-medium">Immediate restock controls for critical items.</p>
              </div>
              <span className="w-6 h-6 rounded-full bg-rose-600 text-white text-xs font-extrabold flex items-center justify-center shadow-sm">
                {lowStockCount}
              </span>
            </div>

            <div className="max-h-[450px] overflow-y-auto custom-scrollbar divide-y divide-slate-100 p-2 pr-1">
              {lowStockItems.length === 0 ? (
                <div className="p-8 text-center text-slate-500 space-y-1">
                  <Check className="w-8 h-8 text-emerald-500 bg-emerald-50 rounded-full p-1.5 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">All inventory items are fully stocked!</p>
                  <p className="text-[11px] text-slate-500">No action required right now.</p>
                </div>
              ) : (
                lowStockItems.map((item) => {
                  const itemRestockVal = restockAmount[item.id] || 10;
                  return (
                    <div key={item.id} className="p-3 space-y-2 hover:bg-slate-50/60 rounded-xl transition-all">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="text-xs font-bold text-slate-800">{item.name}</h4>
                          <span className="text-[11px] font-semibold text-slate-500 uppercase">{item.category} • SKU: {item.sku}</span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-black text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">
                          <AlertTriangle className="w-3 h-3 text-rose-600" />
                          {item.stockCount} left
                        </span>
                      </div>

                      {/* Stock safety level bar */}
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-rose-600 h-1.5 rounded-full"
                          style={{ width: `${Math.min(100, (item.stockCount / item.minStockCount) * 100)}%` }}
                        ></div>
                      </div>

                      {/* Immediate restock panel */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-slate-500">Restock:</span>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={itemRestockVal}
                            onChange={(e) => handleAmountChange(item.id, e.target.value)}
                            className="w-12 text-center text-xs border border-slate-200 rounded p-0.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                        <button
                          onClick={() => handleRestockClick(item.id)}
                          className="px-2.5 py-1 bg-slate-800 text-white rounded text-[11px] font-bold hover:bg-slate-950 transition-colors flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Restock
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Link to inventory */}
            <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
              <button
                onClick={() => onNavigateToTab('inventory')}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
              >
                Go to Inventory Manager
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* EDIT APPOINTMENT MODAL OVERLAY */}
      {isEditingApt && typeof document !== 'undefined' && document.body && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm text-left">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl relative space-y-6 animate-scale-up">
            <button 
              type="button" 
              onClick={() => setIsEditingApt(false)}
              className="absolute top-4 right-4 p-2 text-slate-600 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-slate-950 tracking-tight">Edit Appointment Details</h3>
              <p className="text-xs text-slate-500">Modify patient name, date, slot time, status, and clinical notes.</p>
            </div>

            <form onSubmit={handleEditAptSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Patient Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={editAptData.patientName} 
                    onChange={e => setEditAptData({...editAptData, patientName: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Appt Date *</label>
                  <input 
                    type="date" 
                    required 
                    value={editAptData.date} 
                    onChange={e => setEditAptData({...editAptData, date: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Patient Email (Optional)</label>
                <input 
                  type="email" 
                  value={editAptData.patientEmail} 
                  onChange={e => setEditAptData({...editAptData, patientEmail: e.target.value})} 
                  className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Time Slot *</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="e.g. 09:30 AM" 
                    value={editAptData.time} 
                    onChange={e => setEditAptData({...editAptData, time: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Status *</label>
                  <select 
                    value={editAptData.status} 
                    onChange={e => setEditAptData({...editAptData, status: e.target.value as any})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Administrative Notes</label>
                <textarea 
                  rows={2} 
                  value={editAptData.notes} 
                  onChange={e => setEditAptData({...editAptData, notes: e.target.value})} 
                  className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button 
                  type="button" 
                  onClick={() => setIsEditingApt(false)} 
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-650 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-100 flex items-center justify-center cursor-pointer"
                >
                  Save Schedule Updates
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
