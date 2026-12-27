/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  Patient, ClinicalReport, VisualAcuityEye, IOPRecord, 
  GlassesPrescription, MedicinePrescriptionItem, CustomFieldValue,
  InventoryItem, CustomFieldTemplate
} from '../types';
import { 
  FileText, Plus, Check, Printer, ShieldAlert, Sparkles, 
  ChevronRight, Trash2, Edit2, RotateCcw, Copy, Activity,
  Info, Eye, LayoutGrid, X
} from 'lucide-react';

interface ReportGeneratorProps {
  patients: Patient[];
  reports: ClinicalReport[];
  inventory: InventoryItem[];
  prepopulatedPatientId: string | null;
  onSaveReport: (report: ClinicalReport) => void;
  onUpdateReport?: (report: ClinicalReport) => void;
  onDeleteReport?: (id: string) => void;
  onConfirmReport?: (id: string) => Promise<void>;
  onClearPrepopulatedPatient: () => void;
}

export default function ReportGenerator({
  patients,
  reports,
  inventory,
  prepopulatedPatientId,
  onSaveReport,
  onUpdateReport,
  onDeleteReport,
  onConfirmReport,
  onClearPrepopulatedPatient
}: ReportGeneratorProps) {
  // Available ophthalmic options
  const vaOptions = ["6/6", "6/9", "6/12", "6/18", "6/24", "6/36", "6/60", "20/20", "20/30", "20/40", "20/60", "20/80", "20/100", "N5", "N6", "N8", "N10", "N12", "N18", "J1", "J2", "J3", "J4", "Nil"];
  const iopMethods = ["Goldmann Applanation", "Non-Contact Tonometer (NCT)", "Schiotz", "Other"];

  // Active view: 'list' | 'create' | 'view' | 'edit'
  const [activeSubView, setActiveSubView] = useState<'list' | 'create' | 'view' | 'edit'>('list');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [editingReportId, setEditingReportId] = useState<string | null>(null);

  // Form State
  const [formPatientId, setFormPatientId] = useState('');
  const [formComplaints, setFormComplaints] = useState('');
  const [formDiagnosis, setFormDiagnosis] = useState('');
  const [formGeneralNotes, setFormGeneralNotes] = useState('');

  // Visual Acuity State
  const [vaRight, setVaRight] = useState<VisualAcuityEye>({ unaidedDistance: '6/18', aidedDistance: '6/6', unaidedNear: 'N6', aidedNear: 'N5', sph: '', cyl: '', axis: '', add: '' });
  const [vaLeft, setVaLeft] = useState<VisualAcuityEye>({ unaidedDistance: '6/18', aidedDistance: '6/6', unaidedNear: 'N6', aidedNear: 'N5', sph: '', cyl: '', axis: '', add: '' });

  // IOP State
  const [iopRight, setIopRight] = useState(15);
  const [iopLeft, setIopLeft] = useState(15);
  const [iopMethod, setIopMethod] = useState<'Goldmann Applanation' | 'Non-Contact Tonometer (NCT)' | 'Schiotz' | 'Other'>('Non-Contact Tonometer (NCT)');

  // Slit Lamp State
  const [slitLampRight, setSlitLampRight] = useState({ eyelids: 'Normal', conjunctiva: 'Normal', cornea: 'Clear', anteriorChamber: 'Quiet, deep', iris: 'Normal pattern', lens: 'Clear' });
  const [slitLampLeft, setSlitLampLeft] = useState({ eyelids: 'Normal', conjunctiva: 'Normal', cornea: 'Clear', anteriorChamber: 'Quiet, deep', iris: 'Normal pattern', lens: 'Clear' });

  // Fundus State
  const [fundusRight, setFundusRight] = useState({ opticDisc: 'Healthy, C:D 0.3', macula: 'Normal foveal reflex', vessels: 'Normal calibre', vitreous: 'Clear' });
  const [fundusLeft, setFundusLeft] = useState({ opticDisc: 'Healthy, C:D 0.3', macula: 'Normal foveal reflex', vessels: 'Normal calibre', vitreous: 'Clear' });

  // Glasses Prescription State
  const [glassesRight, setGlassesRight] = useState({ sph: '', cyl: '', axis: '', add: '', va: '6/6' });
  const [glassesLeft, setGlassesLeft] = useState({ sph: '', cyl: '', axis: '', add: '', va: '6/6' });
  const [glassesIpd, setGlassesIpd] = useState('62 mm');
  const [glassesLensType, setGlassesLensType] = useState('Single Vision - Blue Cut');
  const [glassesRemarks, setGlassesRemarks] = useState('');

  // Medicines Prescription State
  const [prescribedMeds, setPrescribedMeds] = useState<MedicinePrescriptionItem[]>([]);
  // Individual helper item
  const [medSelectId, setMedSelectId] = useState('');
  const [customMedName, setCustomMedName] = useState('');
  const [medDosage, setMedDosage] = useState('1 drop');
  const [medFrequency, setMedFrequency] = useState('3 times daily');
  const [medDuration, setMedDuration] = useState('5 days');
  const [medInstructions, setMedInstructions] = useState('Instill in both eyes');
  const [medQty, setMedQty] = useState(1);

  // Confirmation/toast states
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmingReportId, setConfirmingReportId] = useState<string | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [formError, setFormError] = useState('');

  // Dynamic Custom Components State
  const [customFields, setCustomFields] = useState<CustomFieldValue[]>([]);

  // Handle pre-population trigger
  useEffect(() => {
    if (prepopulatedPatientId) {
      setFormPatientId(prepopulatedPatientId);
      setActiveSubView('create');
      // Reset form variables
      resetFormInputs();
      onClearPrepopulatedPatient();
    }
  }, [prepopulatedPatientId]);

  const resetFormInputs = () => {
    setEditingReportId(null);
    setFormComplaints('');
    setFormDiagnosis('');
    setFormGeneralNotes('');
    setVaRight({ unaidedDistance: '6/12', aidedDistance: '6/6', unaidedNear: 'N6', aidedNear: 'N5', sph: '', cyl: '', axis: '', add: '' });
    setVaLeft({ unaidedDistance: '6/12', aidedDistance: '6/6', unaidedNear: 'N6', aidedNear: 'N5', sph: '', cyl: '', axis: '', add: '' });
    setIopRight(15);
    setIopLeft(15);
    setIopMethod('Non-Contact Tonometer (NCT)');
    setSlitLampRight({ eyelids: 'Normal', conjunctiva: 'Normal', cornea: 'Clear', anteriorChamber: 'Quiet, deep', iris: 'Normal pattern', lens: 'Clear' });
    setSlitLampLeft({ eyelids: 'Normal', conjunctiva: 'Normal', cornea: 'Clear', anteriorChamber: 'Quiet, deep', iris: 'Normal pattern', lens: 'Clear' });
    setFundusRight({ opticDisc: 'Healthy, C:D 0.3', macula: 'Normal foveal reflex', vessels: 'Normal calibre', vitreous: 'Clear' });
    setFundusLeft({ opticDisc: 'Healthy, C:D 0.3', macula: 'Normal foveal reflex', vessels: 'Normal calibre', vitreous: 'Clear' });
    setGlassesRight({ sph: '', cyl: '', axis: '', add: '', va: '6/6' });
    setGlassesLeft({ sph: '', cyl: '', axis: '', add: '', va: '6/6' });
    setGlassesIpd('62 mm');
    setGlassesLensType('Single Vision - Blue Cut');
    setGlassesRemarks('');
    setPrescribedMeds([]);
    setCustomFields([]);
  };

  const handleEditClick = (r: ClinicalReport) => {
    setEditingReportId(r.id);
    setFormPatientId(r.patientId);
    setFormComplaints(r.complaints || '');
    setFormDiagnosis(r.diagnosis || '');
    setFormGeneralNotes(r.generalNotes || '');
    
    if (r.visualAcuity) {
      setVaRight(r.visualAcuity.rightEye || { unaidedDistance: '6/18', aidedDistance: '6/6', unaidedNear: 'N6', aidedNear: 'N5', sph: '', cyl: '', axis: '', add: '' });
      setVaLeft(r.visualAcuity.leftEye || { unaidedDistance: '6/18', aidedDistance: '6/6', unaidedNear: 'N6', aidedNear: 'N5', sph: '', cyl: '', axis: '', add: '' });
    }
    
    if (r.iop) {
      setIopRight(r.iop.rightEye || 15);
      setIopLeft(r.iop.leftEye || 15);
      setIopMethod(r.iop.method || 'Non-Contact Tonometer (NCT)');
    } else {
      setIopRight(15);
      setIopLeft(15);
      setIopMethod('Non-Contact Tonometer (NCT)');
    }
    
    if (r.slitLamp) {
      setSlitLampRight(r.slitLamp.rightEye || { eyelids: 'Normal', conjunctiva: 'Normal', cornea: 'Clear', anteriorChamber: 'Quiet, deep', iris: 'Normal pattern', lens: 'Clear' });
      setSlitLampLeft(r.slitLamp.leftEye || { eyelids: 'Normal', conjunctiva: 'Normal', cornea: 'Clear', anteriorChamber: 'Quiet, deep', iris: 'Normal pattern', lens: 'Clear' });
    } else {
      setSlitLampRight({ eyelids: 'Normal', conjunctiva: 'Normal', cornea: 'Clear', anteriorChamber: 'Quiet, deep', iris: 'Normal pattern', lens: 'Clear' });
      setSlitLampLeft({ eyelids: 'Normal', conjunctiva: 'Normal', cornea: 'Clear', anteriorChamber: 'Quiet, deep', iris: 'Normal pattern', lens: 'Clear' });
    }
    
    if (r.fundus) {
      setFundusRight(r.fundus.rightEye || { opticDisc: 'Healthy, C:D 0.3', macula: 'Normal foveal reflex', vessels: 'Normal calibre', vitreous: 'Clear' });
      setFundusLeft(r.fundus.leftEye || { opticDisc: 'Healthy, C:D 0.3', macula: 'Normal foveal reflex', vessels: 'Normal calibre', vitreous: 'Clear' });
    } else {
      setFundusRight({ opticDisc: 'Healthy, C:D 0.3', macula: 'Normal foveal reflex', vessels: 'Normal calibre', vitreous: 'Clear' });
      setFundusLeft({ opticDisc: 'Healthy, C:D 0.3', macula: 'Normal foveal reflex', vessels: 'Normal calibre', vitreous: 'Clear' });
    }
    
    if (r.glassesPrescription) {
      setGlassesRight(r.glassesPrescription.rightEye || { sph: '', cyl: '', axis: '', add: '', va: '6/6' });
      setGlassesLeft(r.glassesPrescription.leftEye || { sph: '', cyl: '', axis: '', add: '', va: '6/6' });
      setGlassesIpd(r.glassesPrescription.ipd || '62 mm');
      setGlassesLensType(r.glassesPrescription.lensType || 'Single Vision - Blue Cut');
      setGlassesRemarks(r.glassesPrescription.remarks || '');
    } else {
      setGlassesRight({ sph: '', cyl: '', axis: '', add: '', va: '6/6' });
      setGlassesLeft({ sph: '', cyl: '', axis: '', add: '', va: '6/6' });
      setGlassesIpd('62 mm');
      setGlassesLensType('Single Vision - Blue Cut');
      setGlassesRemarks('');
    }
    
    setPrescribedMeds(r.medicinePrescription || []);
    setCustomFields(r.customFields || []);
    
    setActiveSubView('edit');
  };

  // Shortcut: Copy refraction numbers to Glasses Prescription
  const handleCopyRefraction = () => {
    setGlassesRight({
      sph: vaRight.sph || '',
      cyl: vaRight.cyl || '',
      axis: vaRight.axis || '',
      add: vaRight.add || '',
      va: vaRight.aidedDistance || '6/6'
    });
    setGlassesLeft({
      sph: vaLeft.sph || '',
      cyl: vaLeft.cyl || '',
      axis: vaLeft.axis || '',
      add: vaLeft.add || '',
      va: vaLeft.aidedDistance || '6/6'
    });
    setGlassesRemarks('Refractive corrections matching visual acuity checks.');
  };

  // Add medicine/drop from local inventory or custom text
  const handleAddMedicine = () => {
    let name = '';
    let category: 'medicines' | 'drops' = 'drops';

    if (medSelectId === 'custom') {
      if (!customMedName.trim()) return;
      name = customMedName.trim();
      category = name.toLowerCase().includes('drop') ? 'drops' : 'medicines';
    } else {
      const invItem = inventory.find(i => i.id === medSelectId);
      if (!invItem) return;
      name = invItem.name;
      category = invItem.category === 'drops' ? 'drops' : 'medicines';
    }

    const newItem: MedicinePrescriptionItem = {
      id: `MP-${Date.now()}-${Math.floor(Math.random()*100)}`,
      name,
      dosage: medDosage,
      frequency: medFrequency,
      duration: medDuration,
      category,
      instructions: medInstructions,
      quantity: medQty
    };

    setPrescribedMeds([...prescribedMeds, newItem]);
    
    // reset selection input
    setCustomMedName('');
    setMedSelectId('');
    setMedQty(1);
  };

  const handleRemoveMedicine = (id: string) => {
    setPrescribedMeds(prescribedMeds.filter(m => m.id !== id));
  };



  // Save full Clinical Report
  const handleSaveReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find(p => p.id === formPatientId);
    if (!pat) {
      setFormError("Please select a registered patient for this diagnosis.");
      return;
    }
    setFormError('');

    const isEdit = activeSubView === 'edit';
    const reportId = isEdit && editingReportId ? editingReportId : `REP-${Math.floor(100 + Math.random() * 900)}`;

    const newReport: ClinicalReport = {
      id: reportId,
      patientId: pat.id,
      patientName: pat.name,
      patientAge: pat.age,
      patientGender: pat.gender,
      date: isEdit && activeReport ? activeReport.date : new Date().toISOString().split('T')[0],
      doctorName: "Dr. Evelyn Vance, MD",
      complaints: formComplaints || 'Routine review.',
      diagnosis: formDiagnosis || 'Presbyopia / Uncorrected Refractive Error.',
      visualAcuity: {
        rightEye: vaRight,
        leftEye: vaLeft
      },
      iop: {
        rightEye: iopRight,
        leftEye: iopLeft,
        measurementTime: isEdit && activeReport?.iop?.measurementTime ? activeReport.iop.measurementTime : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        method: iopMethod
      },
      slitLamp: {
        rightEye: slitLampRight,
        leftEye: slitLampLeft
      },
      fundus: {
        rightEye: fundusRight,
        leftEye: fundusLeft
      },
      glassesPrescription: (glassesRight.sph || glassesLeft.sph) ? {
        rightEye: glassesRight,
        leftEye: glassesLeft,
        ipd: glassesIpd,
        lensType: glassesLensType,
        remarks: glassesRemarks
      } : undefined,
      medicinePrescription: prescribedMeds,
      customFields: customFields.filter(cf => cf.value.trim() !== ''),
      generalNotes: formGeneralNotes,
      isConfirmed: false
    };

    if (isEdit && onUpdateReport) {
      onUpdateReport(newReport);
    } else {
      onSaveReport(newReport);
    }
    setSelectedReportId(newReport.id);
    setActiveSubView('view');
  };

  // View report logic
  const activeReport = reports.find(r => r.id === selectedReportId);
  const activeReportPatient = activeReport ? patients.find(p => p.id === activeReport.patientId) : null;

  // Print trigger
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 text-left font-sans">
      
      {/* 1. Header and navigation controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm print:hidden">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-violet-600 text-white flex items-center justify-center shadow-md shadow-violet-600/25 shrink-0">
            <FileText className="w-5.5 h-5.5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-950 tracking-tight">Clinical Diagnosis & Prescriptions</h2>
            <p className="text-xs text-slate-700 font-medium">Record refractions, pressures, slit-lamp details, and generate printable sheets.</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setActiveSubView('list');
              setSelectedReportId(null);
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
              activeSubView === 'list' 
                ? 'bg-slate-900 text-white border-slate-900' 
                : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
            }`}
          >
            Report Archive ({reports.length})
          </button>
          <button
            onClick={() => {
              resetFormInputs();
              // Grab first patient if none selected
              if (patients.length > 0 && !formPatientId) {
                setFormPatientId(patients[0].id);
              }
              setActiveSubView('create');
              setSelectedReportId(null);
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
              activeSubView === 'create' 
                ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-100' 
                : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
            }`}
          >
            Create Clinical Report
          </button>
        </div>
      </div>

      {/* VIEW 1: ARCHIVE LIST */}
      {activeSubView === 'list' && (
        <div className="bg-white border border-slate-200/80 rounded-[24px] shadow-[0_4px_24px_rgba(0,0,0,0.015)] overflow-hidden print:hidden">
          <div className="px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-slate-50/50 to-white flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="font-extrabold text-slate-900 text-base tracking-tight flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Clinic Diagnostic Registry
              </h3>
              <p className="text-[11px] text-slate-500 font-bold">Review clinical profiles, ocular parameter tables, and print specs prescription files.</p>
            </div>
            <span className="text-[11px] font-extrabold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
              {reports.length} Filed
            </span>
          </div>

          <div className="max-h-[440px] overflow-y-auto custom-scrollbar divide-y divide-slate-100 pr-1">
            {reports.length === 0 ? (
              <div className="p-12 text-center text-slate-600 space-y-1">
                <FileText className="w-10 h-10 text-slate-200 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No clinical reports filed yet.</p>
                <p className="text-[11px]">Start diagnosing by pressing 'Create Clinical Report' above.</p>
              </div>
            ) : (
              reports.map((r) => {
                const patientInitials = r.patientName
                  .split(' ')
                  .map(n => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2);

                return (
                  <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/30 transition-all duration-300 border-b border-slate-100 last:border-0 group">
                    <div className="flex items-start gap-4">
                      {/* Avatar badge */}
                      <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-700 font-bold text-xs flex items-center justify-center shadow-sm border border-blue-100 group-hover:scale-105 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300 flex-shrink-0">
                        {patientInitials}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h4 className="font-extrabold text-slate-900 text-sm tracking-tight leading-none group-hover:text-blue-700 transition-colors">{r.patientName}</h4>
                          {r.needRevision && (
                            <span className="text-[11px] font-extrabold text-rose-700 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-md flex items-center gap-1 animate-pulse">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              Need Revision
                            </span>
                          )}
                          <span className="text-[11px] font-bold text-slate-500 bg-slate-100 border border-slate-200/60 px-1.5 py-0.5 rounded-md">
                            {r.patientGender}, {r.patientAge} yrs
                          </span>
                        </div>

                        {/* Vibrant Diagnosis tag */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-100/80 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Diagnosis
                          </span>
                          <span className="text-xs font-bold text-slate-800">{r.diagnosis}</span>
                        </div>

                        {/* Subtexts */}
                        <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500 flex-wrap">
                          <div className="flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded border border-slate-200/50">
                            <span className="text-slate-600">Dr:</span>
                            <span className="text-slate-700 font-bold">{r.doctorName}</span>
                          </div>
                          <div className="flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded border border-slate-200/50">
                            <span className="text-slate-600">Date:</span>
                            <span className="text-slate-700 font-bold">{r.date}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-center">
                      {r.isConfirmed ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full font-bold uppercase tracking-wider">
                          <Check className="w-3.5 h-3.5" />
                          Finalized
                        </span>
                      ) : (
                        <button
                          onClick={() => handleEditClick(r)}
                          className="px-3.5 py-2 bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all duration-300 border border-blue-100 cursor-pointer hover:shadow-md hover:shadow-blue-500/10 active:scale-95 transform"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setSelectedReportId(r.id);
                          setActiveSubView('view');
                        }}
                        className="px-3.5 py-2 bg-slate-900 hover:bg-slate-950 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all duration-300 border border-slate-950 cursor-pointer hover:shadow-md hover:shadow-slate-900/25 active:scale-95 transform"
                      >
                        <Eye className="w-3.5 h-3.5 text-cyan-400" />
                        Open Sheet
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: FORM BUILDER */}
      {(activeSubView === 'create' || activeSubView === 'edit') && (
        <form onSubmit={handleSaveReportSubmit} className="space-y-6 print:hidden">
          {formError && (
            <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          
          {/* Patient Selection Card */}
          <div className="bg-white border border-slate-200 rounded-[24px] p-6 shadow-[0_4px_24px_rgba(0,0,0,0.015)] space-y-4">
            <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-xl bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shadow-md shadow-blue-500/20">1</span>
              {activeSubView === 'edit' ? `Edit Clinical Report (${editingReportId})` : 'Patient Information & Intake Details'}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Select Patient File *</label>
                <select
                  required
                  disabled={activeSubView === 'edit'}
                  value={formPatientId}
                  onChange={(e) => setFormPatientId(e.target.value)}
                  className={`w-full text-xs px-3.5 py-2.5 rounded-lg border bg-white ${
                    activeSubView === 'edit' ? 'border-slate-100 bg-slate-50 text-slate-500 cursor-not-allowed' : 'border-slate-200'
                  }`}
                >
                  <option value="">-- Choose Registered Patient --</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.id} - {p.name} ({p.age} yrs, {p.phone})</option>
                  ))}
                </select>
                <span className="text-[11px] text-slate-600">If the patient is new, please register them in the 'Patient' tab first.</span>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Doctor in Charge</label>
                <input
                  type="text"
                  disabled
                  value="Dr. Evelyn Vance, MD"
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-100 bg-slate-50 text-slate-500 font-bold cursor-not-allowed"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Chief Patient Complaints *</label>
                <textarea
                  required
                  placeholder="e.g. pain, red eye, foggy vision for distance, headaches, photophobia..."
                  rows={2}
                  value={formComplaints}
                  onChange={(e) => setFormComplaints(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Primary Clinical Diagnosis *</label>
                <textarea
                  required
                  placeholder="e.g. Compound Myopic Astigmatism, Mild Dry Eye, Diabetic Retinopathy, Cataract NS-II..."
                  rows={2}
                  value={formDiagnosis}
                  onChange={(e) => setFormDiagnosis(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Clinical Vision & Refraction Grid (Visual Acuity) */}
          <div className="bg-white border border-slate-200 rounded-[24px] p-6 shadow-[0_4px_24px_rgba(0,0,0,0.015)] space-y-4">
            <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-xl bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shadow-md shadow-blue-500/20">2</span>
              Standard Visual Acuity & Refraction Grid
            </h3>

            {/* Double column grid for Right Eye (OD) and Left Eye (OS) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
              
              {/* Right Eye (OD) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-blue-800 font-black text-xs uppercase tracking-wider pb-1.5">
                  <span className="w-5 h-5 rounded bg-blue-50 text-blue-800 text-[11px] font-bold flex items-center justify-center">OD</span>
                  Right Eye (Oculus Dexter)
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-0.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase">Distance (Unaided)</label>
                    <select
                      value={vaRight.unaidedDistance}
                      onChange={(e) => setVaRight({ ...vaRight, unaidedDistance: e.target.value })}
                      className="w-full text-[11px] p-2 border border-slate-200 rounded bg-white font-mono"
                    >
                      {vaOptions.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase">Distance (Aided/Glass)</label>
                    <select
                      value={vaRight.aidedDistance}
                      onChange={(e) => setVaRight({ ...vaRight, aidedDistance: e.target.value })}
                      className="w-full text-[11px] p-2 border border-slate-200 rounded bg-white font-mono"
                    >
                      {vaOptions.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 pt-1">
                  <div className="space-y-0.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase">Sph (D)</label>
                    <input
                      type="text"
                      placeholder="e.g. -1.50"
                      value={vaRight.sph}
                      onChange={(e) => setVaRight({ ...vaRight, sph: e.target.value })}
                      className="w-full text-xs p-1.5 border border-slate-200 rounded font-mono"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase">Cyl (D)</label>
                    <input
                      type="text"
                      placeholder="e.g. -0.50"
                      value={vaRight.cyl}
                      onChange={(e) => setVaRight({ ...vaRight, cyl: e.target.value })}
                      className="w-full text-xs p-1.5 border border-slate-200 rounded font-mono"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase">Axis (°)</label>
                    <input
                      type="text"
                      placeholder="e.g. 90"
                      value={vaRight.axis}
                      onChange={(e) => setVaRight({ ...vaRight, axis: e.target.value })}
                      className="w-full text-xs p-1.5 border border-slate-200 rounded font-mono"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase">Add (D)</label>
                    <input
                      type="text"
                      placeholder="e.g. +2.00"
                      value={vaRight.add}
                      onChange={(e) => setVaRight({ ...vaRight, add: e.target.value })}
                      className="w-full text-xs p-1.5 border border-slate-200 rounded font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Left Eye (OS) */}
              <div className="space-y-3 lg:pl-6 pt-4 lg:pt-0">
                <div className="flex items-center gap-2 text-teal-800 font-black text-xs uppercase tracking-wider pb-1.5">
                  <span className="w-5 h-5 rounded bg-teal-50 text-teal-800 text-[11px] font-bold flex items-center justify-center">OS</span>
                  Left Eye (Oculus Sinister)
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-0.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase">Distance (Unaided)</label>
                    <select
                      value={vaLeft.unaidedDistance}
                      onChange={(e) => setVaLeft({ ...vaLeft, unaidedDistance: e.target.value })}
                      className="w-full text-[11px] p-2 border border-slate-200 rounded bg-white font-mono"
                    >
                      {vaOptions.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase">Distance (Aided/Glass)</label>
                    <select
                      value={vaLeft.aidedDistance}
                      onChange={(e) => setVaLeft({ ...vaLeft, aidedDistance: e.target.value })}
                      className="w-full text-[11px] p-2 border border-slate-200 rounded bg-white font-mono"
                    >
                      {vaOptions.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 pt-1">
                  <div className="space-y-0.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase">Sph (D)</label>
                    <input
                      type="text"
                      placeholder="e.g. -2.00"
                      value={vaLeft.sph}
                      onChange={(e) => setVaLeft({ ...vaLeft, sph: e.target.value })}
                      className="w-full text-xs p-1.5 border border-slate-200 rounded font-mono"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase">Cyl (D)</label>
                    <input
                      type="text"
                      placeholder="e.g. -0.75"
                      value={vaLeft.cyl}
                      onChange={(e) => setVaLeft({ ...vaLeft, cyl: e.target.value })}
                      className="w-full text-xs p-1.5 border border-slate-200 rounded font-mono"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase">Axis (°)</label>
                    <input
                      type="text"
                      placeholder="e.g. 180"
                      value={vaLeft.axis}
                      onChange={(e) => setVaLeft({ ...vaLeft, axis: e.target.value })}
                      className="w-full text-xs p-1.5 border border-slate-200 rounded font-mono"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[11px] font-bold text-slate-600 uppercase">Add (D)</label>
                    <input
                      type="text"
                      placeholder="e.g. +2.00"
                      value={vaLeft.add}
                      onChange={(e) => setVaLeft({ ...vaLeft, add: e.target.value })}
                      className="w-full text-xs p-1.5 border border-slate-200 rounded font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Intraocular Pressure (IOP) & Diagnostic segments */}
          <div className="bg-white border border-slate-200 rounded-[24px] p-6 shadow-[0_4px_24px_rgba(0,0,0,0.015)] space-y-5">
            <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-xl bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shadow-md shadow-blue-500/20">3</span>
              Fluid Tonometry (IOP) & Segments Examination
            </h3>

            {/* Pressure (IOP) Row */}
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-3">
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest block">Intraocular Fluid Pressures</span>
              
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">OD Pressure (mmHg)</label>
                  <input
                    type="number"
                    value={iopRight}
                    onChange={(e) => setIopRight(parseInt(e.target.value) || 10)}
                    className={`w-full text-xs p-2 rounded border bg-white font-bold ${iopRight > 21 ? 'border-rose-300 text-rose-700 bg-rose-50/50' : 'border-slate-200'}`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">OS Pressure (mmHg)</label>
                  <input
                    type="number"
                    value={iopLeft}
                    onChange={(e) => setIopLeft(parseInt(e.target.value) || 10)}
                    className={`w-full text-xs p-2 rounded border bg-white font-bold ${iopLeft > 21 ? 'border-rose-300 text-rose-700 bg-rose-50/50' : 'border-slate-200'}`}
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[11px] font-bold text-slate-600">Tonometry Method</label>
                  <select
                    value={iopMethod}
                    onChange={(e) => setIopMethod(e.target.value as any)}
                    className="w-full text-xs p-2 rounded border bg-white border-slate-200"
                  >
                    {iopMethods.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              </div>

              {(iopRight > 21 || iopLeft > 21) && (
                <div className="flex gap-2 text-[11px] text-rose-800 bg-rose-50 border border-rose-100 p-2.5 rounded-lg font-medium">
                  <ShieldAlert className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <p><strong>Clinical Warning:</strong> Pressure readings exceed normal physiological limit of 21 mmHg. Glaucoma screen and visual field assessment (HFA) strongly recommended.</p>
                </div>
              )}
            </div>

            {/* Slit-lamp biomicroscopy fields */}
            <div className="space-y-3">
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Slit-Lamp Biomicroscopy Notes</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-slate-100 rounded-xl p-4 space-y-2">
                  <span className="text-[11px] font-bold text-blue-700 block">OD segment findings</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <input type="text" placeholder="Cornea (e.g. Clear)" value={slitLampRight.cornea} onChange={e => setSlitLampRight({...slitLampRight, cornea: e.target.value})} className="border p-1.5 rounded" />
                    <input type="text" placeholder="Lens (e.g. Clear)" value={slitLampRight.lens} onChange={e => setSlitLampRight({...slitLampRight, lens: e.target.value})} className="border p-1.5 rounded" />
                    <input type="text" placeholder="Ant Chamber (e.g. Quiet)" value={slitLampRight.anteriorChamber} onChange={e => setSlitLampRight({...slitLampRight, anteriorChamber: e.target.value})} className="border p-1.5 rounded" />
                    <input type="text" placeholder="Conjunctiva (e.g. Normal)" value={slitLampRight.conjunctiva} onChange={e => setSlitLampRight({...slitLampRight, conjunctiva: e.target.value})} className="border p-1.5 rounded" />
                  </div>
                </div>
                <div className="border border-slate-100 rounded-xl p-4 space-y-2">
                  <span className="text-[11px] font-bold text-teal-700 block">OS segment findings</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <input type="text" placeholder="Cornea (e.g. Clear)" value={slitLampLeft.cornea} onChange={e => setSlitLampLeft({...slitLampLeft, cornea: e.target.value})} className="border p-1.5 rounded" />
                    <input type="text" placeholder="Lens (e.g. Clear / NS-I)" value={slitLampLeft.lens} onChange={e => setSlitLampLeft({...slitLampLeft, lens: e.target.value})} className="border p-1.5 rounded" />
                    <input type="text" placeholder="Ant Chamber (e.g. Quiet)" value={slitLampLeft.anteriorChamber} onChange={e => setSlitLampLeft({...slitLampLeft, anteriorChamber: e.target.value})} className="border p-1.5 rounded" />
                    <input type="text" placeholder="Conjunctiva (e.g. Normal)" value={slitLampLeft.conjunctiva} onChange={e => setSlitLampLeft({...slitLampLeft, conjunctiva: e.target.value})} className="border p-1.5 rounded" />
                  </div>
                </div>
              </div>
            </div>

            {/* Fundoscopy/Retinal notes */}
            <div className="space-y-3">
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Dilated Fundus Retinal Notes</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-slate-100 rounded-xl p-4 space-y-2">
                  <span className="text-[11px] font-bold text-blue-700 block">OD retina findings</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <input type="text" placeholder="Optic Disc (e.g. CD 0.3)" value={fundusRight.opticDisc} onChange={e => setFundusRight({...fundusRight, opticDisc: e.target.value})} className="border p-1.5 rounded" />
                    <input type="text" placeholder="Macula (e.g. Normal)" value={fundusRight.macula} onChange={e => setFundusRight({...fundusRight, macula: e.target.value})} className="border p-1.5 rounded" />
                  </div>
                </div>
                <div className="border border-slate-100 rounded-xl p-4 space-y-2">
                  <span className="text-[11px] font-bold text-teal-700 block">OS retina findings</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <input type="text" placeholder="Optic Disc (e.g. CD 0.3)" value={fundusLeft.opticDisc} onChange={e => setFundusLeft({...fundusLeft, opticDisc: e.target.value})} className="border p-1.5 rounded" />
                    <input type="text" placeholder="Macula (e.g. Exudates)" value={fundusLeft.macula} onChange={e => setFundusLeft({...fundusLeft, macula: e.target.value})} className="border p-1.5 rounded" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Glasses Spectacles Prescription Pad */}
          <div className="bg-white border border-slate-200 rounded-[24px] p-6 shadow-[0_4px_24px_rgba(0,0,0,0.015)] space-y-4">
            <div className="flex items-center justify-between border-b border-slate-50 pb-2">
              <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                <span className="w-6 h-6 rounded-xl bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shadow-md shadow-blue-500/20">4</span>
                Refractive Specs Prescription
              </h3>
              
              <button
                type="button"
                onClick={handleCopyRefraction}
                className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded text-[11px] font-bold transition-all flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy From Visual Acuity Test
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
              {/* Right Eye (OD) */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-blue-800 uppercase block">Right Eye (OD) Specs</span>
                <div className="grid grid-cols-5 gap-1.5 text-xs">
                  <input type="text" placeholder="Sph" value={glassesRight.sph} onChange={e=>setGlassesRight({...glassesRight, sph: e.target.value})} className="border p-1.5 rounded text-center font-mono" />
                  <input type="text" placeholder="Cyl" value={glassesRight.cyl} onChange={e=>setGlassesRight({...glassesRight, cyl: e.target.value})} className="border p-1.5 rounded text-center font-mono" />
                  <input type="text" placeholder="Axis" value={glassesRight.axis} onChange={e=>setGlassesRight({...glassesRight, axis: e.target.value})} className="border p-1.5 rounded text-center font-mono" />
                  <input type="text" placeholder="Add" value={glassesRight.add} onChange={e=>setGlassesRight({...glassesRight, add: e.target.value})} className="border p-1.5 rounded text-center font-mono" />
                  <input type="text" placeholder="VA" value={glassesRight.va} onChange={e=>setGlassesRight({...glassesRight, va: e.target.value})} className="border p-1.5 rounded text-center font-mono" />
                </div>
              </div>

              {/* Left Eye (OS) */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-teal-800 uppercase block">Left Eye (OS) Specs</span>
                <div className="grid grid-cols-5 gap-1.5 text-xs">
                  <input type="text" placeholder="Sph" value={glassesLeft.sph} onChange={e=>setGlassesLeft({...glassesLeft, sph: e.target.value})} className="border p-1.5 rounded text-center font-mono" />
                  <input type="text" placeholder="Cyl" value={glassesLeft.cyl} onChange={e=>setGlassesLeft({...glassesLeft, cyl: e.target.value})} className="border p-1.5 rounded text-center font-mono" />
                  <input type="text" placeholder="Axis" value={glassesLeft.axis} onChange={e=>setGlassesLeft({...glassesLeft, axis: e.target.value})} className="border p-1.5 rounded text-center font-mono" />
                  <input type="text" placeholder="Add" value={glassesLeft.add} onChange={e=>setGlassesLeft({...glassesLeft, add: e.target.value})} className="border p-1.5 rounded text-center font-mono" />
                  <input type="text" placeholder="VA" value={glassesLeft.va} onChange={e=>setGlassesLeft({...glassesLeft, va: e.target.value})} className="border p-1.5 rounded text-center font-mono" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase">Interpupillary Distance (IPD)</label>
                <input type="text" value={glassesIpd} onChange={e=>setGlassesIpd(e.target.value)} className="w-full border p-2 rounded" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase">Lens Recommendation</label>
                <input type="text" value={glassesLensType} onChange={e=>setGlassesLensType(e.target.value)} className="w-full border p-2 rounded" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase">Refractive Advice</label>
                <input type="text" placeholder="e.g. constant distance wear" value={glassesRemarks} onChange={e=>setGlassesRemarks(e.target.value)} className="w-full border p-2 rounded" />
              </div>
            </div>
          </div>

          {/* Ophthalmic Rx Prescription Pad (Medicines & drops) */}
          <div className="bg-white border border-slate-200 rounded-[24px] p-6 shadow-[0_4px_24px_rgba(0,0,0,0.015)] space-y-4">
            <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-xl bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shadow-md shadow-blue-500/20">5</span>
              Ophthalmic Medication & Drops (Rx)
            </h3>

            {/* Added drugs inventory table */}
            {prescribedMeds.length > 0 && (
              <div className="border border-slate-100 rounded-xl overflow-hidden text-xs max-h-[220px] overflow-y-auto custom-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 font-bold text-slate-600">
                      <th className="p-2.5">Medication/Drop Name</th>
                      <th className="p-2.5">Dosage</th>
                      <th className="p-2.5">Frequency</th>
                      <th className="p-2.5">Duration</th>
                      <th className="p-2.5 text-center">Qty (Units)</th>
                      <th className="p-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {prescribedMeds.map((med) => (
                      <tr key={med.id}>
                        <td className="p-2.5 font-bold text-slate-800">{med.name}</td>
                        <td className="p-2.5">{med.dosage}</td>
                        <td className="p-2.5">{med.frequency}</td>
                        <td className="p-2.5 font-mono">{med.duration}</td>
                        <td className="p-2.5 text-center font-bold">{med.quantity || 1}</td>
                        <td className="p-2.5">
                          <button
                            type="button"
                            onClick={() => handleRemoveMedicine(med.id)}
                            className="text-rose-600 hover:text-rose-800"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Quick drug picker form row */}
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-4">
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest block">Add prescription item</span>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-600">Select supply or enter custom</label>
                  <select
                    value={medSelectId}
                    onChange={(e) => setMedSelectId(e.target.value)}
                    className="w-full p-2 rounded border bg-white border-slate-200"
                  >
                    <option value="">-- Choose Clinic Inventory Medicine --</option>
                    {inventory.filter(i => i.category === 'medicines' || i.category === 'drops').map(i => (
                      <option key={i.id} value={i.id}>{i.name} ({i.stockCount} in stock)</option>
                    ))}
                    <option value="custom">-- Enter Custom Medication Name --</option>
                  </select>
                </div>

                {medSelectId === 'custom' && (
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[11px] font-bold text-slate-600">Custom Medication Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Tears Natural II"
                      value={customMedName}
                      onChange={(e) => setCustomMedName(e.target.value)}
                      className="w-full p-2 border rounded bg-white"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Dosage</label>
                  <input type="text" value={medDosage} onChange={e=>setMedDosage(e.target.value)} className="w-full p-2 border rounded bg-white" />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Frequency</label>
                  <input type="text" value={medFrequency} onChange={e=>setMedFrequency(e.target.value)} className="w-full p-2 border rounded bg-white" />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Duration</label>
                  <input type="text" value={medDuration} onChange={e=>setMedDuration(e.target.value)} className="w-full p-2 border rounded bg-white" />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Qty (Units) *</label>
                  <input 
                    type="number" 
                    min={1} 
                    value={medQty} 
                    onChange={e=>setMedQty(Math.max(1, parseInt(e.target.value) || 1))} 
                    className="w-full p-2 border rounded bg-white font-bold" 
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-600">Instill Instructions</label>
                  <input type="text" value={medInstructions} onChange={e=>setMedInstructions(e.target.value)} className="w-full p-2 border rounded bg-white" />
                </div>

                <div className="sm:col-span-2 flex items-end">
                  <button
                    type="button"
                    onClick={handleAddMedicine}
                    className="w-full py-2 bg-slate-900 text-white rounded text-xs font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    Approve & Prescribe
                  </button>
                </div>
              </div>
            </div>
          </div>



          {/* Clinical notes and General advice */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-2">
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block">Bespoke Clinical Advice / Notes</label>
            <textarea
              placeholder="e.g. Patient advised to wear UV sunglasses, do 20-20-20 rule during screen usage, refer for visual fields in 3 days..."
              rows={3}
              value={formGeneralNotes}
              onChange={(e) => setFormGeneralNotes(e.target.value)}
              className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200"
            />
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors shadow-md shadow-blue-700/20"
            >
              {activeSubView === 'edit' ? 'Save Changes' : 'Verify & Save Diagnosis Report'}
            </button>
            <button
              type="button"
              onClick={() => {
                resetFormInputs();
                setActiveSubView('list');
              }}
              className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all"
            >
              Discard Changes
            </button>
          </div>
        </form>
      )}

      {/* VIEW 3: PRINTABLE DIAGNOSIS PAD */}
      {activeSubView === 'view' && activeReport && (
        <div className="space-y-6">
          
          {/* Top action bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between print:hidden">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setActiveSubView('list');
                  setSelectedReportId(null);
                }}
                className="px-3.5 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-600 transition-colors"
              >
                Back to Archive
              </button>
              {!activeReport.isConfirmed && (
                <button
                  onClick={() => handleEditClick(activeReport)}
                  className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit Prescription
                </button>
              )}
            </div>
            
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full text-xs font-bold shadow-sm flex items-center gap-2 transition-all"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF (Letterhead)
            </button>
          </div>

          {/* Letterhead Prescription Document Container */}
          <div className="prescription-letterhead bg-white border border-slate-200 rounded-2xl shadow p-8 md:p-12 max-w-4xl mx-auto text-left space-y-8 leading-relaxed text-slate-950 relative border-t-8 border-t-blue-600 print:border-none print:shadow-none print:p-0">
            
            {/* 1. Primary letterhead header */}
            <div className="border-b-2 border-slate-900 pb-4 flex flex-col items-center text-center gap-1.5">
              <h1 className="text-xl font-extrabold tracking-tight text-slate-950">DR. EVELYN VANCE'S OCULAR CARE CENTER</h1>
              <p className="text-[11px] font-black text-blue-600 uppercase tracking-widest">MBBS, MS, DNB (Ophthalmology) • Anterior Segment Microsurgeon</p>
              <p className="text-[11px] text-slate-500 font-medium">Reg No. KMC-10492 • Hospital Registration No. BLR-EYE-45</p>
              <div className="text-[11px] text-slate-500 font-semibold flex flex-wrap justify-center gap-x-3 gap-y-0.5 mt-1 border-t border-slate-100 pt-1.5 w-full">
                <span>104 Green Glen Layout, Bangalore</span>
                <span className="text-slate-300">•</span>
                <span>Phone: +91 98765 43210</span>
                <span className="text-slate-300">•</span>
                <span>Email: clinics@ocularcare.com</span>
              </div>
            </div>

            {/* 2. Patient Demographics Pad */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-3 border-b border-slate-200 text-xs bg-slate-50 p-4 rounded-xl print:p-4 print:bg-slate-50/50 print:border print:border-slate-200">
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Patient Name</span>
                <strong className="text-slate-900 text-sm">{activeReport.patientName}</strong>
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">ID & Demographics</span>
                <p className="font-semibold text-slate-800">{activeReport.patientId} • {activeReport.patientGender}, {activeReport.patientAge} Yrs</p>
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Date of Exam</span>
                <p className="font-semibold text-slate-800">{activeReport.date}</p>
              </div>
              {activeReportPatient?.medicalHistory && activeReportPatient.medicalHistory.length > 0 && (
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Systemic Hazards</span>
                  <p className="font-semibold text-rose-800">{activeReportPatient.medicalHistory.join(', ')}</p>
                </div>
              )}
            </div>

            {/* 3. Clinical Complaints & Diagnosis */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Chief Complaints</h4>
                <p className="text-sm text-slate-800">{activeReport.complaints}</p>
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Clinical Diagnosis</h4>
                <p className="text-sm font-bold text-slate-950">{activeReport.diagnosis}</p>
              </div>
            </div>

            {/* 4. Visual Acuity & Refraction results */}
            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ocular Visual Acuity Checks</h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden text-[11.5px]">
                <table className="w-full text-left border-collapse border border-slate-200">
                  <thead>
                    <tr className="bg-slate-50/70 border-b border-slate-200 font-bold text-slate-700 uppercase tracking-wider">
                      <th className="p-2.5 border-r border-slate-200 font-semibold text-[11px]">Eye Segment</th>
                      <th className="p-2.5 border-r border-slate-200 font-semibold text-center text-[11px]">Dist. Unaided</th>
                      <th className="p-2.5 border-r border-slate-200 font-semibold text-center text-[11px]">Dist. Aided</th>
                      <th className="p-2.5 border-r border-slate-200 font-semibold text-center text-[11px]">Sph (D)</th>
                      <th className="p-2.5 border-r border-slate-200 font-semibold text-center text-[11px]">Cyl (D)</th>
                      <th className="p-2.5 border-r border-slate-200 font-semibold text-center text-[11px]">Axis (°)</th>
                      <th className="p-2.5 font-semibold text-center text-[11px]">Add (D)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    <tr className="border-b border-slate-200 hover:bg-slate-50/40">
                      <td className="p-2.5 font-bold border-r border-slate-200 bg-blue-50/10 text-slate-900">Right Eye (OD)</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.visualAcuity.rightEye.unaidedDistance}</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.visualAcuity.rightEye.aidedDistance}</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.visualAcuity.rightEye.sph || '—'}</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.visualAcuity.rightEye.cyl || '—'}</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.visualAcuity.rightEye.axis || '—'}</td>
                      <td className="p-2.5 text-center font-medium">{activeReport.visualAcuity.rightEye.add || '—'}</td>
                    </tr>
                    <tr className="hover:bg-slate-50/40">
                      <td className="p-2.5 font-bold border-r border-slate-200 bg-teal-50/10 text-slate-900">Left Eye (OS)</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.visualAcuity.leftEye.unaidedDistance}</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.visualAcuity.leftEye.aidedDistance}</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.visualAcuity.leftEye.sph || '—'}</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.visualAcuity.leftEye.cyl || '—'}</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.visualAcuity.leftEye.axis || '—'}</td>
                      <td className="p-2.5 text-center font-medium">{activeReport.visualAcuity.leftEye.add || '—'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* 5. Fluid Pressures & Exams (optional) */}
            {(activeReport.iop || activeReport.slitLamp || activeReport.fundus) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 text-xs">
                {/* Pressures and Slitlamp */}
                <div className="space-y-3">
                  {activeReport.iop && (
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Intraocular Fluid Pressure</h4>
                      <p className="text-slate-800">
                        OD: <strong>{activeReport.iop.rightEye} mmHg</strong> • OS: <strong>{activeReport.iop.leftEye} mmHg</strong> <span className="text-[11px] text-slate-500">({activeReport.iop.method})</span>
                      </p>
                    </div>
                  )}
                  {activeReport.slitLamp && (
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Slit-Lamp Biomicroscopy</h4>
                      <div className="text-[11.5px] space-y-1 text-slate-800">
                        <p><strong>OD Cornea/Lens:</strong> {activeReport.slitLamp.rightEye.cornea} / {activeReport.slitLamp.rightEye.lens}</p>
                        <p><strong>OS Cornea/Lens:</strong> {activeReport.slitLamp.leftEye.cornea} / {activeReport.slitLamp.leftEye.lens}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Fundus retina check */}
                {activeReport.fundus && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Fundoscopy Posterior Segments</h4>
                    <div className="text-[11.5px] space-y-1 text-slate-800">
                      <p><strong>OD Disc & Retina:</strong> {activeReport.fundus.rightEye.opticDisc} • {activeReport.fundus.rightEye.macula}</p>
                      <p><strong>OS Disc & Retina:</strong> {activeReport.fundus.leftEye.opticDisc} • {activeReport.fundus.leftEye.macula}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 6. Refractive Prescription Glasses details */}
            {activeReport.glassesPrescription && (
              <div className="space-y-2 pt-3">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Prescribed Spectacle Corrective Parameters</h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden text-[11.5px]">
                  <table className="w-full text-left border-collapse border border-slate-200">
                    <thead>
                      <tr className="bg-slate-50/70 border-b border-slate-200 font-bold text-slate-700 uppercase tracking-wider">
                        <th className="p-2.5 border-r border-slate-200 font-semibold text-[11px]">Spectacles Eye</th>
                        <th className="p-2.5 border-r border-slate-200 font-semibold text-center text-[11px]">Spherical</th>
                        <th className="p-2.5 border-r border-slate-200 font-semibold text-center text-[11px]">Cylindrical</th>
                        <th className="p-2.5 border-r border-slate-200 font-semibold text-center text-[11px]">Axis Angle</th>
                        <th className="p-2.5 border-r border-slate-200 font-semibold text-center text-[11px]">Addition</th>
                        <th className="p-2.5 font-semibold text-center text-[11px]">Visual Acuity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-800">
                      <tr className="border-b border-slate-200 hover:bg-slate-50/40">
                        <td className="p-2.5 font-bold border-r border-slate-200 bg-blue-50/10 text-slate-900">Right Eye (OD)</td>
                        <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.glassesPrescription.rightEye.sph || '—'}</td>
                        <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.glassesPrescription.rightEye.cyl || '—'}</td>
                        <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.glassesPrescription.rightEye.axis || '—'}</td>
                        <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.glassesPrescription.rightEye.add || '—'}</td>
                        <td className="p-2.5 text-center font-medium">{activeReport.glassesPrescription.rightEye.va || '6/6'}</td>
                      </tr>
                      <tr className="hover:bg-slate-50/40">
                        <td className="p-2.5 font-bold border-r border-slate-200 bg-teal-50/10 text-slate-900">Left Eye (OS)</td>
                        <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.glassesPrescription.leftEye.sph || '—'}</td>
                        <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.glassesPrescription.leftEye.cyl || '—'}</td>
                        <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.glassesPrescription.leftEye.axis || '—'}</td>
                        <td className="p-2.5 border-r border-slate-200 text-center font-medium">{activeReport.glassesPrescription.leftEye.add || '—'}</td>
                        <td className="p-2.5 text-center font-medium">{activeReport.glassesPrescription.leftEye.va || '6/6'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-slate-700 pt-1">
                  <p>Interpupillary Distance (IPD): <strong className="text-slate-900">{activeReport.glassesPrescription.ipd || '63 mm'}</strong></p>
                  <p>Recommended Lens Solution: <strong className="text-slate-900">{activeReport.glassesPrescription.lensType}</strong></p>
                  {activeReport.glassesPrescription.remarks && (
                    <p className="col-span-2 text-[11px] text-slate-500 italic">Advice: {activeReport.glassesPrescription.remarks}</p>
                  )}
                </div>
              </div>
            )}

            {/* 7. Clinical Drug Rx (Prescribed Medications and drops) */}
            {activeReport.medicinePrescription && activeReport.medicinePrescription.length > 0 && (
              <div className="space-y-3 pt-3">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                  <span className="text-lg font-black tracking-tight">Rx</span>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Therapeutic Medication & Eye Drops</h4>
                </div>

                <div className="space-y-3">
                  {activeReport.medicinePrescription.map((med, i) => (
                    <div key={i} className="flex items-start justify-between text-xs border-b border-slate-100 pb-2">
                      <div>
                        <strong className="text-slate-950 text-sm">{i + 1}. {med.name}</strong>
                        <span className="text-[11px] ml-2 text-slate-500 font-extrabold bg-slate-100 border px-1.5 py-0.5 rounded uppercase">Qty: {med.quantity || 1}</span>
                        <p className="text-slate-500 text-[11px] mt-0.5">Instructions: {med.instructions || 'Instill in both eyes regularly'}</p>
                      </div>
                      <div className="text-right text-[11px] text-slate-800">
                        <p className="font-bold">{med.dosage} • {med.frequency}</p>
                        <p className="text-slate-500">Duration: {med.duration}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 8. Custom Field additions */}
            {activeReport.customFields && activeReport.customFields.length > 0 && (
              <div className="space-y-3 pt-3">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Clinical Extensions & Ancillary Tests</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {activeReport.customFields.map((cf, i) => (
                    <div key={i} className="bg-slate-50 p-3 rounded-lg border">
                      <span className="text-[11px] text-slate-500 uppercase tracking-wide block font-bold">{cf.label}</span>
                      <strong className="text-slate-800">{cf.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 9. General notes and warnings */}
            {activeReport.generalNotes && (
              <div className="pt-4 border-t border-slate-200 space-y-1">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Physician's Therapeutic Advice</h4>
                <p className="text-xs leading-relaxed italic">"{activeReport.generalNotes}"</p>
              </div>
            )}

            {/* 10. Letters Signature block */}
            <div className="pt-16 flex justify-between items-end text-xs">
              <div className="text-slate-600 font-semibold text-[11px]">
                <p>Ocular Care Hospital Diagnostic Summary</p>
                <p>Timestamp: {activeReport.date} 13:00</p>
              </div>
              <div className="text-right space-y-1.5">
                <div className="w-40 border-b border-slate-900 pb-2">
                  {/* Signature graphic/placeholder */}
                  <span className="text-slate-600 text-[11px] block italic text-center">Dr. Evelyn Vance (MD)</span>
                </div>
                <strong className="text-slate-900 uppercase">Consultant Ophthalmologist</strong>
                <p className="text-[11px] text-slate-500">Bangalore Ocular Center</p>
              </div>
            </div>
          </div>

          {/* Confirm prescription section at the bottom of the preview */}
          {!activeReport.isConfirmed && (
            <div className="bg-blue-50 border border-blue-100 rounded-[20px] p-5 flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 print:hidden">
              <div className="text-left space-y-1">
                <h4 className="text-sm font-bold text-blue-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-blue-700" />
                  Finalize & Confirm Prescription
                </h4>
                <p className="text-[11px] text-blue-700">
                  Confirming will lock this prescription (making it read-only) and deduct the prescribed quantities of medicines from the live inventory stock.
                </p>
              </div>
              <button
                onClick={() => {
                  setConfirmingReportId(activeReport.id);
                  setShowConfirmModal(true);
                }}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 cursor-pointer flex items-center gap-1.5 hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <Check className="w-4 h-4" />
                Confirm Prescription
              </button>
            </div>
          )}
          
          {activeReport.isConfirmed && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-[20px] p-4 flex items-center gap-3 mt-6 print:hidden">
              <Check className="w-5 h-5 text-emerald-600" />
              <p className="text-xs text-emerald-800 font-semibold">
                This prescription is confirmed and finalized. Stock levels have been adjusted, and editing is locked.
              </p>
            </div>
          )}

          {/* Custom Interactive Finalization Modal Overlay */}
          {showConfirmModal && typeof document !== 'undefined' && document.body && createPortal(
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm text-left">
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative space-y-5 animate-scale-up">
                <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-150">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-slate-950">Is this prescription finalized?</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Confirming will lock further modifications to this report, update the patient ledger records, and deduct the prescribed quantities of medicines from your live inventory.
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowConfirmModal(false)}
                    className="flex-1 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (confirmingReportId && onConfirmReport) {
                        try {
                          await onConfirmReport(confirmingReportId);
                          setShowConfirmModal(false);
                          setShowSuccessToast(true);
                          setTimeout(() => setShowSuccessToast(false), 3500);
                        } catch (err) {
                          // error is handled inside onConfirmReport
                        }
                      }
                    }}
                    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-100 cursor-pointer text-center"
                  >
                    Yes, Finalize Rx
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}

          {/* Custom Success Toast Notification */}
          {showSuccessToast && typeof document !== 'undefined' && document.body && createPortal(
            <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white border border-slate-800 rounded-2xl p-4 shadow-2xl flex items-center gap-3 animate-slide-in max-w-sm">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Check className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold">Prescription Finalized!</p>
                <p className="text-[11px] text-slate-600 font-medium">Inventory levels updated and report locked.</p>
              </div>
            </div>,
            document.body
          )}
        </div>
      )}


    </div>
  );
}
