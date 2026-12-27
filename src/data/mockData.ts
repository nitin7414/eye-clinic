/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Patient, InventoryItem, Appointment, ClinicalReport } from '../types';

export const INITIAL_PATIENTS: Patient[] = [
  {
    id: "PAT-001",
    name: "Arjun Sharma",
    age: 45,
    gender: "Male",
    phone: "+91 98765 43210",
    email: "arjun.sharma@email.com",
    address: "House 104, Block-C, Green Glen Layout, Bangalore",
    registrationDate: "2026-03-12",
    medicalHistory: ["Type 2 Diabetes (controlled)", "Hypertension"],
    reports: ["REP-101", "REP-103"],
    notes: "Requires diabetic retinopathy screening every 6 months."
  },
  {
    id: "PAT-002",
    name: "Priya Patel",
    age: 29,
    gender: "Female",
    phone: "+91 91234 56789",
    email: "priya.patel@email.com",
    address: "Flat 402, Sunshine Heights, Koramangala, Bangalore",
    registrationDate: "2026-05-18",
    medicalHistory: ["High Myopia since childhood", "Slight dry eye syndrome"],
    reports: ["REP-102"],
    notes: "Complains of heavy digital screen usage and eye strain."
  },
  {
    id: "PAT-003",
    name: "Murthy Ramaswamy",
    age: 68,
    gender: "Male",
    phone: "+91 88990 12345",
    email: "murthy.r@email.com",
    address: "No. 45, 12th Cross, Malleshwaram, Bangalore",
    registrationDate: "2026-01-10",
    medicalHistory: ["Cataract post-op (Right Eye - 2025)", "Glaucoma suspect"],
    reports: ["REP-104"],
    notes: "Monitor intraocular pressure closely. High cup-to-disc ratio."
  },
  {
    id: "PAT-004",
    name: "Ananya Sen",
    age: 12,
    gender: "Female",
    phone: "+91 99887 76655",
    email: "ananya.sen@email.com",
    address: "32, Pine Woods Apartments, Sarjapur Road, Bangalore",
    registrationDate: "2026-06-01",
    medicalHistory: ["Astigmatism"],
    reports: [],
    notes: "Accompanied by mother. Routine eye check-up for school."
  }
];

