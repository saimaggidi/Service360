/**
 * Production Expense Claims Domain Types for Service360
 */

export interface ExpenseRecord {
  id: string;
  code?: string;
  date: string;
  category: string;
  amount: number;
  submittedBy: string;
  expenseFor: string;
  technician: string | null;
  expenseForPersonId?: string | null;
  expenseForPersonName?: string | null;
  expenseForPersonPhone?: string | null;
  expenseForPersonPurpose?: string | null;
  paidTo?: string;
  paymentMethod: string;
  description: string;
  receiptAttached?: string;
  receiptUrl?: string;
  notes?: string;
  createdAt?: number;
  updatedAt?: number;
}

export interface CreateExpenseInput {
  date: string;
  category: string;
  amount: number;
  submittedBy: string;
  paidBy?: string;
  expenseFor: string;
  technicianId?: string | null;
  technicianName?: string | null;
  technician?: string | null;
  expenseForPersonId?: string | null;
  expenseForPersonName?: string | null;
  expenseForPersonPhone?: string | null;
  expenseForPersonPurpose?: string | null;
  paidTo?: string | null;
  paymentMethod: string;
  paymentMode?: string;
  description?: string | null;
  receiptAttached?: string | null;
  receiptUrl?: string | null;
  notes?: string | null;
}

export type UpdateExpenseInput = Partial<CreateExpenseInput>;

export interface ExpenseQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  expenseFor?: string;
  technicianId?: string;
}

export interface ExpenseListResult {
  data: ExpenseRecord[];
  totalElements: number;
  pageSize: number;
  pageOffset: number;
}

export interface ExpenseStatsResult {
  totalAmount: number;
  totalCount: number;
  technicianAmount: number;
  officeAmount: number;
}

export interface ExpenseApiDto {
  id?: string;
  expenseId?: string;
  expense_id?: string;
  code?: string;
  expenseNumber?: string;
  expense_number?: string;
  date?: string;
  expenseDate?: string;
  expense_date?: string;
  category?: string;
  expenseCategory?: string;
  expense_category?: string;
  amount?: number | string;
  submittedBy?: string;
  paidBy?: string;
  paid_by?: string;
  expenseFor?: string;
  expense_for?: string;
  technicianId?: string | null;
  technician_id?: string | null;
  technicianName?: string | null;
  technician_name?: string | null;
  technician?: string | null;
  expenseForPersonId?: string | null;
  expense_for_person_id?: string | null;
  expenseForPersonName?: string | null;
  expense_for_person_name?: string | null;
  expenseForPersonPhone?: string | null;
  expense_for_person_phone?: string | null;
  expenseForPersonPurpose?: string | null;
  expense_for_person_purpose?: string | null;
  paidTo?: string | null;
  paid_to?: string | null;
  paymentMethod?: string;
  paymentMode?: string;
  payment_mode?: string;
  description?: string | null;
  remarks?: string | null;
  receiptAttached?: string | null;
  receipt_attached?: string | null;
  receiptUrl?: string | null;
  receipt_url?: string | null;
  attachmentUrl?: string | null;
  notes?: string | null;
  createdDate?: number;
  createdAt?: number;
  updatedDate?: number;
  updatedAt?: number;
}

/**
 * Normalizes an API response item or cached object into a typed ExpenseRecord
 */
export function normalizeExpenseRecord(item?: ExpenseApiDto | null): ExpenseRecord {
  const raw = item || {};

  const id = String(
    raw.expenseId || raw.expense_id || raw.id || raw.code || raw.expenseNumber || raw.expense_number || `EXP-${Date.now()}`
  );
  const code = String(
    raw.code ||
    raw.expenseNumber ||
    raw.expense_number ||
    (typeof raw.id === "string" && raw.id.startsWith("EXP") ? raw.id : "") ||
    id
  );
  const date = String(
    raw.expenseDate || raw.date || raw.expense_date || new Date().toISOString().split("T")[0]
  );
  const category = String(raw.expenseCategory || raw.category || raw.expense_category || "General");
  const amount = Number(raw.amount) || 0;
  const submittedBy = String(raw.paidBy || raw.submittedBy || raw.paid_by || "Administrator");
  const expenseFor = String(
    raw.expenseFor ||
    raw.expense_for ||
    (raw.technicianId || raw.technician_id || raw.technicianName || raw.technician ? "Technician" : "Office")
  );
  const technician = raw.technicianName || raw.technician ? String(raw.technicianName || raw.technician) : null;
  const expenseForPersonId =
    raw.expenseForPersonId || raw.expense_for_person_id
      ? String(raw.expenseForPersonId || raw.expense_for_person_id)
      : null;
  const expenseForPersonName =
    raw.expenseForPersonName || raw.expense_for_person_name
      ? String(raw.expenseForPersonName || raw.expense_for_person_name)
      : null;
  const expenseForPersonPhone =
    raw.expenseForPersonPhone || raw.expense_for_person_phone
      ? String(raw.expenseForPersonPhone || raw.expense_for_person_phone)
      : null;
  const expenseForPersonPurpose =
    raw.expenseForPersonPurpose || raw.expense_for_person_purpose
      ? String(raw.expenseForPersonPurpose || raw.expense_for_person_purpose)
      : null;
  const paidTo = raw.paidTo ? String(raw.paidTo) : (raw.paid_to ? String(raw.paid_to) : "");
  const paymentMethod = String(raw.paymentMode || raw.paymentMethod || raw.payment_mode || "Cash");
  const description = String(raw.description || raw.remarks || "");
  const receiptAttached = raw.receiptAttached
    ? String(raw.receiptAttached)
    : (raw.receipt_attached
        ? String(raw.receipt_attached)
        : (raw.attachmentUrl ? String(raw.attachmentUrl).split("/").pop() : ""));
  const receiptUrl = raw.receiptUrl
    ? String(raw.receiptUrl)
    : (raw.receipt_url ? String(raw.receipt_url) : (raw.attachmentUrl ? String(raw.attachmentUrl) : ""));
  const notes = raw.notes ? String(raw.notes) : "";
  const createdAt = Number(raw.createdDate || raw.createdAt) || Date.now();
  const updatedAt = Number(raw.updatedDate || raw.updatedAt) || Date.now();

  return {
    id,
    code,
    date,
    category,
    amount,
    submittedBy,
    expenseFor,
    technician,
    expenseForPersonId,
    expenseForPersonName,
    expenseForPersonPhone,
    expenseForPersonPurpose,
    paidTo,
    paymentMethod,
    description,
    receiptAttached,
    receiptUrl,
    notes,
    createdAt,
    updatedAt,
  };
}

