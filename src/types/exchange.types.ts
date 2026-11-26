export type ExchangeStatus =
  | 'Received'
  | 'Inspection Pending'
  | 'Refurbished'
  | 'Scrapped';

export interface ExchangeTransaction {
  id: string;
  exchangeTransactionId?: string;
  organizationId: string;
  customerId: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
  invoiceId?: string | null;
  invoiceNumber?: string | null;
  newProductId?: string | null;
  exchangeProductName: string;
  offerPrice: number;
  exchangeImageUrl?: string | null;
  status: ExchangeStatus | string;
  brand?: string | null;
  modelNumber?: string | null;
  serialNumber?: string | null;
  productCondition?: string | null;
  notes?: string | null;
  createdDate: number;
  updatedDate: number;
}

export interface CreateExchangeInput {
  customerId?: string | null;
  invoiceId?: string;
  invoiceNumber?: string;
  newProductId?: string | null;
  exchangeProductName: string;
  offerPrice: number;
  exchangeImageUrl?: string | null;
  status?: ExchangeStatus | string;
  brand?: string | null;
  modelNumber?: string | null;
  serialNumber?: string | null;
  productCondition?: string | null;
  notes?: string | null;
}

export interface UpdateExchangeInput {
  exchangeProductName?: string;
  offerPrice?: number;
  exchangeImageUrl?: string | null;
  status?: ExchangeStatus | string;
  brand?: string | null;
  modelNumber?: string | null;
  serialNumber?: string | null;
  productCondition?: string | null;
  notes?: string | null;
}

export interface ExchangeQueryParams {
  customerId?: string;
  organizationId?: string;
  status?: string;
  search?: string;
  q?: string;
  invoiceId?: string;
  invoiceNumber?: string;
  page?: number;
  limit?: number;
}
