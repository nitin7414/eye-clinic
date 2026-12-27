/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, Clock, Phone, MapPin, Award, CheckCircle, 
  ChevronRight, Sparkles, AlertCircle, Home, Activity, User, FileText, Check
} from 'lucide-react';
import { Appointment } from '../types';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { jsPDF } from 'jspdf';

interface WebsiteViewProps {
  onBookAppointment: (appointment: Omit<Appointment, 'id' | 'status'>) => Promise<any>;
  appointments: Appointment[];
  onEnterAdmin?: () => void;
}

export default function WebsiteView({ onBookAppointment, appointments, onEnterAdmin }: WebsiteViewProps) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    date: '',
    time: '09:30 AM',
    type: 'consultation' as Appointment['type'],
    notes: ''
  });

  const [bookingResult, setBookingResult] = useState<{
    appointmentId: string;
    patientId: string;
    patientName: string;
    date: string;
    time: string;
    type: string;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<'home' | 'about' | 'services' | 'book' | 'my-registration'>('home');
  const [searchRegNum, setSearchRegNum] = useState('');
  const [searchId, setSearchId] = useState<string | null>(null);
  const [searchedPatient, setSearchedPatient] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [isBooking, setIsBooking] = useState(false);
  const [toast, setToast] = useState<{ message: string; submessage?: string; type: 'success' | 'error' } | null>(null);

  const availableSlots = [
    "09:30 AM", "10:15 AM", "11:00 AM", "11:45 AM",
    "02:00 PM", "02:45 PM", "03:30 PM", "04:15 PM"
  ];

  // Query Convex database for patient public details dynamically when searchId is updated
  const searchResult = useQuery(
    api.patients.getPublicDetails, 
    searchId ? { patientId: searchId } : "skip"
  );

  useEffect(() => {
    if (searchId) {
      if (searchResult === null) {
        setSearchError('No patient record found for this registration number.');
        setSearchedPatient(null);
        setIsSearching(false);
      } else if (searchResult !== undefined) {
        setSearchedPatient(searchResult);
        setSearchError('');
        setIsSearching(false);
      }
    }
  }, [searchResult, searchId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.date) return;

    setIsBooking(true);
    try {
      const result = await onBookAppointment({
        patientName: formData.name,
        patientPhone: formData.phone,
        patientEmail: formData.email,
        date: formData.date,
        time: formData.time,
        type: formData.type,
        notes: formData.notes
      });

      setBookingResult(result);
      
      // Trigger Success Toast
      setToast({
        message: "Appointment Booked Successfully!",
        submessage: `Your Registration Number is ${result.patientId}`,
        type: 'success'
      });
      setTimeout(() => setToast(null), 6000);

      // Reset form
      setFormData({
        name: '',
        phone: '',
        email: '',
        date: '',
        time: '09:30 AM',
        type: 'consultation',
        notes: ''
      });
    } catch (err: any) {
      console.error(err);
      setToast({
        message: "Booking Failed",
        submessage: "Failed to book appointment. Please try again.",
        type: 'error'
      });
      setTimeout(() => setToast(null), 5000);
    } finally {
      setIsBooking(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchRegNum) return;
    setSearchError('');
    setSearchedPatient(null);
    setIsSearching(true);
    setSearchId(searchRegNum.trim().toUpperCase());
  };

  const downloadPatientPDF = (details: {
    patientName: string;
    registrationNumber: string;
    appointmentId?: string;
    date?: string;
    time?: string;
    type?: string;
    phone?: string;
    email?: string;
    registrationDate?: string;
    appointments?: any[];
  }) => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    const primaryColor = [30, 58, 138]; // slate-900 / blue-900
    const lightGray = [241, 245, 249]; // slate-100

    // 1. Header Band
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

    // 2. Patient / Registration Overview Section
    doc.setTextColor(15, 23, 42); // slate-900
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("REGISTRATION OVERVIEW", 20, 55);

    // Draw border line
    doc.setDrawColor(203, 213, 225); // slate-300
    doc.setLineWidth(0.5);
    doc.line(20, 58, 190, 58);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105); // slate-600

    doc.text("Patient Name:", 20, 68);
    doc.text("Registration ID:", 20, 76);
    if (details.phone) doc.text("Phone Number:", 20, 84);
    if (details.email) doc.text("Email Address:", 20, 92);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    doc.text(details.patientName, 65, 68);
    
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 58, 138); // blue-900
    doc.text(details.registrationNumber, 65, 76);
    
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    if (details.phone) doc.text(details.phone, 65, 84);
    if (details.email) doc.text(details.email, 65, 92);

    let yOffset = 102;

    // 3. Appointment specifics (single booking case)
    if (details.appointmentId) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text("CONFIRMED APPOINTMENT DETAILS", 20, yOffset);
      
      doc.line(20, yOffset + 3, 190, yOffset + 3);
      yOffset += 12;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      
      doc.text("Appointment ID:", 20, yOffset);
      doc.text("Scheduled Date:", 20, yOffset + 8);
      doc.text("Scheduled Time:", 20, yOffset + 16);
      doc.text("Consultation Type:", 20, yOffset + 24);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(15, 23, 42);
      doc.text(details.appointmentId, 65, yOffset);
      doc.text(details.date || "", 65, yOffset + 8);
      doc.text(details.time || "", 65, yOffset + 16);
      doc.text(details.type ? details.type.toUpperCase() : "", 65, yOffset + 24);

      yOffset += 35;
    } 
    // 4. Ledger history list (lookup view case)
    else if (details.appointments && details.appointments.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text("APPOINTMENT LEDGER HISTORY", 20, yOffset);
      
      doc.line(20, yOffset + 3, 190, yOffset + 3);
      yOffset += 12;

      doc.setFillColor(226, 232, 240); // slate-200
      doc.rect(20, yOffset, 170, 8, "F");
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      doc.text("ID", 22, yOffset + 5.5);
      doc.text("Date / Time", 50, yOffset + 5.5);
      doc.text("Type", 110, yOffset + 5.5);
      doc.text("Status", 155, yOffset + 5.5);

      yOffset += 8;

      doc.setFont("helvetica", "normal");
      doc.setTextColor(51, 65, 85);

      details.appointments.forEach((apt: any) => {
        if (yOffset > 260) {
          doc.addPage();
          yOffset = 20;
        }
        doc.text(apt.id, 22, yOffset + 6);
        doc.text(`${apt.date} at ${apt.time}`, 50, yOffset + 6);
        doc.text(apt.type.toUpperCase(), 110, yOffset + 6);
        
        const statusColor = apt.status === 'completed' ? [16, 185, 129] : apt.status === 'cancelled' ? [239, 68, 68] : [59, 130, 246];
        doc.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
        doc.setFont("helvetica", "bold");
        doc.text(apt.status.toUpperCase(), 155, yOffset + 6);
        doc.setTextColor(51, 65, 85);
        doc.setFont("helvetica", "normal");

        doc.setDrawColor(241, 245, 249);
        doc.line(20, yOffset + 9, 190, yOffset + 9);
        yOffset += 9;
      });

      yOffset += 10;
    }

    if (yOffset > 250) {
      doc.addPage();
      yOffset = 20;
    }
    
    doc.setFillColor(lightGray[0], lightGray[1], lightGray[2]);
    doc.rect(20, yOffset, 170, 25, "F");

    doc.setTextColor(71, 85, 105);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("Please Note:", 25, yOffset + 6);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text("• Present this sheet at the reception counter during check-in.", 25, yOffset + 12);
    doc.text("• Keep your unique Registration Number safe for future appointment retrieval.", 25, yOffset + 18);

    const filename = details.appointmentId 
      ? `ocular-appointment-${details.appointmentId}.pdf`
      : `ocular-registration-${details.registrationNumber}.pdf`;
    doc.save(filename);
  };

  return (
    <div className="bg-slate-50 min-h-screen text-slate-800 flex flex-col font-sans pb-16 md:pb-0">
      
      {/* Toast Notification Container */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 z-50 pointer-events-auto"
          >
            <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-4 shadow-2xl flex items-center gap-3.5 max-w-sm backdrop-blur-xl">
              <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20 shrink-0">
                <Check className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-slate-100">{toast.message}</p>
                {toast.submessage && <p className="text-[11px] text-slate-600 mt-0.5">{toast.submessage}</p>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mini Top Banner */}
      <div className="bg-blue-850 text-blue-50 py-1.5 px-4 text-xs text-center font-medium tracking-wide flex items-center justify-center gap-2" style={{ backgroundColor: '#1e3a8a' }}>
        <Sparkles className="w-3 h-3 text-blue-300 animate-pulse" />
        <span>Providing advanced diagnostic treatments and tailored vision solutions in Bangalore. Open Mon-Sat.</span>
      </div>

      {/* Website Header */}
      <header className="sticky top-0 bg-white/90 backdrop-blur-md border-b border-slate-200 z-40 px-4 md:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-md shadow-blue-500/20">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-none">Ocular Care</h1>
            <p className="text-[11px] text-slate-500 font-semibold tracking-wider uppercase">Dr. Vance's Center</p>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          <button
            onClick={() => setActiveTab('home')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${activeTab === 'home' ? 'bg-blue-50 text-blue-850' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
          >
            Home
          </button>
          <button
            onClick={() => setActiveTab('services')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${activeTab === 'services' ? 'bg-blue-50 text-blue-850' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
          >
            Clinical Services
          </button>
          <button
            onClick={() => setActiveTab('about')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${activeTab === 'about' ? 'bg-blue-50 text-blue-850' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
          >
            About Dr. Vance
          </button>
          <button
            onClick={() => {
              setSearchId(null);
              setSearchedPatient(null);
              setSearchRegNum('');
              setSearchError('');
              setActiveTab('my-registration');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${activeTab === 'my-registration' ? 'bg-blue-50 text-blue-850' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
          >
            My Registration
          </button>

          <button
            onClick={() => {
              setBookingResult(null);
              setActiveTab('book');
            }}
            className="ml-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-all shadow-md shadow-blue-500/10 hover:shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            Book Consult
          </button>
        </nav>

        {/* Mobile quick action */}
        <button
          onClick={() => {
            setBookingResult(null);
            setActiveTab('book');
          }}
          className="md:hidden px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md flex items-center gap-1.5 cursor-pointer"
        >
          <Calendar className="w-3.5 h-3.5" />
          Book
        </button>
      </header>

      {/* Main Website Area */}
      <main className="flex-1">
        {/* Tab 1: HOME */}
        {activeTab === 'home' && (
          <div className="space-y-12 md:space-y-16 pb-16">
            {/* Hero Section */}
            <section className="relative overflow-hidden bg-white border-b border-slate-200 py-10 md:py-24 px-4 md:px-8">
              <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-7 space-y-5 md:space-y-6 text-left">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 border border-blue-100 text-blue-800 text-xs font-semibold rounded-full">
                    <Award className="w-3.5 h-3.5 text-blue-600" />
                    Bespoke Precision Eye Clinic
                  </span>
                  <h2 className="text-2xl sm:text-3xl md:text-5xl font-black text-slate-950 tracking-tight leading-tight">
                    Advanced Vision Care,<br className="hidden md:block"/> Tailored to Your Eyes.
                  </h2>
                  <p className="text-slate-600 text-sm md:text-lg max-w-xl leading-relaxed">
                    Led by <strong>Dr. Evelyn Vance, MD</strong>, our boutique clinic integrates state-of-the-art diagnostic technology with personalized attention to preserve, restore, and optimize your visual health.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 pt-2 w-full sm:w-auto">
                    <button
                      onClick={() => {
                        setBookingResult(null);
                        setActiveTab('book');
                      }}
                      className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-sm shadow-lg shadow-blue-500/20 hover:shadow-blue-500/35 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      Schedule Eye Appointment
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setActiveTab('services')}
                      className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-semibold text-sm transition-all text-center justify-center cursor-pointer"
                    >
                      Explore Treatments
                    </button>
                  </div>

                  {/* Trust metrics */}
                  <div className="grid grid-cols-3 gap-3 sm:gap-6 pt-6 border-t border-slate-100 max-w-lg">
                    <div>
                      <h4 className="text-xl sm:text-2xl font-extrabold text-slate-900">15+</h4>
                      <p className="text-[11px] sm:text-xs text-slate-500 font-medium">Years Experience</p>
                    </div>
                    <div>
                      <h4 className="text-xl sm:text-2xl font-extrabold text-blue-600">10k+</h4>
                      <p className="text-[11px] sm:text-xs text-slate-500 font-medium">Patients Treated</p>
                    </div>
                    <div>
                      <h4 className="text-xl sm:text-2xl font-extrabold text-slate-900">100%</h4>
                      <p className="text-[11px] sm:text-xs text-slate-500 font-medium">Personalized Care</p>
                    </div>
                  </div>
                </div>

                {/* Right Hero Image Card */}
                <div className="lg:col-span-5 relative">
                  <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 opacity-20 blur-lg"></div>
                  <div className="relative bg-gradient-to-br from-slate-900 to-blue-950 rounded-2xl p-6 sm:p-8 text-white overflow-hidden shadow-xl aspect-auto min-h-[260px] md:h-96 flex flex-col justify-between border border-blue-800/20">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full border border-white/5 pointer-events-none"></div>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full border border-white/10 pointer-events-none"></div>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full border border-blue-500/20 pointer-events-none"></div>
                    <div className="absolute top-2 right-2 w-32 h-32 rounded-full bg-blue-500/10 blur-2xl"></div>

                    <div className="flex justify-between items-start z-10">
                      <span className="px-2.5 py-1 bg-white/10 border border-white/20 text-xs font-semibold rounded-lg tracking-wide uppercase">
                        Clinical Focus
                      </span>
                      <Phone className="w-5 h-5 text-blue-400" />
                    </div>

                    <div className="z-10 space-y-3 text-left">
                      <h3 className="text-xl font-bold tracking-tight">Ophthalmic Excellence</h3>
                      <p className="text-sm text-blue-100/80 leading-relaxed">
                        "Your vision is our focal point. We handle diagnostics, cataract surgeries, refractive updates, and custom prescriptions with clinical excellence."
                      </p>
                      <div className="flex items-center gap-3 pt-2">
                        <div className="w-10 h-10 rounded-full bg-blue-850 flex items-center justify-center text-xs font-bold border border-blue-500/30" style={{ backgroundColor: '#1e3a8a' }}>
                          DEV
                        </div>
                        <div>
                          <h4 className="text-xs font-bold">Dr. Evelyn Vance, MD</h4>
                          <p className="text-[11px] text-blue-300">Senior Eye Specialist & Surgeon</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Quick Info Bar */}
            <section className="px-4 md:px-8 max-w-6xl mx-auto">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 divide-y md:divide-y-0 md:divide-x divide-slate-100">
                <div className="flex items-center gap-4 pb-4 md:pb-0 md:pr-4 text-left">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <h4 className="font-semibold text-slate-900 text-sm">Our Location</h4>
                    <p className="text-xs text-slate-500">104 Green Glen Layout, Bangalore</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 py-4 md:py-0 md:px-6 text-left">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <h4 className="font-semibold text-slate-900 text-sm">Working Hours</h4>
                    <p className="text-xs text-slate-500">Mon - Sat: 9:00 AM - 6:00 PM</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 pt-4 md:pt-0 md:pl-6 text-left">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <h4 className="font-semibold text-slate-900 text-sm">Call Direct</h4>
                    <p className="text-xs text-slate-500">+91 98765 43210</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Core Treatments Highlight */}
            <section className="px-4 md:px-8 max-w-6xl mx-auto space-y-8">
              <div className="text-center max-w-xl mx-auto space-y-2">
                <h3 className="text-xs font-bold text-blue-600 tracking-wider uppercase">Our Clinical Specialties</h3>
                <h2 className="text-2xl md:text-3xl font-bold text-slate-950 tracking-tight">Advanced Eye Care Treatments</h2>
                <p className="text-sm text-slate-500">
                  Providing cutting-edge diagnostic screens and precision ophthalmic treatments.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    title: "Comprehensive Refraction",
                    desc: "Digital computer eye strain screens, pediatric visual acuity testing, and precise spectacles or progressive lenses prescription.",
                    benefit: "Eliminates eye strain & headaches"
                  },
                  {
                    title: "Advanced Cataract Solutions",
                    desc: "Phacoemulsification microincision surgery with premium intraocular lens (IOL) implantation for rapid visual recovery.",
                    benefit: "Clear, vibrant vision restored"
                  },
                  {
                    title: "Glaucoma Screening & IOP",
                    desc: "Early detection with non-contact and Goldman applanation tonometry, visual field mapping, and intraocular pressure control.",
                    benefit: "Preserves optic nerve health"
                  },
                  {
                    title: "Diabetic Retina Screening",
                    desc: "Complete dilated fundus assessments for patients with diabetes to identify and monitor microaneurysms or NPDR.",
                    benefit: "Protects against diabetic blindness"
                  },
                  {
                    title: "Dry Eye Spa & Therapy",
                    desc: "Therapeutic lid hygiene, Meibomian Gland Expression (MGD), and targeted preservative-free lubricant drop protocols.",
                    benefit: "Long-lasting relief from burning"
                  },
                  {
                    title: "Ophthalmic Pharmacy",
                    desc: "Direct access to high-grade certified anti-glaucoma drops, antibacterial solutions, and custom blue-cut frames in-house.",
                    benefit: "Genuine meds & frames"
                  }
                ].map((item, idx) => (
                  <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 text-left hover:shadow-lg hover:border-blue-200 transition-all space-y-4 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-xs font-bold">
                        0{idx + 1}
                      </div>
                      <h4 className="font-bold text-slate-800 text-base">{item.title}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                    </div>
                    <div className="pt-2 border-t border-slate-50 flex items-center justify-between">
                      <span className="text-[11px] text-slate-600 font-bold tracking-wide uppercase">Outcome Focus</span>
                      <span className="text-xs text-blue-700 font-semibold bg-blue-50/55 px-2 py-0.5 rounded border border-blue-100/30">
                        {item.benefit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Tab 2: SERVICES */}
        {activeTab === 'services' && (
          <section className="py-8 md:py-12 px-4 md:px-8 max-w-4xl mx-auto space-y-8 md:space-y-12">
            <div className="text-center space-y-2">
              <h2 className="text-2xl md:text-3xl font-black text-slate-950 tracking-tight">Ophthalmic Services & Diagnostics</h2>
              <p className="text-slate-500 text-sm max-w-lg mx-auto">
                Equipped with modern ophthalmic technology, Dr. Evelyn Vance conducts comprehensive tests to guarantee optimal therapeutic results.
              </p>
            </div>

            <div className="bg-white border border-slate-100 rounded-2xl p-5 sm:p-8 space-y-8">
              {[
                {
                  phase: "Diagnostic Visual Tests",
                  tests: [
                    { name: "Snellen Visual Acuity Grid", description: "Bilateral distance and near checks under strict luminescent calibration." },
                    { name: "Goldmann Applanation Tonometry", description: "The gold standard for precise measurement of intraocular fluid pressure (IOP)." },
                    { name: "Slit-Lamp Biomicroscopy", description: "High-resolution magnification of anterior segment components: cornea, conjunctiva, iris, and lens." },
                    { name: "Direct & Indirect Ophthalmoscopy", description: "Retinal examination visualizing optic disc architecture, macula, and vascular integrity." }
                  ]
                },
                {
                  phase: "Clinical Interventions",
                  tests: [
                    { name: "Cataract Extraction (IOL)", description: "Boutique surgical referral, pre-op planning, biometry, and premium lens choice." },
                    { name: "Meibomian Gland Hygiene Protocols", description: "In-office expression, warm-compress prescription, and dry-eye therapeutic cycles." },
                    { name: "Glaucoma Medical Management", description: "Customizable beta-blocker/prostaglandin regimes, monitored via periodic pressure checks." }
                  ]
                }
              ].map((group, gIdx) => (
                <div key={gIdx} className="space-y-4">
                  <h3 className="text-xs sm:text-sm font-bold text-blue-850 tracking-wider uppercase border-b border-slate-250 pb-2 flex items-center gap-2" style={{ borderBottomColor: '#cbd5e1' }}>
                    <CheckCircle className="w-4 h-4 text-blue-600" />
                    {group.phase}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                    {group.tests.map((test, tIdx) => (
                      <div key={tIdx} className="text-left space-y-1 bg-slate-50/50 p-4 rounded-xl border border-slate-100/50">
                        <h4 className="font-bold text-slate-900 text-sm">{test.name}</h4>
                        <p className="text-xs text-slate-500 leading-relaxed">{test.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Action */}
            <div className="bg-blue-950 text-blue-50 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6 shadow-lg shadow-blue-950/10">
              <div className="text-left space-y-1.5">
                <h3 className="text-lg font-bold">Unsure which check-up you need?</h3>
                <p className="text-xs text-blue-200/80 max-w-md">
                  Book a general standard "Comprehensive Consultation" and Dr. Vance will conduct a full-scope refraction, lens check, and IOP test in one go.
                </p>
              </div>
              <button
                onClick={() => {
                  setBookingResult(null);
                  setActiveTab('book');
                }}
                className="w-full md:w-auto px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow transition-all whitespace-nowrap text-center flex items-center justify-center cursor-pointer"
              >
                Schedule Consult
              </button>
            </div>
          </section>
        )}

        {/* Tab 3: ABOUT DOCTOR */}
        {activeTab === 'about' && (
          <section className="py-8 md:py-12 px-4 md:px-8 max-w-4xl mx-auto space-y-8 md:space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 text-left">
              <div className="md:col-span-5 relative">
                <div className="w-full aspect-video sm:aspect-square rounded-2xl bg-gradient-to-br from-slate-100 to-blue-50 border border-slate-200 flex items-center justify-center p-6 sm:p-8">
                  <div className="text-center space-y-4">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto text-2xl font-black shadow-lg shadow-blue-200">
                      EV
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-900">Dr. Evelyn Vance</h4>
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">MD, Ophthalmology</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 space-y-4">
                <span className="inline-block text-xs font-bold text-blue-800 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-100">
                  Lead Clinical Director & Surgeon
                </span>
                <h2 className="text-2xl font-bold text-slate-950 tracking-tight">Dr. Evelyn Vance, MD</h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Dr. Vance completed her residency in Clinical Ophthalmology at the renowned Postgraduate Institute of Medical Education, specializing in anterior segment microsurgery. Over the past 15 years, she has served thousands of patients, championing early diagnostic screenings for systemic concerns like high-myopia, diabetic retinopathy, and glaucoma.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  As the primary clinician, she personally oversees every diagnostic report, refraction calculation, and treatment timeline. The clinic carries high-precision automated diagnostic setups, ensuring your lens numbers are pinpoint accurate.
                </p>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="border-l-2 border-blue-600 pl-3">
                    <h5 className="text-xs font-bold text-slate-900">Affiliation</h5>
                    <p className="text-[11px] text-slate-500">Karnataka Ophthalmic Society</p>
                  </div>
                  <div className="border-l-2 border-blue-600 pl-3">
                    <h5 className="text-xs font-bold text-slate-900">Specialty</h5>
                    <p className="text-[11px] text-slate-500">Phacoemulsification & Glaucoma</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Patients testimonies */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 tracking-wider uppercase text-left">Patient Testimonials</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {[
                  {
                    quote: "Dr. Vance is incredible. She caught my early glaucoma during a routine refraction. Her treatment drops have successfully controlled my IOP.",
                    author: "Murthy Ramaswamy, 68"
                  },
                  {
                    quote: "Excellent experience. The lens prescription is the most accurate I've ever had. No more screen strain at my computer coding job.",
                    author: "Priya Patel, 29"
                  }
                ].map((test, idx) => (
                  <div key={idx} className="bg-white border border-slate-100 p-5 sm:p-6 rounded-xl text-left space-y-3">
                    <p className="text-xs sm:text-sm text-slate-600 italic">"{test.quote}"</p>
                    <h5 className="text-xs font-semibold text-slate-900">— {test.author}</h5>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Tab 4: BOOK APPOINTMENT */}
        {activeTab === 'book' && (
          <section className="py-8 md:py-12 px-4 md:px-8 max-w-4xl mx-auto">
            {bookingResult ? (
              /* APPOINTMENT CONFIRMED SCREEN */
              <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-10 shadow-xl max-w-2xl mx-auto text-center space-y-6 animate-fade-in relative z-10">
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow border border-emerald-200">
                  <CheckCircle className="w-10 h-10" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl font-extrabold text-slate-900">Appointment Confirmed!</h2>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    Your appointment is securely scheduled in our clinical system. A unique registration number has been created for your profile. Please save this details page or download the PDF receipt.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 text-left divide-y divide-slate-150 max-w-md mx-auto">
                  <div className="py-2.5 flex justify-between text-sm">
                    <span className="text-slate-600 font-semibold">Registration Number</span>
                    <span className="font-bold text-blue-900">{bookingResult.patientId}</span>
                  </div>
                  <div className="py-2.5 flex justify-between text-sm">
                    <span className="text-slate-600 font-semibold">Appointment ID</span>
                    <span className="font-mono font-bold text-slate-900">{bookingResult.appointmentId}</span>
                  </div>
                  <div className="py-2.5 flex justify-between text-sm">
                    <span className="text-slate-600 font-semibold">Patient Name</span>
                    <span className="font-semibold text-slate-800">{bookingResult.patientName}</span>
                  </div>
                  <div className="py-2.5 flex justify-between text-sm">
                    <span className="text-slate-600 font-semibold">Date / Time</span>
                    <span className="font-semibold text-slate-800">{bookingResult.date} at {bookingResult.time}</span>
                  </div>
                  <div className="py-2.5 flex justify-between text-sm">
                    <span className="text-slate-600 font-semibold">Consultation Type</span>
                    <span className="font-semibold text-slate-800 uppercase text-xs tracking-wider">{bookingResult.type}</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row justify-center gap-3 pt-4">
                  <button
                    onClick={() => downloadPatientPDF({
                      patientName: bookingResult.patientName,
                      registrationNumber: bookingResult.patientId,
                      appointmentId: bookingResult.appointmentId,
                      date: bookingResult.date,
                      time: bookingResult.time,
                      type: bookingResult.type
                    })}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.02]"
                  >
                    <FileText className="w-4.5 h-4.5" />
                    Download PDF Receipt
                  </button>
                  <button
                    onClick={() => {
                      setBookingResult(null);
                      setActiveTab('home');
                    }}
                    className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center cursor-pointer transition-all"
                  >
                    Return to Home
                  </button>
                </div>
              </div>
            ) : (
              /* STANDARD BOOKING FORM */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
                {/* Left Column: Form Info */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-slate-950 tracking-tight">Book Your Visit</h2>
                    <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                      Instantly request a diagnostic slot on our clinical calendar. Fill in your details, select an appointment reason, and choose your preferred hour.
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-4">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest border-b border-slate-50 pb-2">
                      Booking Guidelines
                    </h4>
                    <div className="space-y-3">
                      <div className="flex gap-3">
                        <Clock className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <h5 className="text-xs font-bold text-slate-900">Standard Duration</h5>
                          <p className="text-[11px] sm:text-xs text-slate-500">Every check-up averages 20 - 30 minutes including pupil dilation if required.</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Phone className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <h5 className="text-xs font-bold text-slate-900">Need to reschedule?</h5>
                          <p className="text-[11px] sm:text-xs text-slate-500">Contact the clinic desk at +91 98765 43210 up to 2 hours before your scheduled time.</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50/50 border border-blue-100 p-4 rounded-xl flex gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-800 flex-shrink-0 mt-0.5" />
                    <p className="text-[11px] text-blue-950 leading-relaxed">
                      <strong>Note for diabetics:</strong> Dilated retinal exams require 15-20 minutes of preparation drops. Please plan for a total of 1 hour in the hospital center.
                    </p>
                  </div>
                </div>

                {/* Right Column: Appointment Form */}
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-sm">
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Your Full Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Arjun Sharma"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full text-xs sm:text-sm px-3.5 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Phone Number *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. +91 98765 43210"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full text-xs sm:text-sm px-3.5 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Email Address (Optional)</label>
                      <input
                        type="email"
                        placeholder="e.g. arjun@email.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full text-xs sm:text-sm px-3.5 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Appointment Date *</label>
                        <input
                          type="date"
                          required
                          value={formData.date}
                          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                          className="w-full text-xs sm:text-sm px-3.5 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Preferred Time slot *</label>
                        <select
                          value={formData.time}
                          onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                          className="w-full text-xs sm:text-sm px-3.5 py-3 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          {availableSlots.map((slot) => (
                            <option key={slot} value={slot}>{slot}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Consultation Type *</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: 'consultation', label: 'General Consult' },
                          { id: 'follow-up', label: 'Follow-Up check' },
                          { id: 'refraction', label: 'Spectacles Check' },
                          { id: 'surgery', label: 'Surgical Referral' }
                        ].map((type) => (
                          <button
                            key={type.id}
                            type="button"
                            onClick={() => setFormData({ ...formData, type: type.id as any })}
                            className={`px-3 py-3 border rounded-xl text-xs font-semibold text-center transition-all cursor-pointer ${
                              formData.type === type.id 
                                ? 'bg-blue-50 text-blue-700 border-blue-600 font-bold' 
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {type.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1 text-left">
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Special Notes / Symptoms (Optional)</label>
                      <textarea
                        rows={3}
                        placeholder="Please describe any vision changes, eye redness, or pain..."
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        className="w-full text-xs sm:text-sm px-3.5 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isBooking}
                      className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white rounded-xl py-3.5 text-xs font-bold shadow-lg shadow-blue-500/20 hover:shadow-blue-500/35 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isBooking ? (
                        <span className="w-4 h-4 border-2 border-white/35 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          Confirm Appointment Booking
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Tab 5: RETRIEVE REGISTRATION */}
        {activeTab === 'my-registration' && (
          <section className="py-8 md:py-12 px-4 md:px-8 max-w-4xl mx-auto">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-10 shadow-sm text-left space-y-8">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-slate-950 tracking-tight">Retrieve Registration Records</h2>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  Enter your unique patient registration number (e.g., PAT-123) to view and download your scheduled appointments and registration history.
                </p>
              </div>

              <form onSubmit={handleSearch} className="max-w-md flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <FileText className="absolute left-3.5 top-3.5 text-slate-600 w-5 h-5" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. PAT-101"
                    value={searchRegNum}
                    onChange={(e) => setSearchRegNum(e.target.value)}
                    className="w-full text-xs sm:text-sm px-10 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-6 py-3 font-bold text-xs shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {isSearching ? (
                    <span className="w-4 h-4 border-2 border-white/35 border-t-white rounded-full animate-spin" />
                  ) : "Find Records"}
                </button>
              </form>

              {searchError && (
                <div className="text-xs font-semibold text-red-500 bg-red-50 border border-red-100 rounded-xl px-4 py-3 flex gap-2 items-center">
                  <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                  <span>{searchError}</span>
                </div>
              )}

              {searchedPatient && (
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 space-y-6 animate-fade-in">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200/60 pb-5">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900">{searchedPatient.name}</h3>
                      <p className="text-[11px] text-slate-450 mt-0.5">Registered on {searchedPatient.registrationDate}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <div className="bg-blue-100/60 border border-blue-200/50 rounded-xl px-3 py-1.5 text-xs text-blue-900 font-bold">
                        Reg ID: {searchedPatient.id}
                      </div>
                      <button
                        onClick={() => downloadPatientPDF({
                          patientName: searchedPatient.name,
                          registrationNumber: searchedPatient.id,
                          phone: searchedPatient.phone,
                          email: searchedPatient.email,
                          registrationDate: searchedPatient.registrationDate,
                          appointments: searchedPatient.appointments
                        })}
                        className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02]"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Download Summary PDF
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Clinical Appointments History</h4>
                    {searchedPatient.appointments && searchedPatient.appointments.length > 0 ? (
                      <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white shadow-sm">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                              <th className="p-3">Appointment ID</th>
                              <th className="p-3">Date / Time</th>
                              <th className="p-3">Consult Type</th>
                              <th className="p-3">Status</th>
                              <th className="p-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                            {searchedPatient.appointments.map((apt: any) => (
                              <tr key={apt.id} className="hover:bg-slate-50/55">
                                <td className="p-3 font-mono font-bold text-slate-900">{apt.id}</td>
                                <td className="p-3">{apt.date} at {apt.time}</td>
                                <td className="p-3 uppercase text-[11px] tracking-wider">{apt.type}</td>
                                <td className="p-3">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide ${
                                    apt.status === 'completed' 
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                      : apt.status === 'cancelled'
                                      ? 'bg-red-50 text-red-700 border border-red-100'
                                      : 'bg-blue-50 text-blue-700 border border-blue-100'
                                  }`}>
                                    {apt.status}
                                  </span>
                                </td>
                                <td className="p-3 text-right">
                                  <button
                                    onClick={() => downloadPatientPDF({
                                      patientName: searchedPatient.name,
                                      registrationNumber: searchedPatient.id,
                                      appointmentId: apt.id,
                                      date: apt.date,
                                      time: apt.time,
                                      type: apt.type
                                    })}
                                    className="text-[11px] text-blue-600 hover:text-blue-800 hover:underline font-bold cursor-pointer"
                                  >
                                    Download Slip
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-xl p-4 text-center">
                        No appointments found for this profile.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Website Footer */}
      <footer className="bg-slate-950 text-slate-600 py-12 px-4 md:px-8 border-t border-slate-900 text-sm">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 text-left">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </div>
              <span className="text-base font-bold text-white tracking-tight">Ocular Care Center</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed max-w-sm">
              Dedicated visual diagnostics and ophthalmic treatments. Delivering customized lens corrections, automated pressure screens, and cataract surgery follow-ups.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Quick Navigation</h4>
            <div className="flex flex-col gap-2 text-xs">
              <button onClick={() => setActiveTab('home')} className="hover:text-white transition-colors cursor-pointer text-left">Home Base</button>
              <button onClick={() => setActiveTab('services')} className="hover:text-white transition-colors cursor-pointer text-left">Clinical Services</button>
              <button onClick={() => setActiveTab('about')} className="hover:text-white transition-colors cursor-pointer text-left">About Dr. Vance</button>
              <button onClick={() => setActiveTab('my-registration')} className="hover:text-white transition-colors cursor-pointer text-left">Retrieve Registration</button>
            </div>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Security Advisory</h4>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              All therapeutic content here represents informative medical services. In the event of an ophthalmologic emergency (sudden visual loss, direct chemical exposure), please proceed directly to the nearest multi-specialty trauma hospital.
            </p>
          </div>
        </div>

        <div className="max-w-6xl mx-auto pt-8 mt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-slate-600 text-[11px] gap-4">
          <p>© {new Date().getFullYear()} Ocular Care Center. All clinical rights reserved. Built with Vite, Convex, and Tailwind.</p>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-xl z-50 md:hidden flex justify-around items-center py-2 px-4 pb-safe">
        <button
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'home' ? 'text-blue-600' : 'text-slate-600 hover:text-slate-600'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[11px] font-semibold">Home</span>
        </button>
        <button
          onClick={() => setActiveTab('services')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'services' ? 'text-blue-600' : 'text-slate-600 hover:text-slate-600'
          }`}
        >
          <Activity className="w-5 h-5" />
          <span className="text-[11px] font-semibold">Services</span>
        </button>
        <button
          onClick={() => setActiveTab('about')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'about' ? 'text-blue-600' : 'text-slate-600 hover:text-slate-600'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[11px] font-semibold">Dr. Vance</span>
        </button>
        <button
          onClick={() => {
            setSearchId(null);
            setSearchedPatient(null);
            setSearchRegNum('');
            setSearchError('');
            setActiveTab('my-registration');
          }}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'my-registration' ? 'text-blue-600' : 'text-slate-600 hover:text-slate-600'
          }`}
        >
          <FileText className="w-5 h-5" />
          <span className="text-[11px] font-semibold">Records</span>
        </button>
        <button
          onClick={() => {
            setBookingResult(null);
            setActiveTab('book');
          }}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'book' ? 'text-blue-600' : 'text-slate-600 hover:text-slate-600'
          }`}
        >
          <Calendar className="w-5 h-5" />
          <span className="text-[11px] font-semibold">Book</span>
        </button>
      </div>
    </div>
  );
}