export const INITIAL_INVENTORY: InventoryItem[] = [
  // Glasses category
  {
    id: "INV-G001",
    name: "Titanium Air Rimless - Premium Black",
    category: "glasses",
    sku: "GLS-TIT-AIR-BLK",
    stockCount: 15,
    minStockCount: 5,
    unitPrice: 1200,
    sellingPrice: 3500,
    description: "Ultra-lightweight rimless pure titanium frame. Highly durable and hypoallergenic.",
    lastRestocked: "2026-06-15"
  },
  {
    id: "INV-G002",
    name: "Classic Acetate Wayfarer - Tortoise",
    category: "glasses",
    sku: "GLS-ACT-WAY-TOR",
    stockCount: 22,
    minStockCount: 6,
    unitPrice: 800,
    sellingPrice: 2200,
    description: "Premium Italian hand-polished acetate wayfarer frame in elegant tortoise pattern.",
    lastRestocked: "2026-06-20"
  },
  {
    id: "INV-G003",
    name: "Blue-Cut Digital Defense Lenses (Pair)",
    category: "glasses",
    sku: "LNS-BLU-CUT-156",
    stockCount: 40,
    minStockCount: 10,
    unitPrice: 500,
    sellingPrice: 1500,
    description: "1.56 Index anti-reflective lenses with advanced blue-light blocking technology.",
    lastRestocked: "2026-06-10"
  },
  // Eye Drops category
  {
    id: "INV-D001",
    name: "Lubricant Eye Drops - Systane Ultra (10ml)",
    category: "drops",
    sku: "DRP-SYS-ULT-10",
    stockCount: 4, // Trigger warning!
    minStockCount: 10,
    unitPrice: 180,
    sellingPrice: 320,
    description: "Provides extended protection and fast, long-lasting relief from dry eye symptoms.",
    lastRestocked: "2026-05-01"
  },
  {
    id: "INV-D002",
    name: "Anti-Glaucoma Drops - Timolol 0.5% (5ml)",
    category: "drops",
    sku: "DRP-TIM-05-05",
    stockCount: 12,
    minStockCount: 5,
    unitPrice: 90,
    sellingPrice: 180,
    description: "Beta-blocker solution designed to reduce intraocular pressure (IOP) in glaucoma patients.",
    lastRestocked: "2026-06-25"
  },
  {
    id: "INV-D003",
    name: "Antibiotic-Steroid Drops - Tobradex (5ml)",
    category: "drops",
    sku: "DRP-TOB-DX-05",
    stockCount: 8,
    minStockCount: 8, // Low Stock border
    unitPrice: 110,
    sellingPrice: 240,
    description: "Tobramycin and Dexamethasone ophthalmic suspension for post-operative care and infection.",
    lastRestocked: "2026-06-05"
  },
  // Medicines category
  {
    id: "INV-M001",
    name: "Vitamin A Multi-Softgels (30 Caps)",
    category: "medicines",
    sku: "MED-VIT-A-30",
    stockCount: 25,
    minStockCount: 8,
    unitPrice: 140,
    sellingPrice: 290,
    description: "High-potency visual health supplement rich in Beta-Carotene, Lutein, and Zeaxanthin.",
    lastRestocked: "2026-06-12"
  },
  {
    id: "INV-M002",
    name: "Acetazolamide 250mg Tablets (Diamox)",
    category: "medicines",
    sku: "MED-ACZ-250-10",
    stockCount: 3, // Trigger Warning!
    minStockCount: 8,
    unitPrice: 40,
    sellingPrice: 95,
    description: "Carbonic anhydrase inhibitor to reduce intraocular pressure in acute angle-closure glaucoma.",
    lastRestocked: "2026-04-10"
  },
  // Other category
  {
    id: "INV-O001",
    name: "Microfiber Lens Cleaning Cloths (10pk)",
    category: "other",
    sku: "OTH-MCF-CLN-10",
    stockCount: 50,
    minStockCount: 15,
    unitPrice: 30,
    sellingPrice: 100,
    description: "Lint-free, scratch-free, high-density microfiber wipes for spectacles and trial lenses.",
    lastRestocked: "2026-05-20"
  }
];

export const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: "APT-201",
    patientName: "Arjun Sharma",
    patientPhone: "+91 98765 43210",
    patientEmail: "arjun.sharma@email.com",
    date: "2026-07-04",
    time: "10:30 AM",
    status: "completed",
    type: "follow-up",
    notes: "6-month diabetic retina screening. IOP check requested."
  },
  {
    id: "APT-202",
    patientName: "Priya Patel",
    patientPhone: "+91 91234 56789",
    patientEmail: "priya.patel@email.com",
    date: "2026-07-04",
    time: "11:45 AM",
    status: "completed",
    type: "refraction",
    notes: "Refraction test due to headaches and blurriness at digital screens."
  },
  {
    id: "APT-203",
    patientName: "Sanjay Dixit",
    patientPhone: "+91 99001 12233",
    patientEmail: "sanjay.dixit@email.com",
    date: "2026-07-04",
    time: "02:30 PM",
    status: "scheduled",
    type: "consultation",
    notes: "Sudden redness and foreign body sensation in left eye."
  },
  {
    id: "APT-204",
    patientName: "Murthy Ramaswamy",
    patientPhone: "+91 88990 12345",
    patientEmail: "murthy.r@email.com",
    date: "2026-07-05",
    time: "09:30 AM",
    status: "scheduled",
    type: "follow-up",
    notes: "Post-op cataract check and glaucoma assessment."
  },
  {
    id: "APT-205",
    patientName: "Ananya Sen",
    patientPhone: "+91 99887 76655",
    patientEmail: "ananya.sen@email.com",
    date: "2026-07-05",
    time: "11:00 AM",
    status: "scheduled",
    type: "refraction",
    notes: "Annual pediatric visual acuity and specs correction check."
  }
];

