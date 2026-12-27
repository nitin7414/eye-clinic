/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type InventoryCategory = 'glasses' | 'medicines' | 'drops' | 'other';

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  sku: string;
  stockCount: number;
  minStockCount: number; // Alerts triggered when stockCount <= minStockCount
  unitPrice: number;
  sellingPrice: number;
  description: string;
  lastRestocked: string;
  gst?: number;
}

export interface Appointment {
  id: string;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  date: string;
  time: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  type: 'consultation' | 'follow-up' | 'refraction' | 'surgery';
  notes?: string;
}

export interface VisualAcuityEye {
  unaidedDistance: string; // e.g., "6/18" or "20/60"
  aidedDistance: string;   // e.g., "6/6" or "20/20"
  unaidedNear: string;     // e.g., "N6" or "J1"
  aidedNear: string;       // e.g., "N5" or "J1+"
  sph?: string;            // Spherical power
  cyl?: string;            // Cylindrical power
  axis?: string;           // Axis in degrees
  add?: string;            // Addition power
}

export interface VisualAcuityRecord {
  rightEye: VisualAcuityEye; // OD
  leftEye: VisualAcuityEye;  // OS
}

export interface IOPRecord {
  rightEye: number; // OD in mmHg
  leftEye: number;  // OS in mmHg
  measurementTime: string;
  method: 'Goldmann Applanation' | 'Non-Contact Tonometer (NCT)' | 'Schiotz' | 'Other';
}

export interface SlitLampEye {
  eyelids: string;
  conjunctiva: string;
  cornea: string;
  anteriorChamber: string;
  iris: string;
  lens: string;
}

export interface SlitLampRecord {
  rightEye: SlitLampEye;
  leftEye: SlitLampEye;
}

export interface FundusEye {
  opticDisc: string;
  macula: string;
  vessels: string;
  vitreous: string;
}

export interface FundusRecord {
  rightEye: FundusEye;
  leftEye: FundusEye;
}

export interface GlassesPrescription {
  rightEye: {
    sph: string;
    cyl: string;
    axis: string;
    add: string;
    va: string;
  };
  leftEye: {
    sph: string;
    cyl: string;
    axis: string;
    add: string;
    va: string;
  };
  ipd?: string; // Interpupillary distance
  lensType?: string; // e.g. Single Vision, Bifocal, Progressive
  remarks?: string;
}

export interface MedicinePrescriptionItem {
  id: string;
  name: string;
  dosage: string;      // e.g. "1 drop", "1 tablet"
  frequency: string;   // e.g. "3 times daily", "Every 4 hours"
  duration: string;    // e.g. "5 days", "2 weeks"
  category: 'medicines' | 'drops';
  instructions?: string; // e.g. "Post meals", "Shake well"
  quantity?: number;
}

export interface CustomFieldTemplate {
  id: string;
  type: 'text' | 'number' | 'boolean' | 'select';
  label: string;
  options?: string[]; // Used for select type
  required?: boolean;
}

export interface CustomFieldValue {
  fieldId: string;
  label: string;
  value: string; // Stored as string regardless of type for easy rendering
}

export interface ClinicalReport {
  isConfirmed?: boolean;
  id: string;
  patientId: string;
  patientName: string;
  patientAge: number;
  patientGender: string;
  date: string;
  doctorName: string;
  complaints: string;
  diagnosis: string;
  visualAcuity: VisualAcuityRecord;
  iop?: IOPRecord;
  slitLamp?: SlitLampRecord;
  fundus?: FundusRecord;
  glassesPrescription?: GlassesPrescription;
  medicinePrescription: MedicinePrescriptionItem[];
  customFields: CustomFieldValue[];
  generalNotes?: string;
  needRevision?: boolean;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string;
  address: string;
  registrationDate: string;
  medicalHistory: string[]; // General historical medical info (e.g., "Diabetic since 2018", "Glaucoma suspect")
  reports: string[]; // List of clinical report IDs
  notes?: string;
  needRevision?: boolean;
  invoices?: string[]; // List of invoice IDs e.g. REC-0001
}

export interface InvoiceItem {
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  invoiceId: string; // e.g. REC-0001
  patientId: string;
  patientName: string;
  patientPhone?: string;
  reportId: string;
  date: string;
  amount: number;
  paymentMethod: 'cash' | 'card' | 'upi' | 'netbanking';
  items: InvoiceItem[];
  consultationFee: number;
}
