// Shared in-memory store — mirrors the Supabase `offer_letters` table for the browser session.
// In production every read/write goes directly to Supabase; this store is the fallback / optimistic layer.

export type RolePayrollFields = {
  // Employee
  pfNumber?: string;
  esiNumber?: string;
  esiApplicable?: boolean;
  // Manager
  gratuityApplicable?: boolean;
  variablePayPercent?: number;
  // HR
  hrAllowance?: number;
  // Admin / all
  insurancePolicyNumber?: string;
  insuranceCoverage?: number;
  medicalAllowance?: number;
  travelAllowance?: number;
  hraPercent?: number;
};

export type OfferLetter = {
  id: string;
  recipientEmail: string;
  recipientName: string;
  role: "employee" | "manager" | "hr" | "admin";
  department: string;
  jobTitle: string;
  joinDate: string;
  location: string;
  grossSalary: number;
  netSalary: number;
  deductions: { label: string; percent: number; amount: number }[];
  rolePayroll: RolePayrollFields;
  offerText: string;
  templateFileName?: string;
  templateStoragePath?: string; // bucket: offer-letters/{id}/template.pdf
  sentAt: string;
  createdBy: string;
};

const store: OfferLetter[] = [];

export const offerLetterStore = {
  add(letter: OfferLetter) { store.push(letter); },
  getForRole(role: string): OfferLetter[] { return store.filter((l) => l.role === role); },
  getForEmail(email: string): OfferLetter[] { return store.filter((l) => l.recipientEmail === email); },
  getAll(): OfferLetter[] { return [...store]; },
};