export const INITIAL_REPORTS: ClinicalReport[] = [
  {
    id: "REP-101",
    patientId: "PAT-001",
    patientName: "Arjun Sharma",
    patientAge: 45,
    patientGender: "Male",
    date: "2026-01-08",
    doctorName: "Dr. Evelyn Vance, MD",
    complaints: "Mild blurriness in distant vision and dry eyes towards end of the day.",
    diagnosis: "Moderate Myopia with mild dry eyes. Mild non-proliferative diabetic retinopathy (NPDR) noted in bilateral fundus.",
    visualAcuity: {
      rightEye: {
        unaidedDistance: "6/12",
        aidedDistance: "6/6",
        unaidedNear: "N6",
        aidedNear: "N5",
        sph: "-1.25",
        cyl: "-0.50",
        axis: "90",
        add: "Nil"
      },
      leftEye: {
        unaidedDistance: "6/18",
        aidedDistance: "6/6",
        unaidedNear: "N6",
        aidedNear: "N5",
        sph: "-1.50",
        cyl: "-0.75",
        axis: "180",
        add: "Nil"
      }
    },
    iop: {
      rightEye: 16,
      leftEye: 15,
      measurementTime: "10:45 AM",
      method: "Non-Contact Tonometer (NCT)"
    },
    slitLamp: {
      rightEye: {
        eyelids: "Normal, no swelling",
        conjunctiva: "Mild injection lower palpebral",
        cornea: "Clear, normal tear film",
        anteriorChamber: "Quiet, deep",
        iris: "Normal pattern, reactive pupil",
        lens: "Clear, no signs of sclerosis"
      },
      leftEye: {
        eyelids: "Normal, no swelling",
        conjunctiva: "Mild injection lower palpebral",
        cornea: "Clear, normal tear film",
        anteriorChamber: "Quiet, deep",
        iris: "Normal pattern, reactive pupil",
        lens: "Clear, no signs of sclerosis"
      }
    },
    fundus: {
      rightEye: {
        opticDisc: "Healthy, pink, margins sharp, C:D ratio 0.3",
        macula: "Normal foveal reflex, no exudates",
        vessels: "Slight arteriolar narrowing",
        vitreous: "Clear, normal"
      },
      leftEye: {
        opticDisc: "Healthy, pink, margins sharp, C:D ratio 0.3",
        macula: "Normal foveal reflex, 2 microaneurysms detected superior to fovea",
        vessels: "Slight arteriolar narrowing",
        vitreous: "Clear, normal"
      }
    },
    glassesPrescription: {
      rightEye: { sph: "-1.25", cyl: "-0.50", axis: "90", add: "", va: "6/6" },
      leftEye: { sph: "-1.50", cyl: "-0.75", axis: "180", add: "", va: "6/6" },
      ipd: "63 mm",
      lensType: "Single Vision (Anti-Reflective, Blue-Cut)",
      remarks: "Wear constantly for distance activities and driving."
    },
    medicinePrescription: [
      {
        id: "MP-01",
        name: "Systane Ultra Lubricant Eye Drops",
        dosage: "1 drop",
        frequency: "4 times daily",
        duration: "30 days",
        category: "drops",
        instructions: "Instill in both eyes. Shake well before use."
      }
    ],
    customFields: [
      {
        fieldId: "CF-DIAB-CONTROL",
        label: "HbA1c Level",
        value: "6.8% (last checked 2 weeks ago)"
      }
    ],
    generalNotes: "Patient was counselled on strict blood sugar and blood pressure control. Advised to wear UV-protected and blue-cut glasses while working."
  },
  {
    id: "REP-102",
    patientId: "PAT-002",
    patientName: "Priya Patel",
    patientAge: 29,
    patientGender: "Female",
    date: "2026-05-18",
    doctorName: "Dr. Evelyn Vance, MD",
    complaints: "Severe dry eyes, burning sensation, and computer vision syndrome. Blur at distance with current spectacles.",
    diagnosis: "Simple Myopia and Astigmatism (under-corrected by prior specs), with severe Meibomian Gland Dysfunction (MGD).",
    visualAcuity: {
      rightEye: {
        unaidedDistance: "6/24",
        aidedDistance: "6/6",
        unaidedNear: "N5",
        aidedNear: "N5",
        sph: "-2.25",
        cyl: "-1.00",
        axis: "15",
        add: "Nil"
      },
      leftEye: {
        unaidedDistance: "6/36",
        aidedDistance: "6/6",
        unaidedNear: "N5",
        aidedNear: "N5",
        sph: "-2.75",
        cyl: "-0.50",
        axis: "165",
        add: "Nil"
      }
    },
    iop: {
      rightEye: 14,
      leftEye: 14,
      measurementTime: "12:10 PM",
      method: "Non-Contact Tonometer (NCT)"
    },
    slitLamp: {
      rightEye: {
        eyelids: "Meibomian gland capping, foaming at margins",
        conjunctiva: "Mild bulbar injection",
        cornea: "TBUT (Tear Break-Up Time) reduced to 4 seconds",
        anteriorChamber: "Quiet",
        iris: "Normal",
        lens: "Clear"
      },
      leftEye: {
        eyelids: "Meibomian gland capping, foaming at margins",
        conjunctiva: "Mild bulbar injection",
        cornea: "TBUT (Tear Break-Up Time) reduced to 5 seconds",
        anteriorChamber: "Quiet",
        iris: "Normal",
        lens: "Clear"
      }
    },
    fundus: {
      rightEye: { opticDisc: "Healthy, C:D 0.35", macula: "Normal reflex", vessels: "Normal calibre", vitreous: "Clear" },
      leftEye: { opticDisc: "Healthy, C:D 0.35", macula: "Normal reflex", vessels: "Normal calibre", vitreous: "Clear" }
    },
    glassesPrescription: {
      rightEye: { sph: "-2.25", cyl: "-1.00", axis: "15", add: "", va: "6/6" },
      leftEye: { sph: "-2.75", cyl: "-0.50", axis: "165", add: "", va: "6/6" },
      ipd: "61 mm",
      lensType: "Single Vision - Blue Defense Refractive",
      remarks: "Mandatory for computer screen and reading tasks."
    },
    medicinePrescription: [
      {
        id: "MP-02",
        name: "Carboxymethylcellulose 0.5% Drops",
        dosage: "1 drop",
        frequency: "6 times daily",
        duration: "3 months",
        category: "drops",
        instructions: "Instill in both eyes. Space out other drops by 15 mins."
      },
      {
        id: "MP-03",
        name: "Erythromycin Eye Ointment",
        dosage: "Ribbon thin strip",
        frequency: "Once nightly (at bedtime)",
        duration: "10 days",
        category: "medicines",
        instructions: "Apply inside lower eyelids of both eyes before sleeping."
      }
    ],
    customFields: [
      {
        fieldId: "CF-SCREEN-TIME",
        label: "Estimated Daily Screen Time",
        value: "9 - 10 hours daily (Software Engineer)"
      }
    ],
    generalNotes: "Advised 20-20-20 rule (every 20 minutes look 20 feet away for 20 seconds). Prescribed warm compresses of eyelids twice daily to treat meibomian gland obstruction."
  },
  {
    id: "REP-103",
    patientId: "PAT-001",
    patientName: "Arjun Sharma",
    patientAge: 45,
    patientGender: "Male",
    date: "2026-07-04",
    doctorName: "Dr. Evelyn Vance, MD",
    complaints: "Routine 6-month diabetic retinopathy screening. Mild foreign body sensation left eye.",
    diagnosis: "Diabetic Retinopathy stable with no macular edema. Mild Superficial Punctate Keratitis in Left Eye.",
    visualAcuity: {
      rightEye: { unaidedDistance: "6/12", aidedDistance: "6/6", unaidedNear: "N6", aidedNear: "N5", sph: "-1.25", cyl: "-0.50", axis: "90" },
      leftEye: { unaidedDistance: "6/18", aidedDistance: "6/6", unaidedNear: "N6", aidedNear: "N5", sph: "-1.50", cyl: "-0.75", axis: "180" }
    },
    iop: {
      rightEye: 15,
      leftEye: 17,
      measurementTime: "11:00 AM",
      method: "Goldmann Applanation"
    },
    slitLamp: {
      rightEye: { eyelids: "Normal", conjunctiva: "Normal", cornea: "Clear", anteriorChamber: "Quiet", iris: "Reactive", lens: "Clear" },
      leftEye: { eyelids: "Normal", conjunctiva: "Mild injection", cornea: "Few punctate epithelial erosions lower 1/3rd", anteriorChamber: "Quiet", iris: "Reactive", lens: "Clear" }
    },
    fundus: {
      rightEye: { opticDisc: "Pink, sharp, CD 0.3", macula: "Quiet fovea, no exudates", vessels: "Mild sclerosis", vitreous: "Clear" },
      leftEye: { opticDisc: "Pink, sharp, CD 0.3", macula: "Quiet, 1-2 old microaneurysms, no edema", vessels: "Mild sclerosis", vitreous: "Clear" }
    },
    medicinePrescription: [
      {
        id: "MP-04",
        name: "Systane Ultra Lubricant Eye Drops",
        dosage: "1 drop",
        frequency: "4 times daily",
        duration: "60 days",
        category: "drops",
        instructions: "Continue regular use to support corneal healing."
      }
    ],
    customFields: [
      {
        fieldId: "CF-DIAB-CONTROL",
        label: "HbA1c Level",
        value: "6.5% (excellent control)"
      }
    ],
    generalNotes: "Corneal staining positive with fluorescein in left eye (SPK). Retinal findings are stable since January. Continue existing glasses."
  },
  {
    id: "REP-104",
    patientId: "PAT-003",
    patientName: "Murthy Ramaswamy",
    patientAge: 68,
    patientGender: "Male",
    date: "2026-01-10",
    doctorName: "Dr. Evelyn Vance, MD",
    complaints: "Regular glaucoma check-up. Vision stable in right eye, occasionally foggy in left eye.",
    diagnosis: "Primary Open-Angle Glaucoma (Bilateral) - stable on medication. Early Nuclear Sclerosis (Cataract) in Left Eye.",
    visualAcuity: {
      rightEye: { unaidedDistance: "6/9", aidedDistance: "6/6", unaidedNear: "N8", aidedNear: "N6", sph: "+1.00", cyl: "-0.50", axis: "45", add: "+2.50" },
      leftEye: { unaidedDistance: "6/18", aidedDistance: "6/9", unaidedNear: "N12", aidedNear: "N8", sph: "+1.25", cyl: "-0.75", axis: "135", add: "+2.50" }
    },
    iop: {
      rightEye: 18,
      leftEye: 22, // Borderline high
      measurementTime: "09:45 AM",
      method: "Goldmann Applanation"
    },
    slitLamp: {
      rightEye: { eyelids: "Normal", conjunctiva: "Clear", cornea: "Clear", anteriorChamber: "Deep and quiet", iris: "Normal", lens: "Pseudophakic (IOL in place)" },
      leftEye: { eyelids: "Normal", conjunctiva: "Clear", cornea: "Clear", anteriorChamber: "Deep and quiet", iris: "Normal", lens: "Nuclear Sclerosis Grade II (Moderate Cataract)" }
    },
    fundus: {
      rightEye: { opticDisc: "Glaucomatous cupping CD 0.65, neuroretinal rim thinning", macula: "Healthy", vessels: "Normal", vitreous: "Few floaters" },
      leftEye: { opticDisc: "Glaucomatous cupping CD 0.70, superior notch, rim thinning", macula: "Healthy", vessels: "Normal", vitreous: "Mild floaters" }
    },
    glassesPrescription: {
      rightEye: { sph: "+1.00", cyl: "-0.50", axis: "45", add: "+2.50", va: "6/6" },
      leftEye: { sph: "+1.25", cyl: "-0.75", axis: "135", add: "+2.50", va: "6/9" },
      ipd: "64 mm",
      lensType: "Progressive Addition Lenses (PAL) - Photochromic",
      remarks: "Wear for all reading and mobile usage. Transitions lenses prescribed for outdoor light."
    },
    medicinePrescription: [
      {
        id: "MP-05",
        name: "Timolol 0.5% Drops",
        dosage: "1 drop",
        frequency: "Twice daily (12h intervals)",
        duration: "Ongoing",
        category: "drops",
        instructions: "Instill in both eyes at 8 AM and 8 PM."
      },
      {
        id: "MP-06",
        name: "Latanoprost 0.005% Drops",
        dosage: "1 drop",
        frequency: "Once daily (nightly)",
        duration: "Ongoing",
        category: "drops",
        instructions: "Instill in both eyes at 10 PM. Store in refrigerator."
      }
    ],
    customFields: [
      {
        fieldId: "CF-GLAUCOMA-COMPLIANCE",
        label: "Medication Adherence",
        value: "Excellent. Denies missing any dose."
      }
    ],
    generalNotes: "Visual field charting (Humphrey Perimetry) scheduled for next week. Pressures are stable in Right Eye, slightly elevated in Left Eye. Emphasized consistency of taking Latanoprost precisely at bedtime."
  }
];
