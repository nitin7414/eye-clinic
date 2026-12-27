/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Patient, InventoryItem, Appointment, ClinicalReport, Invoice } from './types';
import DashboardView from './components/DashboardView';
import PatientManager from './components/PatientManager';
import InventoryManager from './components/InventoryManager';
import ReportGenerator from './components/ReportGenerator';
import RevenueView from './components/RevenueView';
import CheckoutView from './components/CheckoutView';
import PaymentHistoryView from './components/PaymentHistoryView';
import WebsiteView from './components/WebsiteView';
import { ToastContainer, ToastItem, ConfirmDialog } from './components/ui/Feedback';
import { 
  LayoutDashboard, Users, Package, FileText, Globe, 
  Key, AlertCircle, Sparkles, LogOut, Eye, EyeOff,
  CreditCard, Receipt, IndianRupee, ShieldCheck, Stethoscope
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../convex/_generated/api';

export default function App() {
  
  
  // Admin selected tab
  const [adminTab, setAdminTab] = useState<'dashboard' | 'patients' | 'inventory' | 'reports' | 'revenue' | 'checkout' | 'payments'>('dashboard');

  // Authentication State
  const [token, setToken] = useState<string | null>(localStorage.getItem('ocularis_admin_jwt'));
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Prepopulated patient context for start diagnostics flow
  const [prepopulatedPatientId, setPrepopulatedPatientId] = useState<string | null>(null);

  // Public patient website preview toggle
  const [showPublicWebsite, setShowPublicWebsite] = useState(false);

  // Global Toast & Confirmation Dialog state
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => void;
  }>({ open: false, title: '', message: '', onConfirm: () => {} });

  const pushToast = (title: string, description?: string, variant: ToastItem['variant'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev, { id, title, description, variant }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const askConfirm = (title: string, message: string, confirmLabel: string, action: () => void) => {
    setConfirmState({
      open: true,
      title,
      message,
      confirmLabel,
      onConfirm: () => {
        setConfirmState(prev => ({ ...prev, open: false }));
        action();
      },
    });
  };

  // Convex Database Queries
  const dbPatients = useQuery(api.patients.get, token ? { token } : "skip");
  const dbInventory = useQuery(api.inventory.get, token ? { token } : "skip");
  const dbAppointments = useQuery(api.appointments.get, token ? { token } : "skip");
  const dbReports = useQuery(api.reports.get, token ? { token } : "skip");
  const dbInvoices = useQuery(api.invoices.get, token ? { token } : "skip");

  // Local defaults while loading
  const patients = dbPatients || [];
  const inventory = dbInventory || [];
  const appointments = dbAppointments || [];
  const reports = dbReports || [];
  const invoices = (dbInvoices || []) as Invoice[];

  // Convex Mutations
  const loginMutation = useMutation(api.auth.login);
  const seedMutation = useMutation(api.seed.run);
  const addPatientMutation = useMutation(api.patients.add);
  const deletePatientMutation = useMutation(api.patients.remove);
  const updatePatientMutation = useMutation(api.patients.update);
  const addItemMutation = useMutation(api.inventory.add);
  const deleteItemMutation = useMutation(api.inventory.remove);
  const updateItemMutation = useMutation(api.inventory.update);
  const updateStockMutation = useMutation(api.inventory.updateStock);
  const quickRestockMutation = useMutation(api.inventory.quickRestock);
  const bookAppointmentMutation = useMutation(api.appointments.book);
  const updateAppointmentStatusMutation = useMutation(api.appointments.updateStatus);
  const deleteAppointmentMutation = useMutation(api.appointments.remove);
  const updateAppointmentMutation = useMutation(api.appointments.update);
  const addReportMutation = useMutation(api.reports.add);
  const updateReportMutation = useMutation(api.reports.update);
  const deleteReportMutation = useMutation(api.reports.remove);
  const confirmReportMutation = useMutation(api.reports.confirm);
  const setNeedRevisionMutation = useMutation(api.reports.setNeedRevision);
  const addInvoiceMutation = useMutation(api.invoices.add);

  const handleSetNeedRevision = async (reportId: string, patientId: string, needRevision: boolean) => {
    if (!token) return;
    try {
      await setNeedRevisionMutation({ token, id: reportId, patientId, needRevision });
      pushToast('Report returned for revision', `Prescription ${reportId} flagged for doctor review.`, 'info');
    } catch (err: any) {
      console.error("Failed to update report revision status:", err);
      pushToast('Update failed', err.message, 'error');
    }
  };

  

  // Login handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    await performLogin(password);
  };

  const performLogin = async (pwd: string) => {
    setLoginError('');
    setIsLoggingIn(true);
    try {
      const result = await loginMutation({ password: pwd });
      localStorage.setItem('ocularis_admin_jwt', result.token);
      setToken(result.token);
      setPassword('');
      setShowPublicWebsite(false);
      
      // Auto seed database if empty
      await seedMutation();
    } catch (err: any) {
      setLoginError(err.message || 'Incorrect password.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem('ocularis_admin_jwt');
    setToken(null);
  };

  // 1. Patient actions
  const handleAddPatient = async (newPatData: Omit<Patient, 'id' | 'reports'>) => {
    if (!token) return;
    try {
      const result = await addPatientMutation({ token, ...newPatData });
      pushToast('Patient registered', `${newPatData.name} added to directory.`, 'success');
      return result;
    } catch (err: any) {
      console.error("Failed to add patient:", err);
      pushToast('Failed to add patient', err.message, 'error');
      throw err;
    }
  };

  // 2. Inventory actions
  const handleAddItem = async (newItemData: Omit<InventoryItem, 'id'>) => {
    if (!token) return;
    const newId = `INV-${newItemData.category[0].toUpperCase()}${Math.floor(100 + Math.random() * 900)}`;
    const newItem = {
      ...newItemData,
      id: newId
    };
    try {
      await addItemMutation({ token, ...newItem });
      pushToast('Inventory item added', `${newItemData.name} added to ledger.`, 'success');
    } catch (err: any) {
      console.error("Failed to add inventory item:", err);
      pushToast('Failed to add item', err.message, 'error');
    }
  };

  const handleUpdateStock = async (id: string, newCount: number) => {
    if (!token) return;
    try {
      await updateStockMutation({
        token,
        id,
        newCount: Math.max(0, newCount),
        lastRestocked: new Date().toISOString().split('T')[0]
      });
    } catch (err: any) {
      console.error("Failed to update stock:", err);
    }
  };

  const handleQuickRestock = async (id: string, amount: number) => {
    if (!token) return;
    try {
      await quickRestockMutation({
        token,
        id,
        amount,
        lastRestocked: new Date().toISOString().split('T')[0]
      });
    } catch (err: any) {
      console.error("Failed to quick restock:", err);
    }
  };

  // 3. Appointment booking
  const handleBookAppointment = async (newAptData: Omit<Appointment, 'id' | 'status'>) => {
    const newId = `APT-${Math.floor(100 + Math.random() * 900)}`;
    try {
      const result = await bookAppointmentMutation({
        ...newAptData,
        id: newId
      });
      return result;
    } catch (err: any) {
      console.error("Failed to book appointment:", err);
      pushToast('Booking failed', 'Could not book appointment. Please try again.', 'error');
      throw err;
    }
  };

  const handleUpdateAppointmentStatus = async (id: string, status: Appointment['status']) => {
    if (!token) return;
    try {
      await updateAppointmentStatusMutation({ token, id, status });
      pushToast('Appointment updated', `Status changed to ${status}.`, 'success');
    } catch (err: any) {
      console.error("Failed to update appointment status:", err);
      pushToast('Update failed', err.message, 'error');
    }
  };

  // 4. Clinical Report actions
  const handleSaveReport = async (newReport: ClinicalReport) => {
    if (!token) return;
    try {
      await addReportMutation({ token, ...newReport });
      pushToast('Clinical report saved', `Report ${newReport.id} saved for ${newReport.patientName}.`, 'success');
    } catch (err: any) {
      console.error("Failed to save report:", err);
      pushToast('Failed to save report', err.message, 'error');
    }
  };

  const handleUpdateReport = async (updatedReport: ClinicalReport) => {
    if (!token) return;
    try {
      await updateReportMutation({ token, ...updatedReport });
      pushToast('Clinical report updated', `Report ${updatedReport.id} updated.`, 'success');
    } catch (err: any) {
      console.error("Failed to update report:", err);
      pushToast('Failed to update report', err.message, 'error');
    }
  };

  const handleDeletePatient = (id: string) => {
    if (!token) return;
    askConfirm(
      'Delete patient record?',
      'This will permanently remove the patient and all their clinical reports. This action cannot be undone.',
      'Delete Patient',
      async () => {
        try {
          await deletePatientMutation({ token, id });
          pushToast('Patient deleted', `Patient ${id} removed from directory.`, 'success');
        } catch (err: any) {
          console.error("Failed to delete patient:", err);
          pushToast('Delete failed', err.message, 'error');
        }
      }
    );
  };

  const handleUpdatePatient = async (updatedPat: Patient) => {
    if (!token) return;
    try {
      await updatePatientMutation({ token, ...updatedPat });
      pushToast('Patient updated', `${updatedPat.name}'s profile was updated.`, 'success');
    } catch (err: any) {
      console.error("Failed to update patient:", err);
      pushToast('Update failed', err.message, 'error');
    }
  };

  const handleDeleteItem = (id: string) => {
    if (!token) return;
    askConfirm(
      'Delete inventory item?',
      'Remove this product from the active clinic inventory ledger?',
      'Delete Item',
      async () => {
        try {
          await deleteItemMutation({ token, id });
          pushToast('Item deleted', `Inventory item ${id} removed.`, 'success');
        } catch (err: any) {
          console.error("Failed to delete inventory item:", err);
          pushToast('Delete failed', err.message, 'error');
        }
      }
    );
  };

  const handleUpdateItem = async (updatedItem: InventoryItem) => {
    if (!token) return;
    try {
      await updateItemMutation({ token, ...updatedItem });
      pushToast('Inventory updated', `${updatedItem.name} saved.`, 'success');
    } catch (err: any) {
      console.error("Failed to update inventory item:", err);
      pushToast('Update failed', err.message, 'error');
    }
  };

  const handleDeleteAppointment = (id: string) => {
    if (!token) return;
    askConfirm(
      'Delete appointment?',
      'Are you sure you want to remove this scheduled appointment?',
      'Delete Appointment',
      async () => {
        try {
          await deleteAppointmentMutation({ token, id });
          pushToast('Appointment removed', `Slot ${id} deleted.`, 'success');
        } catch (err: any) {
          console.error("Failed to delete appointment:", err);
          pushToast('Delete failed', err.message, 'error');
        }
      }
    );
  };

  const handleUpdateAppointment = async (updatedApt: Appointment) => {
    if (!token) return;
    try {
      await updateAppointmentMutation({ token, ...updatedApt });
      pushToast('Appointment updated', `Updated slot for ${updatedApt.patientName}.`, 'success');
    } catch (err: any) {
      console.error("Failed to update appointment:", err);
      pushToast('Update failed', err.message, 'error');
    }
  };

  const handleDeleteReport = (id: string) => {
    if (!token) return;
    askConfirm(
      'Delete clinical report?',
      'Delete this clinical report? Any deducted inventory quantities will be restored.',
      'Delete Report',
      async () => {
        try {
          await deleteReportMutation({ token, id });
          pushToast('Report deleted', `Clinical report ${id} removed.`, 'success');
        } catch (err: any) {
          console.error("Failed to delete report:", err);
          pushToast('Delete failed', err.message, 'error');
        }
      }
    );
  };

  const handleConfirmReport = async (id: string) => {
    if (!token) return;
    try {
      await confirmReportMutation({ token, id });
    } catch (err: any) {
      console.error("Failed to confirm report:", err);
      pushToast('Confirmation failed', err.message, 'error');
      throw err;
    }
  };

  const handleAddInvoice = async (args: {
    patientId: string; patientName: string; patientPhone?: string;
    reportId: string; date: string; amount: number; paymentMethod: string;
    items: { name: string; quantity: number; unitPrice: number; total: number }[];
    consultationFee: number;
  }): Promise<string> => {
    if (!token) throw new Error('Not authenticated');
    try {
      const invoiceId = await addInvoiceMutation({ token, ...args });
      return invoiceId as string;
    } catch (err: any) {
      console.error("Failed to add invoice:", err);
      throw err;
    }
  };

  // Trigger diagnostic start from Dashboard calendar
  const handleStartReportForPatient = (patientId: string, appointmentId?: string) => {
    let targetId = patientId;

    if (patientId === "NEW" && appointmentId) {
      const apt = appointments.find(a => a.id === appointmentId);
      if (apt) {
        const match = patients.find(p => p.name.toLowerCase() === apt.patientName.toLowerCase());
        if (match) {
          targetId = match.id;
        }
      }
    }

    setPrepopulatedPatientId(targetId);
    setAdminTab('reports');
  };

  return (
    <div className="bg-slate-50 min-h-screen lg:h-screen lg:overflow-hidden text-slate-800 flex flex-col font-sans">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState(prev => ({ ...prev, open: false }))}
      />
      
      {/* CORE DISPLAY PORT */}
      {showPublicWebsite ? (
        <div className="flex-1 overflow-y-auto relative">
          <button
            type="button"
            onClick={() => setShowPublicWebsite(false)}
            className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-slate-900/90 hover:bg-slate-800 text-white rounded-full text-xs font-bold shadow-lg backdrop-blur-md border border-white/15 flex items-center gap-2 cursor-pointer transition-all"
          >
            <Key className="w-3.5 h-3.5 text-blue-400" />
            Staff Portal
          </button>
          <WebsiteView
            onBookAppointment={handleBookAppointment}
            appointments={appointments}
            onEnterAdmin={() => setShowPublicWebsite(false)}
          />
        </div>
      ) : !token ? (
        /* LIGHT & GRADIENT SPLIT ADMIN LOGIN SCREEN */
        <div className="flex-1 flex flex-col md:flex-row min-h-screen bg-gradient-to-tr from-slate-50 via-blue-50/50 to-indigo-50/60 overflow-hidden">
          
          {/* LEFT HALF - CLINIC WALLPAPER */}
          <div className="hidden md:flex md:w-1/2 relative overflow-hidden bg-slate-900">
            {/* The HD Wallpaper */}
            <img 
              src="/clinic_wallpaper.png" 
              alt="Ocularis Clinic" 
              className="absolute inset-0 w-full h-full object-cover opacity-75"
            />
            {/* Elegant light-gradient overlay to make it look premium and glassmorphic */}
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-600/30 via-transparent to-indigo-600/30 mix-blend-multiply" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />
            
            {/* Overlay branding text */}
            <div className="absolute bottom-12 left-12 right-12 z-10 text-white text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md border border-white/25 rounded-full mb-4 shadow-sm">
                <Sparkles className="w-4 h-4 text-blue-300" />
                <span className="text-[11px] uppercase tracking-widest font-bold text-blue-100">Advanced Diagnostic Center</span>
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight mb-2 text-white">
                Precision Eye Care & Pathology
              </h1>
              <p className="text-sm text-slate-200 leading-relaxed font-medium max-w-md">
                Access the clinical ledger, view diagnostic reports, and manage patient inventory with Ocularis Pro's advanced intelligence system.
              </p>
            </div>
            
            {/* Dynamic floating circles for aesthetics */}
            <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-1/3 right-1/4 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          </div>
          
          {/* RIGHT HALF - PASSWORD FORM WITH LIGHT GRADIENT */}
          <div className="flex-1 flex items-center justify-center p-6 sm:p-12 md:w-1/2 bg-gradient-to-b from-white/90 via-blue-50/20 to-indigo-50/30 backdrop-blur-md relative overflow-hidden">
            {/* Soft decorative background glows */}
            <div className="absolute top-1/3 right-10 w-96 h-96 bg-blue-400/5 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-10 left-10 w-96 h-96 bg-indigo-400/5 rounded-full blur-3xl pointer-events-none" />
            
            <div className="w-full max-w-md relative z-10 space-y-8 animate-fade-in-up">
              
              {/* Branding for Mobile / Form Header */}
              <div className="flex flex-col items-center md:items-start text-center md:text-left">
                <div className="w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-blue-500/20 mb-4 transform hover:scale-105 transition-all">
                  O
                </div>
                <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
                  Ocularis Pro
                </h2>
                <p className="text-xs uppercase tracking-widest text-blue-600/80 mt-1.5 font-bold">
                  Staff Authentication Portal
                </p>
              </div>

              {/* Access Warning Banner */}
              <div className="bg-amber-50/80 border border-amber-200/60 rounded-2xl p-4 flex gap-3 text-left shadow-[0_4px_12px_rgba(245,158,11,0.03)] backdrop-blur-sm">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-amber-800">Restricted Staging Access</p>
                  <p className="text-[11px] text-amber-700/80 mt-0.5 leading-relaxed font-medium">
                    This portal is reserved strictly for authorized clinic doctors, ophthalmologists, and administrative staff coordinators.
                  </p>
                </div>
              </div>

              {/* Login Form */}
              <form onSubmit={handleLogin} className="space-y-6 text-left">
                <div className="space-y-2">
                  <label htmlFor="portal-password" className="text-xs font-bold text-slate-500 block pl-1 uppercase tracking-wider">
                    Administrative Password
                  </label>
                  <div className="relative group">
                    <input
                      id="portal-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter security token"
                      className="w-full bg-white/75 backdrop-blur-sm border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 rounded-2xl px-4 py-3.5 text-sm text-slate-900 placeholder-slate-400 transition-all outline-none shadow-sm group-hover:border-slate-300"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-4 top-3.5 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <div className="text-xs font-semibold text-rose-600 bg-rose-50/70 border border-rose-100 rounded-xl px-4 py-3 text-center backdrop-blur-sm shadow-sm">
                    {loginError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-blue-800 disabled:to-indigo-800 text-white rounded-2xl py-3.5 text-sm font-extrabold shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer border border-blue-600/25 animate-pulse-subtle"
                >
                  {isLoggingIn ? (
                    <span className="w-4 h-4 border-2 border-white/35 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Key className="w-4.5 h-4.5" />
                      Authenticate Access
                    </>
                  )}
                </button>
              </form>

              {/* Demo Quick Access & Patient Portal Link */}
              <div className="bg-blue-50/70 border border-blue-200/60 rounded-2xl p-4 space-y-3 backdrop-blur-sm">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-extrabold text-blue-900 uppercase tracking-wider">Demo Access</p>
                    <p className="text-[11px] text-blue-700/90 font-medium">
                      Passcode: <code className="px-1.5 py-0.5 bg-white/80 rounded font-bold text-blue-800 border border-blue-200/60">admin123</code>
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isLoggingIn}
                    onClick={() => performLogin('admin123')}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Demo Login
                  </button>
                </div>
                <div className="pt-2 border-t border-blue-200/50 flex items-center justify-between">
                  <span className="text-[11px] text-slate-600 font-medium">Want to preview patient booking?</span>
                  <button
                    type="button"
                    onClick={() => setShowPublicWebsite(true)}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    Patient Portal
                  </button>
                </div>
              </div>
              
              {/* Footer info inside form */}
              <div className="text-center md:text-left text-xs text-slate-600 font-medium pt-1">
                Need assistance? Contact the IT administrator or clinic management coordinator.
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* INTERNAL STAFF PORTAL FRAMEWORK */
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 print:bg-white print:block">
          
          {/* MOBILE TOP HEADER */}
          <header className="lg:hidden sticky top-0 z-40 bg-slate-950 text-white border-b border-slate-800 px-4 py-3 flex items-center justify-between gap-3 shadow-md print:hidden">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-md shadow-blue-500/30 border border-blue-400/30">
                O
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-sm font-extrabold text-white truncate">Dr. Evelyn Vance</h1>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse-ring shrink-0" />
                </div>
                <p className="text-[11px] text-blue-200 font-medium truncate">Ocularis Pro • MD</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowPublicWebsite(true)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-cyan-100 bg-white/10 hover:bg-white/20 border border-white/15 flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-cyan-300" />
                Portal
              </button>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign Out"
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-100 bg-rose-600/80 hover:bg-rose-600 border border-rose-400/40 flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </header>

          {/* SIDE NAVIGATION DRAWER - High-Contrast Clinical Command Rail */}
          <aside className="hidden lg:flex lg:w-72 bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 text-slate-100 flex-col justify-between border-r border-slate-800 flex-shrink-0 print:hidden p-4 gap-4 overflow-y-auto custom-scrollbar relative">
            {/* Ambient radial glow */}
            <div className="absolute -top-16 -left-16 w-56 h-56 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-10 -right-16 w-56 h-56 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />

            {/* Brand & Doctor Profile Card */}
            <div className="relative z-10 space-y-3">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 text-slate-950 font-black text-base flex items-center justify-center shadow-lg shadow-blue-500/30">
                    O
                  </div>
                  <span className="text-sm font-extrabold tracking-tight text-white">Ocularis Pro</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-ring" />
                  Live
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-blue-600/25 via-indigo-600/20 to-slate-900/90 border border-blue-400/30 shadow-lg shadow-slate-950/50 backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 text-white font-black text-sm flex items-center justify-center shadow-md shadow-blue-500/30 border border-white/25">
                      EV
                    </div>
                    <span
                      title="Active On-Duty"
                      className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-slate-950 animate-pulse-ring"
                    />
                  </div>
                  <div className="text-left min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-extrabold text-white text-sm tracking-tight truncate">
                        Dr. Evelyn Vance
                      </h4>
                      <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0" />
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/25 border border-blue-300/30 text-[11px] font-bold text-cyan-200">
                        <Stethoscope className="w-3 h-3" />
                        Chief Ophthalmologist
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 font-medium mt-1.5 truncate">
                      evelyn.vance@ocularis.com
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Unified Navigation Menu */}
            <nav aria-label="Primary clinic navigation" className="relative z-10 flex-1 min-h-0 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <p className="px-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Clinical Workspace
                </p>
                {[
                  { id: 'dashboard', icon: LayoutDashboard, label: 'Home',            badgeBg: 'bg-sky-500/20 text-sky-300',       activeGrad: 'from-blue-600 to-cyan-500' },
                  { id: 'patients',  icon: Users,           label: 'Patients',        badgeBg: 'bg-indigo-500/20 text-indigo-300', activeGrad: 'from-indigo-600 to-blue-500' },
                  { id: 'inventory', icon: Package,         label: 'Inventory',       badgeBg: 'bg-emerald-500/20 text-emerald-300', activeGrad: 'from-emerald-600 to-teal-500' },
                  { id: 'reports',   icon: FileText,        label: 'Prescriptions',   badgeBg: 'bg-sky-500/20 text-sky-300',       activeGrad: 'from-sky-600 to-blue-600' },
                  { id: 'revenue',   icon: IndianRupee,     label: 'Revenue',         badgeBg: 'bg-amber-500/20 text-amber-300',   activeGrad: 'from-amber-500 to-orange-500' },
                  { id: 'checkout',  icon: CreditCard,      label: 'Checkout',        badgeBg: 'bg-rose-500/20 text-rose-300',     activeGrad: 'from-rose-600 to-pink-500' },
                  { id: 'payments',  icon: Receipt,         label: 'Payment History', badgeBg: 'bg-teal-500/20 text-teal-300',     activeGrad: 'from-teal-600 to-emerald-500' },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = adminTab === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      whileHover={{ x: 4 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setAdminTab(tab.id as any)}
                      className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer group overflow-hidden ${
                        isActive
                          ? 'text-white shadow-lg shadow-blue-950/50'
                          : 'text-slate-200 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="activeNavPill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className={`absolute inset-0 bg-gradient-to-r ${tab.activeGrad} rounded-xl`}
                        />
                      )}
                      <div className={`relative z-10 w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                        isActive ? 'bg-white/20 text-white' : `${tab.badgeBg} group-hover:bg-white/15`
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="relative z-10 truncate text-[13px] tracking-tight">
                        {tab.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Bottom Actions */}
              <div className="pt-3 border-t border-slate-800 space-y-1.5">
                <motion.button
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowPublicWebsite(true)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-cyan-200 hover:text-white hover:bg-cyan-500/15 border border-transparent hover:border-cyan-400/30 transition-all cursor-pointer group"
                >
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center flex-shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <span className="truncate text-[13px]">Patient Portal</span>
                </motion.button>

                <motion.button
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-200 hover:text-white hover:bg-rose-600/25 border border-transparent hover:border-rose-400/30 transition-all cursor-pointer group"
                >
                  <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-300 flex items-center justify-center flex-shrink-0">
                    <LogOut className="w-4 h-4" />
                  </div>
                  <span className="truncate text-[13px]">Sign Out</span>
                </motion.button>
              </div>
            </nav>
          </aside>

          {/* MAIN ADMINISTRATIVE WORKSTAGE CONTENT */}

          <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 lg:pb-8 print:p-0 print:overflow-visible bg-slate-100">
            {(!dbPatients || !dbInventory || !dbAppointments || !dbReports) ? (
              <div className="h-64 flex items-center justify-center flex-col gap-3">
                <span className="w-9 h-9 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                <p className="text-xs font-bold text-slate-700 uppercase tracking-widest animate-pulse">Syncing Clinic Ledger...</p>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={adminTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                {adminTab === 'dashboard' && (
                  <DashboardView 
                    patients={patients}
                    inventory={inventory}
                    appointments={appointments}
                    reports={reports}
                    onNavigateToTab={(tab) => setAdminTab(tab as any)}
                    onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
                    onQuickRestock={handleQuickRestock}
                    onStartReportForPatient={handleStartReportForPatient}
                    onDeleteAppointment={handleDeleteAppointment}
                    onUpdateAppointment={handleUpdateAppointment}
                  />
                )}

                {adminTab === 'patients' && (
                  <PatientManager 
                    patients={patients}
                    reports={reports}
                    onAddPatient={handleAddPatient}
                    onStartReportForPatient={handleStartReportForPatient}
                    onDeletePatient={handleDeletePatient}
                    onUpdatePatient={handleUpdatePatient}
                  />
                )}

                {adminTab === 'inventory' && (
                  <InventoryManager 
                    inventory={inventory}
                    reports={reports}
                    onAddItem={handleAddItem}
                    onUpdateStock={handleUpdateStock}
                    onDeleteItem={handleDeleteItem}
                    onUpdateItem={handleUpdateItem}
                  />
                )}

                {adminTab === 'reports' && (
                  <ReportGenerator 
                    patients={patients}
                    reports={reports}
                    inventory={inventory}
                    prepopulatedPatientId={prepopulatedPatientId}
                    onSaveReport={handleSaveReport}
                    onUpdateReport={handleUpdateReport}
                    onDeleteReport={handleDeleteReport}
                    onConfirmReport={handleConfirmReport}
                    onClearPrepopulatedPatient={() => setPrepopulatedPatientId(null)}
                  />
                )}

                {adminTab === 'revenue' && (
                  <RevenueView 
                    inventory={inventory}
                    appointments={appointments}
                    reports={reports}
                  />
                )}

                {adminTab === 'checkout' && (
                  <CheckoutView 
                    patients={patients}
                    reports={reports}
                    inventory={inventory}
                    onConfirmReport={handleConfirmReport}
                    onSetNeedRevision={handleSetNeedRevision}
                    onAddInvoice={handleAddInvoice}
                  />
                )}

                {adminTab === 'payments' && (
                  <PaymentHistoryView invoices={invoices} />
                )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>

          {/* MOBILE BOTTOM NAVIGATION BAR */}
          <footer className="lg:hidden fixed bottom-0 left-0 right-0 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 py-2 px-2 flex items-center justify-between gap-1 overflow-x-auto z-50 shadow-[0_-4px_20px_rgba(15,23,42,0.25)] print:hidden">
            {[
              { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
              { id: 'patients', label: 'Patients', icon: Users },
              { id: 'inventory', label: 'Stock', icon: Package },
              { id: 'reports', label: 'Rx', icon: FileText },
              { id: 'revenue', label: 'Revenue', icon: IndianRupee },
              { id: 'checkout', label: 'Checkout', icon: CreditCard },
              { id: 'payments', label: 'History', icon: Receipt }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = adminTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setAdminTab(tab.id as any)}
                  className="flex flex-col items-center justify-center flex-1 min-w-[50px] py-1 cursor-pointer transition-all duration-200 relative group"
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 ${
                    isActive 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/40' 
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`text-[11px] font-bold mt-1 transition-colors ${
                    isActive ? 'text-cyan-300' : 'text-slate-300'
                  }`}>
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </footer>
        </div>
      )}
    </div>
  );
}
