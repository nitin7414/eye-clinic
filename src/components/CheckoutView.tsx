import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Patient, ClinicalReport, InventoryItem, InvoiceItem } from '../types';
import { 
  Search, User, FileText, CheckCircle2, AlertCircle, 
  Printer, CreditCard, RefreshCw, X, ShieldAlert, Sparkles,
  Coins, Smartphone, Globe, Check, MapPin, Phone, Mail, Building2
} from 'lucide-react';

interface AddInvoiceArgs {
  patientId: string;
  patientName: string;
  patientPhone?: string;
  reportId: string;
  date: string;
  amount: number;
  paymentMethod: string;
  items: InvoiceItem[];
  consultationFee: number;
}

interface CheckoutViewProps {
  patients: Patient[];
  reports: ClinicalReport[];
  inventory: InventoryItem[];
  onConfirmReport: (id: string) => Promise<void>;
  onSetNeedRevision: (reportId: string, patientId: string, needRevision: boolean) => Promise<void>;
  onAddInvoice: (args: AddInvoiceArgs) => Promise<string>;
}

export default function CheckoutView({
  patients,
  reports,
  inventory,
  onConfirmReport,
  onSetNeedRevision,
  onAddInvoice
}: CheckoutViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  
  // Checkout process states
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const [lastInvoiceId, setLastInvoiceId] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'upi' | 'netbanking'>('cash');
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  // Selected Patient Details
  const selectedPatient = useMemo(() => {
    if (!selectedPatientId) return null;
    return patients.find(p => p.id === selectedPatientId) || null;
  }, [selectedPatientId, patients]);

  // Selected Patient's Latest Prescription Report
  const latestReport = useMemo(() => {
    if (!selectedPatientId) return null;
    const patientReports = reports.filter(r => r.patientId === selectedPatientId);
    if (patientReports.length === 0) return null;
    // Sort reports by date descending
    return patientReports.sort((a, b) => b.date.localeCompare(a.date))[0];
  }, [selectedPatientId, reports]);

  // Filter patients list based on search query
  const filteredPatients = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return patients.filter(p => 
      p.name.toLowerCase().includes(q) || 
      p.id.toLowerCase().includes(q) || 
      p.phone.includes(q)
    );
  }, [searchQuery, patients]);

  // Match prescribed medicines with current inventory items and check availability
  const medicineAvailability = useMemo(() => {
    if (!latestReport || !latestReport.medicinePrescription) return [];

    return latestReport.medicinePrescription.map(prescribed => {
      // Find inventory item (fuzzy matching name)
      const lowerPrescribed = prescribed.name.toLowerCase();
      const match = inventory.find(inv => 
        inv.name.toLowerCase().includes(lowerPrescribed) || 
        lowerPrescribed.includes(inv.name.toLowerCase())
      ) || null;

      const requestedQty = prescribed.quantity || 1;
      const availableStock = match ? match.stockCount : 0;
      
      let status: 'available' | 'low-stock' | 'unavailable' = 'unavailable';
      if (match) {
        if (availableStock >= requestedQty) {
          status = 'available';
        } else {
          status = 'low-stock';
        }
      }

      const unitPrice = match ? match.sellingPrice : 0;
      const gstPercent = match ? (match.gst || 0) : 0;
      const baseTotal = unitPrice * requestedQty;
      const gstAmount = baseTotal * (gstPercent / 100);
      const totalPrice = baseTotal + gstAmount;

      return {
        prescribedName: prescribed.name,
        prescribedQty: requestedQty,
        inventoryItem: match,
        stockCount: availableStock,
        status,
        unitPrice,
        gstPercent,
        baseTotal,
        gstAmount,
        totalPrice
      };
    });
  }, [latestReport, inventory]);

  // Determine if checkout is enabled (all medicines available)
  const isCheckoutEnabled = useMemo(() => {
    if (medicineAvailability.length === 0) return false;
    return medicineAvailability.every(item => item.status === 'available');
  }, [medicineAvailability]);

  // Calculate invoice subtotal and totals
  const invoiceCalculations = useMemo(() => {
    let subtotalExclGst = 0;
    let totalGst = 0;
    
    medicineAvailability.forEach(item => {
      if (item.status === 'available') {
        subtotalExclGst += item.baseTotal;
        totalGst += item.gstAmount;
      }
    });

    const consultationFee = latestReport ? 500 : 0;
    const total = subtotalExclGst + totalGst + consultationFee;

    return { subtotalExclGst, totalGst, consultationFee, total };
  }, [medicineAvailability, latestReport]);

  const handleCheckoutSubmit = async () => {
    if (!latestReport || !isCheckoutEnabled || isProcessing || !selectedPatient) return;
    setIsProcessing(true);
    try {
      // Safely confirm report only if not already confirmed (avoiding server errors)
      if (!latestReport.isConfirmed) {
        await onConfirmReport(latestReport.id);
      }
      
      // Clear patient revision labels if active
      if (selectedPatient?.needRevision) {
        await onSetNeedRevision(latestReport.id, latestReport.patientId, false);
      }

      // Build invoice items from medicine availability
      const invoiceItems = medicineAvailability.map(med => ({
        name: med.prescribedName,
        quantity: med.prescribedQty,
        unitPrice: med.unitPrice,
        total: med.totalPrice,
      }));

      // Create the invoice in the database (returns sequential REC-XXXX ID)
      const generatedId = await onAddInvoice({
        patientId: selectedPatient.id,
        patientName: selectedPatient.name,
        patientPhone: selectedPatient.phone,
        reportId: latestReport.id,
        date: new Date().toISOString().split('T')[0],
        amount: invoiceCalculations.total,
        paymentMethod,
        items: invoiceItems,
        consultationFee: invoiceCalculations.consultationFee,
      });

      setLastInvoiceId(generatedId);
      
      // Close confirmation modal
      setShowConfirmModal(false);
      
      // Show custom success toast
      setCheckoutError('');
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 4000);

      setCheckoutSuccess(true);
    } catch (err) {
      console.error("Checkout failed:", err);
      setCheckoutError("Checkout transaction could not be processed. Please check inventory levels.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendRevision = async () => {
    if (!latestReport) return;
    setIsProcessing(true);
    try {
      await onSetNeedRevision(latestReport.id, latestReport.patientId, true);
    } catch (err) {
      console.error("Failed to mark revision status:", err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePrintInvoice = () => {
    window.print();
  };

  const resetCheckoutState = () => {
    setSelectedPatientId(null);
    setSearchQuery('');
    setCheckoutSuccess(false);
    setLastInvoiceId('');
  };

  const formatCurrency = (val: number) => {
    return `₹${Math.round(val).toLocaleString()}`;
  };

  return (
    <div className="space-y-6 text-left font-sans animate-fade-in-up pb-10">
      
      {/* TITLE CARD */}
      <div className="bg-white p-6 rounded-3xl border-2 border-slate-200 shadow-sm relative overflow-hidden print:hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-rose-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-100 text-rose-900 rounded-full text-[11px] font-extrabold uppercase tracking-wider mb-2 border border-rose-300">
              <CreditCard className="w-3.5 h-3.5 text-rose-700" />
              POS Checkout Terminal
            </div>
            <h2 className="text-2xl font-extrabold text-slate-950 tracking-tight">Ocularis Patient Billing & Checkout</h2>
            <p className="text-xs text-slate-700 font-medium mt-0.5">
              Verify medicine stock levels, issue custom clinical invoices, and process patient pharmacy checkout logs.
            </p>
          </div>
        </div>
      </div>

      {!checkoutSuccess ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 print:hidden">
          
          {/* LEFT COLUMN: SEARCH & PATIENT INFO */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* SEARCH PATIENT CARD */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="text-xs font-extrabold text-slate-600 uppercase tracking-wider">Step 1: Locate Patient File</h3>
              
              <div className="relative">
                <Search className="absolute left-3.5 top-3.5 text-slate-600 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search by ID, name, or phone number..."
                  value={searchQuery}
                  onChange={e => {
                    setSearchQuery(e.target.value);
                    if (selectedPatientId) setSelectedPatientId(null);
                  }}
                  className="w-full text-xs pl-10 pr-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-slate-50 focus:bg-white transition-all font-semibold"
                />
              </div>

              {/* Live search suggestions list */}
              {searchQuery.trim() && !selectedPatientId && (
                <div className="border border-slate-150 rounded-2xl bg-white max-h-[220px] overflow-y-auto custom-scrollbar divide-y divide-slate-100 shadow-lg">
                  {filteredPatients.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-600">
                      No patients found matching "{searchQuery}"
                    </div>
                  ) : (
                    filteredPatients.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedPatientId(p.id);
                          setSearchQuery('');
                        }}
                        className="w-full text-left p-3 hover:bg-slate-50 flex items-center justify-between text-xs transition-colors cursor-pointer"
                      >
                        <div>
                          <strong className="text-slate-800 font-bold block">{p.name}</strong>
                          <span className="text-[11px] text-slate-600 font-mono">{p.id} • {p.phone}</span>
                        </div>
                        {p.needRevision && (
                          <span className="text-[11px] bg-rose-50 border border-rose-100 text-rose-600 px-2 py-0.5 rounded font-extrabold uppercase flex items-center gap-1 animate-pulse">
                            Revision Required
                          </span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* SELECTED PATIENT SUMMARY DETAILS */}
            {selectedPatient && (
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5 animate-scale-up">
                <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 font-extrabold text-sm flex items-center justify-center border border-blue-150">
                    {selectedPatient.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0, 2)}
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900 tracking-tight leading-none">{selectedPatient.name}</h4>
                    <span className="text-[11px] text-slate-600 font-mono mt-1 block">{selectedPatient.id} • Registered {selectedPatient.registrationDate}</span>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Contact Phone</span>
                      <span className="font-semibold text-slate-800">{selectedPatient.phone}</span>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Email Address</span>
                      <span className="font-semibold text-slate-800 truncate block">{selectedPatient.email}</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Systemic Hazards</span>
                    {selectedPatient.medicalHistory && selectedPatient.medicalHistory.length > 0 ? (
                      <span className="font-bold text-rose-700 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded text-[11px] mt-0.5 inline-block">
                        {selectedPatient.medicalHistory.join(', ')}
                      </span>
                    ) : (
                      <span className="text-slate-450 font-medium italic">None declared.</span>
                    )}
                  </div>

                  {selectedPatient.notes && (
                    <div>
                      <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Internal Notes</span>
                      <p className="text-slate-650 leading-relaxed italic">"{selectedPatient.notes}"</p>
                    </div>
                  )}

                  {selectedPatient.needRevision && (
                    <div className="bg-rose-50 border border-rose-150 rounded-2xl p-4 flex gap-3 text-left shadow-sm">
                      <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-rose-800">Revision State Active</p>
                        <p className="text-[11px] text-rose-700 mt-0.5 leading-relaxed font-medium">
                          This patient's prescription was sent back to the doctor. Further checkout is locked until the doctor files a corrected prescription.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: PRESCRIPTION CHECK & INVOICE */}
          <div className="lg:col-span-7">
            {!selectedPatientId ? (
              <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center text-slate-450 h-full flex flex-col items-center justify-center space-y-2">
                <User className="w-12 h-12 text-slate-300" />
                <h4 className="font-bold text-slate-700">No Patient Selected</h4>
                <p className="text-xs max-w-sm">Use the search bar on the left to select a patient. We will automatically load their latest prescription list and verify inventory stock levels.</p>
              </div>
            ) : !latestReport ? (
              <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-slate-450 space-y-3 animate-scale-up">
                <FileText className="w-10 h-10 text-slate-200 mx-auto" />
                <h4 className="font-bold text-slate-700">No Prescription Found</h4>
                <p className="text-xs max-w-sm mx-auto">This patient does not have any clinical report or prescription filed under their ID. Please create a prescription report first on the Prescriptions page.</p>
              </div>
            ) : (
              <div className="space-y-6 animate-scale-up">
                
                {/* INVENTORY VERIFICATION CARD */}
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-50">
                    <div>
                      <h3 className="text-xs font-extrabold text-slate-450 uppercase tracking-wider">Step 2: Ocular Pharmacy Verification</h3>
                      <p className="text-[11px] text-slate-600 mt-0.5">Report Reference: <span className="font-bold font-mono">{latestReport.id}</span> ({latestReport.date})</p>
                    </div>
                    {latestReport.needRevision && (
                      <span className="text-[11px] bg-rose-50 border border-rose-100 text-rose-600 px-2 py-0.5 rounded font-extrabold uppercase animate-pulse">
                        Need Revision
                      </span>
                    )}
                  </div>

                  <div className="space-y-3">
                    {medicineAvailability.length === 0 ? (
                      <p className="text-xs text-slate-450 italic py-2">No medicines prescribed in this report.</p>
                    ) : (
                      medicineAvailability.map((med, index) => {
                        let statusColor = 'bg-rose-50 text-rose-700 border-rose-150';
                        let statusText = 'Out of Stock / Missing';
                        let pillDot = 'bg-rose-500';

                        if (med.status === 'available') {
                          statusColor = 'bg-emerald-50 text-emerald-800 border-emerald-150';
                          statusText = 'In Stock';
                          pillDot = 'bg-emerald-500 animate-pulse';
                        } else if (med.status === 'low-stock') {
                          statusColor = 'bg-amber-50 text-amber-800 border-amber-150';
                          statusText = 'Insufficient Stock';
                          pillDot = 'bg-amber-500';
                        }

                        return (
                          <div key={index} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-50/50 border border-slate-100 rounded-2xl text-xs font-medium">
                            <div className="space-y-1">
                              <h4 className="font-bold text-slate-900 text-[13px]">{med.prescribedName}</h4>
                              <p className="text-[11px] text-slate-500 font-semibold">
                                Prescribed Quantity: <span className="text-slate-800 font-bold font-mono">{med.prescribedQty} units</span> • 
                                Available Stock: <span className="text-slate-800 font-bold font-mono">{med.stockCount} units</span>
                              </p>
                            </div>

                            <div className="flex items-center gap-3 self-end sm:self-center">
                              <span className={`px-2.5 py-1 text-[11px] font-extrabold uppercase rounded-full border flex items-center gap-1.5 ${statusColor}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${pillDot}`} />
                                {statusText}
                              </span>
                              {med.status === 'available' && (
                                <span className="font-bold text-slate-900 font-mono text-[13px]">
                                  {formatCurrency(med.totalPrice)}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* If un-available: Render Need Revision control */}
                  {!isCheckoutEnabled && (
                    <div className="bg-rose-50/70 border border-rose-150 rounded-2xl p-4 space-y-3">
                      <div className="flex gap-2.5 text-left">
                        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-bold text-rose-800">Checkout Blocked: Insufficient Stock</p>
                          <p className="text-[11px] text-rose-700 mt-0.5 leading-relaxed font-medium">
                            Some medicines prescribed are currently out of stock or have insufficient quantities in your inventory database. You cannot process this checkout. Send it back to the physician for revision.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleSendRevision}
                        disabled={isProcessing}
                        className="w-full bg-rose-600 hover:bg-rose-700 text-white rounded-xl py-2.5 text-xs font-bold shadow-md shadow-rose-100 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-white animate-spin-hover" />
                        Send Prescription Back (Mark "Need Revision")
                      </button>
                    </div>
                  )}
                </div>

                {/* INVOICE PREVIEW CARD */}
                {isCheckoutEnabled && (
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5">
                    <h3 className="text-xs font-extrabold text-slate-450 uppercase tracking-wider">Step 3: Invoice Statement Preview</h3>

                    <div className="border border-slate-150 rounded-2xl p-5 space-y-4 bg-slate-50/20 text-xs">
                      {/* Invoice Details */}
                      <div className="flex justify-between items-start border-b border-slate-100 pb-3">
                        <div>
                          <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Billing Recipient</span>
                          <strong className="text-slate-800 text-sm font-black">{selectedPatient.name}</strong>
                          <span className="text-[11px] text-slate-600 block mt-0.5 font-mono">{selectedPatient.id} • {selectedPatient.phone}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Invoice Date</span>
                          <strong className="text-slate-800 font-bold">{new Date().toISOString().split('T')[0]}</strong>
                          <span className="text-[11px] text-slate-500 font-semibold block mt-0.5">Status: PENDING PAY</span>
                        </div>
                      </div>

                      {/* Items lists */}
                      <div className="space-y-3">
                        <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Itemized Billing Charges</span>
                        <div className="space-y-2">
                          {medicineAvailability.map((med, idx) => (
                            <div key={idx} className="space-y-1 py-1 border-b border-slate-100 last:border-0">
                              <div className="flex justify-between items-center text-slate-700 font-semibold">
                                <span>
                                  {med.prescribedName} 
                                  <span className="text-[11px] text-slate-450 font-medium ml-1">x {med.prescribedQty} units</span>
                                </span>
                                <span className="font-mono text-slate-900 font-bold">{formatCurrency(med.totalPrice)}</span>
                              </div>
                              {med.gstPercent > 0 && (
                                <div className="flex justify-between items-center text-[11px] text-slate-600 font-semibold pl-2">
                                  <span>Base: {formatCurrency(med.baseTotal)} | GST ({med.gstPercent}%):</span>
                                  <span className="font-mono font-bold">{formatCurrency(med.gstAmount)}</span>
                                </div>
                              )}
                            </div>
                          ))}
                          
                          <div className="pt-2 border-t border-slate-100 space-y-1">
                            <div className="flex justify-between items-center text-[11px] text-slate-500 font-bold">
                              <span>Subtotal (Excl. GST)</span>
                              <span className="font-mono">{formatCurrency(invoiceCalculations.subtotalExclGst)}</span>
                            </div>
                            {invoiceCalculations.totalGst > 0 && (
                              <div className="flex justify-between items-center text-[11px] text-indigo-650 font-extrabold">
                                <span>Total IGST / CGST / SGST</span>
                                <span className="font-mono">{formatCurrency(invoiceCalculations.totalGst)}</span>
                              </div>
                            )}
                            <div className="flex justify-between items-center text-slate-700 font-semibold">
                              <span>Clinical Consultation Service Fee</span>
                              <span className="font-mono text-slate-900 font-bold">{formatCurrency(invoiceCalculations.consultationFee)}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Total */}
                      <div className="flex justify-between items-center border-t border-slate-150 pt-3 text-sm font-black text-slate-900">
                        <span>Invoice Total</span>
                        <span className="text-base text-blue-700 font-black font-mono">{formatCurrency(invoiceCalculations.total)}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowConfirmModal(true)}
                      disabled={isProcessing}
                      className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-slate-300 disabled:to-slate-400 text-white rounded-2xl py-3.5 text-xs font-bold shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer border border-blue-600/25 active:scale-95"
                    >
                      {isProcessing ? (
                        <span className="w-4 h-4 border-2 border-white/35 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <CheckCircle2 className="w-4.5 h-4.5" />
                          Pay & Process Checkout ({formatCurrency(invoiceCalculations.total)})
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* CHECKOUT TRANSACTION SUCCESS LAYOUT */
        <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-10 text-center max-w-2xl mx-auto space-y-6 shadow-xl animate-scale-up relative">
          {/* Success Banner */}
          <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 print:hidden">
            <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0">
              <Check className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-sm font-extrabold text-emerald-900">Checkout Processed Successfully!</p>
              <p className="text-[11px] text-emerald-700">Invoice saved, inventory adjusted, and prescription confirmed.</p>
            </div>
          </div>

          {/* PROFESSIONAL PRINTABLE INVOICE */}
          <div className="invoice-receipt text-xs text-slate-900 text-left border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            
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
                <p className="text-lg font-black font-mono text-white tracking-tight">{lastInvoiceId}</p>
                <p className="text-[11px] text-slate-600">Date: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                <div className="inline-flex items-center gap-1 bg-emerald-500/20 border border-emerald-400/30 rounded-lg px-2 py-0.5 mt-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider">PAID</span>
                </div>
              </div>
            </div>

            {/* Patient & Payment Info */}
            <div className="grid grid-cols-2 gap-0 border-b border-slate-100">
              <div className="p-4 border-r border-slate-100">
                <p className="text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5">Bill To</p>
                <p className="font-extrabold text-slate-900 text-sm leading-tight">{selectedPatient?.name}</p>
                <p className="text-[11px] font-mono text-blue-700 font-bold">{selectedPatient?.id}</p>
                {selectedPatient?.phone && <p className="text-[11px] text-slate-500 mt-0.5">{selectedPatient.phone}</p>}
                {selectedPatient?.email && <p className="text-[11px] text-slate-500">{selectedPatient.email}</p>}
              </div>
              <div className="p-4">
                <p className="text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5">Payment Details</p>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[11px] text-slate-500">Method</span>
                    <span className="text-[11px] font-bold text-slate-800 uppercase">{paymentMethod}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[11px] text-slate-500">Report Ref.</span>
                    <span className="text-[11px] font-mono font-bold text-slate-700">{latestReport?.id}</span>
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
                    <th className="text-right pb-2 text-[11px] font-black text-slate-600 uppercase tracking-wider">Unit Price</th>
                    <th className="text-right pb-2 text-[11px] font-black text-slate-600 uppercase tracking-wider">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {medicineAvailability.map((med, idx) => (
                    <tr key={idx} className="py-1">
                      <td className="py-2 font-semibold text-slate-800 pr-2">
                        {med.prescribedName}
                        {med.gstPercent > 0 && <span className="text-[11px] text-indigo-600 font-bold ml-1">(GST {med.gstPercent}%)</span>}
                      </td>
                      <td className="py-2 text-center text-slate-600">{med.prescribedQty}</td>
                      <td className="py-2 text-right font-mono text-slate-600">{formatCurrency(med.unitPrice)}</td>
                      <td className="py-2 text-right font-mono font-bold text-slate-900">{formatCurrency(med.baseTotal)}</td>
                    </tr>
                  ))}
                  {invoiceCalculations.consultationFee > 0 && (
                    <tr>
                      <td className="py-2 font-semibold text-slate-800">Clinical Consultation Fee</td>
                      <td className="py-2 text-center text-slate-600">1</td>
                      <td className="py-2 text-right font-mono text-slate-600">{formatCurrency(invoiceCalculations.consultationFee)}</td>
                      <td className="py-2 text-right font-mono font-bold text-slate-900">{formatCurrency(invoiceCalculations.consultationFee)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Totals Section */}
            <div className="border-t border-slate-100 px-4 py-3 space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">Subtotal (Excl. Tax)</span>
                <span className="font-mono font-bold text-slate-700">{formatCurrency(invoiceCalculations.subtotalExclGst + invoiceCalculations.consultationFee)}</span>
              </div>
              {invoiceCalculations.totalGst > 0 && (
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">Tax (GST)</span>
                  <span className="font-mono font-bold text-indigo-700">{formatCurrency(invoiceCalculations.totalGst)}</span>
                </div>
              )}
              <div className="flex justify-between items-center border-t-2 border-slate-900 pt-2 mt-1">
                <span className="font-extrabold text-slate-900">Total Paid</span>
                <span className="text-base font-black font-mono text-blue-700">{formatCurrency(invoiceCalculations.total)}</span>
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

          <div className="flex gap-3 pt-2 print:hidden">
            <button
              onClick={handlePrintInvoice}
              className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
            <button
              onClick={resetCheckoutState}
              className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-950 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5"
            >
              Close & New Checkout
            </button>
          </div>
        </div>
      )}
      
      {/* Custom Checkout Confirmation Modal */}
      {showConfirmModal && typeof document !== 'undefined' && document.body && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm text-left">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative space-y-6 animate-scale-up">
            <button 
              type="button" 
              onClick={() => setShowConfirmModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-600 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-100 flex-shrink-0">
                <CreditCard className="w-6 h-6 animate-pulse" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-950 tracking-tight">Select Payment & Confirm</h3>
                <p className="text-xs text-slate-500">Choose a billing method to complete checkout.</p>
              </div>
            </div>

            {/* Patient & Summary Panel */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px]">Billing Recipient</span>
                <span className="font-extrabold text-slate-800">{selectedPatient?.name} ({selectedPatient?.id})</span>
              </div>
              <div className="flex justify-between items-center text-xs border-t border-slate-200 pt-3">
                <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px]">Total Due</span>
                <span className="font-black text-blue-700 text-sm">{formatCurrency(invoiceCalculations.total)}</span>
              </div>
            </div>

            {/* Payment Method Options */}
            <div className="space-y-3">
              <label className="text-[11px] font-bold text-slate-450 uppercase tracking-wide block">Select Payment Method</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'cash', label: 'Cash', icon: Coins, color: 'bg-emerald-550/10 text-emerald-800 border-emerald-100 hover:bg-emerald-50/50' },
                  { id: 'card', label: 'Card Payment', icon: CreditCard, color: 'bg-blue-550/10 text-blue-800 border-blue-100 hover:bg-blue-550/5' },
                  { id: 'upi', label: 'UPI / QR Code', icon: Smartphone, color: 'bg-purple-550/10 text-purple-800 border-purple-100 hover:bg-purple-550/5' },
                  { id: 'netbanking', label: 'Netbanking', icon: Globe, color: 'bg-teal-550/10 text-teal-800 border-teal-100 hover:bg-teal-550/5' }
                ].map((method) => {
                  const IconComponent = method.icon;
                  const isSelected = paymentMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentMethod(method.id as any)}
                      className={`p-4 rounded-2xl border text-left flex flex-col justify-between gap-3 transition-all cursor-pointer relative overflow-hidden group ${
                        isSelected 
                          ? 'border-blue-600 ring-2 ring-blue-500/20 bg-blue-50/20 shadow-sm' 
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
                        isSelected ? 'bg-blue-600 text-white border-blue-600' : `${method.color}`
                      } transition-colors`}>
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[11px] font-black block text-slate-900 leading-none">{method.label}</span>
                      </div>
                      {isSelected && (
                        <div className="absolute top-3 right-3 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {checkoutError && (
              <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{checkoutError}</span>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCheckoutSubmit}
                disabled={isProcessing}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-100 flex items-center justify-center gap-1.5 cursor-pointer text-center"
              >
                {isProcessing ? (
                  <span className="w-4 h-4 border-2 border-white/35 border-t-white rounded-full animate-spin" />
                ) : (
                  'Confirm & Checkout'
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Success Toast Notification */}
      {showSuccessToast && typeof document !== 'undefined' && document.body && createPortal(
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white border border-slate-800 rounded-2xl p-4 shadow-2xl flex items-center gap-3 animate-slide-in max-w-sm">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Check className="w-4 h-4" />
          </div>
          <div className="text-left">
            <p className="text-xs font-bold">Checkout Processed!</p>
            <p className="text-[11px] text-slate-300 font-medium">Receipt logged via {paymentMethod.toUpperCase()}. Inventory levels updated.</p>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
