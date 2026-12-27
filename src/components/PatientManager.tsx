/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Patient, ClinicalReport } from '../types';
import { 
  Search, Plus, User, FileText, Phone, MapPin, 
  Calendar, ChevronRight, Activity, ArrowLeft, Trash2, X, CheckCircle,
  Mail
} from 'lucide-react';
import { jsPDF } from 'jspdf';

interface PatientManagerProps {
  patients: Patient[];
  reports: ClinicalReport[];
  onAddPatient: (patient: Omit<Patient, 'id' | 'reports'>) => Promise<any>;
  onStartReportForPatient: (patientId: string) => void;
  onDeletePatient?: (id: string) => void;
  onUpdatePatient?: (patient: Patient) => void;
}

export default function PatientManager({
  patients,
  reports,
  onAddPatient,
  onStartReportForPatient,
  onDeletePatient,
  onUpdatePatient
}: PatientManagerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  // Add Patient Form State
  const [newPatient, setNewPatient] = useState({
    name: '',
    age: '',
    gender: 'Male' as Patient['gender'],
    phone: '',
    email: '',
    address: '',
    medicalHistoryInput: '',
    notes: ''
  });

  // Edit Patient Form State
  const [editPatientData, setEditPatientData] = useState({
    id: '',
    name: '',
    age: '',
    gender: 'Male' as Patient['gender'],
    phone: '',
    email: '',
    address: '',
    medicalHistoryInput: '',
    notes: '',
    registrationDate: '',
    reports: [] as string[]
  });

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPatientData.name || !editPatientData.age || !editPatientData.phone) return;

    const historyArray = editPatientData.medicalHistoryInput
      ? editPatientData.medicalHistoryInput.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    setIsSubmitting(true);
    try {
      if (onUpdatePatient) {
        await onUpdatePatient({
          id: editPatientData.id,
          name: editPatientData.name,
          age: parseInt(editPatientData.age) || 30,
          gender: editPatientData.gender,
          phone: editPatientData.phone,
          email: editPatientData.email,
          address: editPatientData.address,
          medicalHistory: historyArray,
          notes: editPatientData.notes,
          registrationDate: editPatientData.registrationDate,
          reports: editPatientData.reports
        });
      }
      setIsEditing(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const [registeredPatient, setRegisteredPatient] = useState<{
    id: string;
    name: string;
    phone: string;
    registrationDate: string;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatient.name || !newPatient.age || !newPatient.phone) return;

    // Process medical history
    const historyArray = newPatient.medicalHistoryInput
      ? newPatient.medicalHistoryInput.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    setIsSubmitting(true);
    try {
      const regDate = new Date().toISOString().split('T')[0];
      const result = await onAddPatient({
        name: newPatient.name,
        age: parseInt(newPatient.age) || 30,
        gender: newPatient.gender,
        phone: newPatient.phone,
        email: newPatient.email,
        address: newPatient.address,
        medicalHistory: historyArray,
        notes: newPatient.notes,
        registrationDate: regDate
      });

      if (result && result.id) {
        setRegisteredPatient({
          id: result.id,
          name: newPatient.name,
          phone: newPatient.phone,
          registrationDate: regDate
        });
      }
    } catch (err: any) {
      console.error("Error adding patient:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseConfirmation = () => {
    setRegisteredPatient(null);
    setNewPatient({
      name: '',
      age: '',
      gender: 'Male',
      phone: '',
      email: '',
      address: '',
      medicalHistoryInput: '',
      notes: ''
    });
    setShowAddForm(false);
  };

  const downloadRegistrationSlip = () => {
    if (!registeredPatient) return;
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    const primaryColor = [30, 58, 138]; // slate-900 / blue-900
    const lightGray = [241, 245, 249]; // slate-100

    // Header
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 40, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("OCULAR CARE CENTER", 20, 25);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Advanced Diagnostics & Vision Therapy", 20, 32);

    const today = new Date().toLocaleDateString();
    doc.setFontSize(9);
    doc.text(`Issued: ${today}`, 160, 25);

    // Registration Title
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("OFFICIAL PATIENT REGISTRATION SLIP", 20, 55);

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.5);
    doc.line(20, 58, 190, 58);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);

    doc.text("Patient Name:", 20, 68);
    doc.text("Registration ID:", 20, 76);
    doc.text("Phone Number:", 20, 84);
    doc.text("Registration Date:", 20, 92);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    doc.text(registeredPatient.name, 65, 68);
    
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 58, 138);
    doc.text(registeredPatient.id, 65, 76);
    
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    doc.text(registeredPatient.phone, 65, 84);
    doc.text(registeredPatient.registrationDate, 65, 92);

    // Note Block
    const yOffset = 110;
    doc.setFillColor(lightGray[0], lightGray[1], lightGray[2]);
    doc.rect(20, yOffset, 170, 25, "F");

    doc.setTextColor(71, 85, 105);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("Important Information:", 25, yOffset + 6);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text("• This registration number belongs uniquely to this patient record.", 25, yOffset + 12);
    doc.text("• Use this ID to book, reschedule, or lookup diagnostic reports in the future.", 25, yOffset + 18);

    doc.save(`ocular-registration-${registeredPatient.id}.pdf`);
  };

  // Filter patients
  const filteredPatients = patients.filter(p => {
    const q = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.phone.includes(q) ||
      p.id.toLowerCase().includes(q)
    );
  });

  const activePatient = patients.find(p => p.id === selectedPatientId);
  const activePatientReports = activePatient
    ? reports.filter(r => r.patientId === activePatient.id).sort((a,b) => b.date.localeCompare(a.date))
    : [];

  const isSplitLayout = !!selectedPatientId || showAddForm;

  const colorSchemes = [
    {
      bg: 'bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/30',
      hoverBg: 'hover:from-blue-50 hover:to-indigo-50',
      border: 'border-blue-100/70 hover:border-blue-300',
      badge: 'bg-blue-100 text-blue-800',
      iconBg: 'bg-blue-600',
      textAccent: 'text-blue-900 border-blue-200',
      labelAccent: 'text-blue-700/80'
    },
    {
      bg: 'bg-gradient-to-br from-teal-50/60 via-white to-emerald-50/30',
      hoverBg: 'hover:from-teal-50 hover:to-emerald-50',
      border: 'border-teal-100/70 hover:border-teal-300',
      badge: 'bg-teal-100 text-teal-800',
      iconBg: 'bg-teal-600',
      textAccent: 'text-teal-900 border-teal-200',
      labelAccent: 'text-teal-700/80'
    },
    {
      bg: 'bg-gradient-to-br from-purple-50/60 via-white to-fuchsia-50/30',
      hoverBg: 'hover:from-purple-50 hover:to-fuchsia-50',
      border: 'border-purple-100/70 hover:border-purple-300',
      badge: 'bg-purple-100 text-purple-800',
      iconBg: 'bg-purple-600',
      textAccent: 'text-purple-900 border-purple-200',
      labelAccent: 'text-purple-700/80'
    },
    {
      bg: 'bg-gradient-to-br from-amber-50/60 via-white to-orange-50/30',
      hoverBg: 'hover:from-amber-50 hover:to-orange-50',
      border: 'border-amber-100/70 hover:border-amber-300',
      badge: 'bg-amber-100 text-amber-800',
      iconBg: 'bg-amber-600',
      textAccent: 'text-amber-900 border-amber-200',
      labelAccent: 'text-amber-700/80'
    }
  ];

  const getScheme = (id: string) => {
    let sum = 0;
    for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
    return colorSchemes[sum % colorSchemes.length];
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left font-sans">
      
      {/* LEFT COLUMN: Search & Patient List */}
      {!isSplitLayout && (
        <div className="lg:col-span-12 bg-white border-2 border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col min-h-[750px]">
        {/* Search Header */}
        <div className="p-5 border-b border-slate-200 space-y-3.5 bg-slate-50">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/25 shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-950 text-lg tracking-tight">Patient Case Directory</h3>
                <p className="text-xs text-slate-700 font-medium">Manage registered patient files, medical history, and visit records.</p>
              </div>
            </div>
            <button
              onClick={() => {
                setSelectedPatientId(null);
                setRegisteredPatient(null);
                setShowAddForm(true);
              }}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold transition-colors flex items-center gap-1.5 shadow-md shadow-indigo-600/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Register Patient
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-3.5 top-3 text-slate-600 w-4 h-4" />
            <input
              type="text"
              placeholder="Search by name, ID, or phone number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs bg-white text-slate-900 placeholder-slate-500 pl-10 pr-4 py-2.5 rounded-xl border-2 border-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
            />
          </div>
        </div>

        {/* Directory List */}
        <div className={`flex-1 p-4 bg-slate-50/20 ${
          isSplitLayout 
            ? 'space-y-3 flex flex-col max-h-[410px] overflow-y-auto custom-scrollbar pr-1' 
            : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-5'
        }`}>
          {filteredPatients.length === 0 ? (
            <div className="p-8 text-center text-slate-600 space-y-1 col-span-full">
              <User className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold">No patient records found</p>
              <p className="text-[11px]">Clear search query or register a new card.</p>
            </div>
          ) : (
            filteredPatients.map(patient => {
              const isActive = selectedPatientId === patient.id;
              
              if (isSplitLayout) {
                // Split column compact view
                return (
                  <button
                    key={patient.id}
                    onClick={() => {
                      setShowAddForm(false);
                      setSelectedPatientId(patient.id);
                    }}
                    className={`p-4 flex items-center justify-between text-left rounded-2xl border transition-all duration-300 transform cursor-pointer group ${
                      isActive 
                        ? 'bg-gradient-to-r from-blue-50/85 to-indigo-50/85 border-blue-500 shadow-md shadow-blue-500/5 translate-x-1' 
                        : 'bg-white hover:bg-slate-50/80 hover:shadow-md hover:-translate-y-0.5 border-slate-200/60'
                    }`}
                  >
                    <div className="space-y-1.5 pr-3">
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded border transition-colors ${
                          isActive 
                            ? 'bg-blue-100/60 border-blue-300 text-blue-700 font-extrabold' 
                            : 'bg-slate-100 border-slate-200 text-slate-500'
                        }`}>
                          {patient.id}
                        </span>
                        <h4 className={`font-bold text-xs sm:text-sm transition-colors ${
                          isActive ? 'text-blue-900 font-extrabold' : 'text-slate-800'
                        }`}>{patient.name}</h4>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                        <span className="font-semibold">{patient.phone}</span>
                        <span className="text-slate-300">•</span>
                        <span>{patient.gender}, {patient.age}y</span>
                      </div>
                    </div>
                    <div className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all duration-300 flex-shrink-0 ${
                      isActive 
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' 
                        : 'bg-slate-50 text-slate-500 group-hover:bg-blue-600 group-hover:text-white group-hover:scale-105 group-hover:shadow-sm'
                    }`}>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </button>
                );
              } else {
                // Dashboard rich layout view with color schemes
                const scheme = getScheme(patient.id);
                const initials = patient.name
                  .split(' ')
                  .map(n => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2);

                const patientReports = reports.filter(r => r.patientId === patient.id);

                return (
                  <div
                    key={patient.id}
                    onClick={() => {
                      setShowAddForm(false);
                      setSelectedPatientId(patient.id);
                    }}
                    className={`p-5 rounded-[24px] border transition-all duration-300 transform cursor-pointer group flex flex-col justify-between h-64 ${scheme.bg} ${scheme.border} hover:shadow-xl hover:-translate-y-1 shadow-[0_4px_20px_rgba(0,0,0,0.015)]`}
                  >
                    <div>
                      {/* Top Row: Avatar, ID, Actions */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-white shadow-md ${scheme.iconBg} text-xs transition-transform group-hover:scale-110 duration-300`}>
                            {initials}
                          </div>
                          <div>
                            <span className={`text-[11px] font-mono font-extrabold px-2 py-0.5 rounded-full border bg-white ${scheme.textAccent}`}>
                              {patient.id}
                            </span>
                          </div>
                        </div>
                        <div className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all duration-300 bg-white border border-slate-200/50 text-slate-500 group-hover:bg-blue-600 group-hover:text-white group-hover:border-transparent group-hover:scale-105 shadow-sm`}>
                          <ChevronRight className="w-4 h-4" />
                        </div>
                      </div>

                      {/* Patient Name & Basic Info */}
                      <div className="mt-4 space-y-1">
                        <h4 className="font-extrabold text-base text-slate-800 tracking-tight leading-tight group-hover:text-blue-700 transition-colors">
                          {patient.name}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 font-semibold">
                          <span className="bg-white/70 px-1.5 py-0.5 rounded border border-slate-200/50">{patient.gender}</span>
                          <span>•</span>
                          <span>{patient.age} years old</span>
                        </div>
                      </div>

                      {/* Detailed Fields */}
                      <div className="mt-3.5 space-y-1.5 text-[11px] text-slate-655 font-medium">
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-500" />
                          <span>{patient.phone}</span>
                        </div>
                        {patient.email && (
                          <div className="flex items-center gap-1.5 truncate">
                            <Mail className="w-3.5 h-3.5 text-slate-500" />
                            <span className="truncate">{patient.email}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Medical History Tags & Footer Counts */}
                    <div className="pt-3.5 border-t border-slate-200/50 mt-auto flex items-center justify-between">
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 font-semibold">
                        <Calendar className="w-3.5 h-3.5 text-slate-600" />
                        <span className="text-[11px]">Reg: {patient.registrationDate}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 font-semibold">
                        <FileText className="w-3.5 h-3.5 text-slate-500" />
                        <span className="text-[11px] font-bold text-slate-700 bg-white border border-slate-200/80 px-2 py-0.5 rounded">
                          {patientReports.length} {patientReports.length === 1 ? 'Report' : 'Reports'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }
            })
          )}
        </div>
      </div>
      )}

      {/* RIGHT COLUMN: Patient Detail OR Add Patient Form */}
      {isSplitLayout && (selectedPatientId || showAddForm) && (
        <div className="lg:col-span-12 space-y-6 min-h-[750px]">
        {/* State 1: Register New Patient Form */}
        {showAddForm && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-6">
            {registeredPatient ? (
              /* SUCCESS CONFIRMATION DISPLAY */
              <div className="text-center py-6 space-y-6">
                <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow border border-emerald-100">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-slate-900">Patient Registered Successfully!</h3>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                    The registration ledger has saved the profile. Write down or print the unique registration number below.
                  </p>
                </div>
                
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 text-left divide-y divide-slate-100 max-w-sm mx-auto">
                  <div className="py-2.5 flex justify-between text-xs">
                    <span className="text-slate-600 font-semibold">Patient Name</span>
                    <span className="font-bold text-slate-800">{registeredPatient.name}</span>
                  </div>
                  <div className="py-2.5 flex justify-between text-xs">
                    <span className="text-slate-600 font-semibold">Registration ID</span>
                    <span className="font-extrabold text-blue-900 font-mono text-sm">{registeredPatient.id}</span>
                  </div>
                  <div className="py-2.5 flex justify-between text-xs">
                    <span className="text-slate-600 font-semibold">Phone Number</span>
                    <span className="font-bold text-slate-800">{registeredPatient.phone}</span>
                  </div>
                  <div className="py-2.5 flex justify-between text-xs">
                    <span className="text-slate-600 font-semibold">Registration Date</span>
                    <span className="font-bold text-slate-800">{registeredPatient.registrationDate}</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                  <button
                    onClick={downloadRegistrationSlip}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    Print Registration Slip
                  </button>
                  <button
                    onClick={handleCloseConfirmation}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-all cursor-pointer"
                  >
                    Close & Return
                  </button>
                </div>
              </div>
            ) : (
              /* REGISTRATION FORM */
              <>
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">New Patient Registration Form</h3>
                    <p className="text-xs text-slate-600">Fill details to generate a unique clinic patient number.</p>
                  </div>
                </div>

                <form onSubmit={handleAddSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-7 space-y-1">
                      <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Arjun Sharma"
                        value={newPatient.name}
                        onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
                        className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Age *</label>
                      <input
                        type="number"
                        required
                        placeholder="e.g. 45"
                        value={newPatient.age}
                        onChange={(e) => setNewPatient({ ...newPatient, age: e.target.value })}
                        className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div className="md:col-span-3 space-y-1">
                      <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Gender *</label>
                      <select
                        value={newPatient.gender}
                        onChange={(e) => setNewPatient({ ...newPatient, gender: e.target.value as Patient['gender'] })}
                        className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none bg-white"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        placeholder="e.g. +91 98765 43210"
                        value={newPatient.phone}
                        onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                        className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Email Address</label>
                      <input
                        type="email"
                        placeholder="e.g. patient@email.com"
                        value={newPatient.email}
                        onChange={(e) => setNewPatient({ ...newPatient, email: e.target.value })}
                        className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Home Address</label>
                    <input
                      type="text"
                      placeholder="e.g. House No. 24, Outer Ring Road, Bangalore"
                      value={newPatient.address}
                      onChange={(e) => setNewPatient({ ...newPatient, address: e.target.value })}
                      className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Existing Medical Conditions (Comma separated)</label>
                    <input
                      type="text"
                      placeholder="e.g. Type-2 Diabetes, Hypertension, Glaucoma suspect"
                      value={newPatient.medicalHistoryInput}
                      onChange={(e) => setNewPatient({ ...newPatient, medicalHistoryInput: e.target.value })}
                      className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <span className="text-[11px] text-slate-600 block mt-1">Separate items with commas to render individual clinical hazard chips.</span>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">Internal Intake/Socioeconomic Notes</label>
                    <textarea
                      placeholder="e.g. Works as software designer, screen time high, glasses prescription is 3 years old..."
                      rows={3}
                      value={newPatient.notes}
                      onChange={(e) => setNewPatient({ ...newPatient, notes: e.target.value })}
                      className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors shadow-md shadow-blue-100 flex items-center justify-center cursor-pointer"
                  >
                    {isSubmitting ? (
                      <span className="w-4 h-4 border-2 border-white/35 border-t-white rounded-full animate-spin" />
                    ) : "Finalize & Register Patient Record"}
                  </button>
                </form>
              </>
            )}
          </div>
        )}

        {/* State 2: Patient Selected Detail View */}
        {activePatient && (
          <div className="space-y-6">
            {/* Back button */}
            <button
              onClick={() => setSelectedPatientId(null)}
              className="px-3.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer w-fit bg-white shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Patient Directory
            </button>

            {/* Core Patient Demographics Card */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-lg border border-blue-100/50 flex-shrink-0">
                    {activePatient.name.split(' ').map(n=>n[0]).join('')}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[11px] font-mono font-black text-slate-500 bg-slate-50 px-2 py-0.5 rounded border">
                        {activePatient.id}
                      </span>
                      <h3 className="font-extrabold text-slate-800 text-lg leading-none">{activePatient.name}</h3>
                    </div>
                    <p className="text-xs text-slate-500 font-semibold">{activePatient.gender}, {activePatient.age} years old</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 self-start sm:self-center">
                  <button
                    onClick={() => {
                      setEditPatientData({
                        id: activePatient.id,
                        name: activePatient.name,
                        age: activePatient.age.toString(),
                        gender: activePatient.gender,
                        phone: activePatient.phone,
                        email: activePatient.email || '',
                        address: activePatient.address || '',
                        medicalHistoryInput: activePatient.medicalHistory.join(', '),
                        notes: activePatient.notes || '',
                        registrationDate: activePatient.registrationDate,
                        reports: activePatient.reports
                      });
                      setIsEditing(true);
                    }}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border border-slate-200"
                  >
                    Edit Profile
                  </button>
                  <button
                    onClick={() => {
                      if (onDeletePatient) {
                        onDeletePatient(activePatient.id);
                        setSelectedPatientId(null);
                      }
                    }}
                    className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border border-rose-100/50"
                  >
                    Delete Patient
                  </button>
                  <button
                    onClick={() => onStartReportForPatient(activePatient.id)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full text-xs font-bold transition-all shadow-lg shadow-blue-100 flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    New Diagnosis Report
                  </button>
                </div>
              </div>

              {/* Direct Info Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">Contact Number</span>
                  <div className="flex items-center gap-2 text-slate-800 font-semibold">
                    <Phone className="w-4 h-4 text-slate-500" />
                    {activePatient.phone}
                  </div>
                </div>
                {activePatient.email && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">Email Address</span>
                    <p className="text-slate-800 font-semibold">{activePatient.email}</p>
                  </div>
                )}
                <div className="sm:col-span-2 space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">Home Address</span>
                  <div className="flex items-center gap-2 text-slate-800 font-medium">
                    <MapPin className="w-4 h-4 text-slate-500 flex-shrink-0" />
                    {activePatient.address}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">Registered Date</span>
                  <div className="flex items-center gap-2 text-slate-800 font-medium">
                    <Calendar className="w-4 h-4 text-slate-500" />
                    {activePatient.registrationDate}
                  </div>
                </div>
              </div>

              {/* Patient Hazards / Medical History */}
              <div className="space-y-2 border-t border-slate-50 pt-4">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">Critical Medical Hazards</span>
                <div className="flex flex-wrap gap-1.5">
                  {activePatient.medicalHistory.length === 0 ? (
                    <span className="text-xs text-slate-500 font-semibold italic">No historical systemic hazards flagged.</span>
                  ) : (
                    activePatient.medicalHistory.map((hist, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-800 bg-rose-50 border border-rose-100 px-3 py-1 rounded-lg">
                        <Activity className="w-3.5 h-3.5 text-rose-600" />
                        {hist}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Private Notes */}
              {activePatient.notes && (
                <div className="space-y-2 border-t border-slate-50 pt-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">Internal Intake Notes</span>
                  <p className="text-xs text-slate-650 leading-relaxed font-medium">{activePatient.notes}</p>
                </div>
              )}
            </div>

            {/* Historic Reports Log */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4 text-left">
              <h4 className="font-bold text-slate-900 text-sm">Clinical Visit History</h4>
              
              <div className="space-y-4 max-h-[480px] overflow-y-auto custom-scrollbar pr-1">
                {activePatientReports.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 border border-dashed border-slate-200 rounded-xl space-y-1">
                    <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-xs font-semibold">No historic clinical records logged.</p>
                    <p className="text-[11px] text-slate-500">Use the button above to generate their first report.</p>
                  </div>
                ) : (
                  activePatientReports.map(report => (
                    <div key={report.id} className="border border-slate-100 rounded-xl p-4 hover:shadow-sm transition-all text-xs space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-50 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-500 bg-slate-50 border px-1.5 py-0.5 rounded">{report.id}</span>
                          <span className="font-bold text-slate-800">{report.date}</span>
                        </div>
                        <span className="text-slate-500 font-semibold">{report.doctorName}</span>
                      </div>
 
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">Patient Complaints</span>
                          <p className="text-slate-700 font-medium leading-relaxed">{report.complaints}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">Primary Clinical Diagnosis</span>
                          <p className="text-slate-900 font-bold leading-relaxed">{report.diagnosis}</p>
                        </div>
                      </div>

                      {/* Vision and pressure specs quick render */}
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">Vision (Aided)</span>
                          <p className="text-slate-700 font-semibold">
                            OD (RE): <strong className="text-slate-900">{report.visualAcuity.rightEye.aidedDistance}</strong> • OS (LE): <strong className="text-slate-900">{report.visualAcuity.leftEye.aidedDistance}</strong>
                          </p>
                        </div>
                        {report.iop && (
                          <div className="space-y-1">
                            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">Intraocular Pressure</span>
                            <p className="text-slate-700 font-semibold">
                              OD: <strong className="text-slate-900">{report.iop.rightEye} mmHg</strong> • OS: <strong className="text-slate-900">{report.iop.leftEye} mmHg</strong>
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      )}

      {/* EDIT PATIENT MODAL OVERLAY */}
      {isEditing && typeof document !== 'undefined' && document.body && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm text-left">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl relative space-y-6 animate-scale-up">
            <button 
              type="button" 
              onClick={() => setIsEditing(false)}
              className="absolute top-4 right-4 p-2 text-slate-600 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-slate-950 tracking-tight">Edit Patient Profile</h3>
              <p className="text-xs text-slate-500">Update demographics, contact info, and medical hazards list.</p>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Full Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={editPatientData.name} 
                    onChange={e => setEditPatientData({...editPatientData, name: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Age *</label>
                  <input 
                    type="number" 
                    required 
                    value={editPatientData.age} 
                    onChange={e => setEditPatientData({...editPatientData, age: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Gender *</label>
                  <select 
                    value={editPatientData.gender} 
                    onChange={e => setEditPatientData({...editPatientData, gender: e.target.value as any})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Phone Number *</label>
                  <input 
                    type="text" 
                    required 
                    value={editPatientData.phone} 
                    onChange={e => setEditPatientData({...editPatientData, phone: e.target.value})} 
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Email Address</label>
                <input 
                  type="email" 
                  value={editPatientData.email} 
                  onChange={e => setEditPatientData({...editPatientData, email: e.target.value})} 
                  className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Home Address</label>
                <input 
                  type="text" 
                  value={editPatientData.address} 
                  onChange={e => setEditPatientData({...editPatientData, address: e.target.value})} 
                  className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Medical History (comma separated)</label>
                <input 
                  type="text" 
                  placeholder="e.g. Hypertension, Diabetes" 
                  value={editPatientData.medicalHistoryInput} 
                  onChange={e => setEditPatientData({...editPatientData, medicalHistoryInput: e.target.value})} 
                  className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Special Clinical Notes</label>
                <textarea 
                  rows={2} 
                  value={editPatientData.notes} 
                  onChange={e => setEditPatientData({...editPatientData, notes: e.target.value})} 
                  className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" 
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button 
                  type="button" 
                  onClick={() => setIsEditing(false)} 
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-100 flex items-center justify-center cursor-pointer"
                >
                  Save Profile Updates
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
