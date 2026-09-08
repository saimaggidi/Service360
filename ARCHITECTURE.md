# Service360 ERP — Architecture Documentation

## 1. Overview
Service360 ERP is an enterprise-grade Sales & Service ERP application built using React 19, TypeScript 5.8, TanStack Router, TanStack Query, and Tailwind CSS. The frontend is structured cleanly using a **Feature-Sliced Architecture** that cleanly separates presentation UI, state hooks, domain services, types, and mock/repository layers.

---

## 2. Directory Structure & Responsibilities

```
src/
│
├── app/                          # Core App Configuration, Providers & Route Guards
│   ├── config/
│   │   └── app.config.ts         # Central app parameters, version, pagination & format configs
│   ├── providers/
│   │   ├── QueryProvider.tsx     # React Query client provider setup
│   │   ├── AuthProvider.tsx      # Global auth context & simulation user switcher
│   │   └── AppProviders.tsx      # Provider composition wrapper
│   ├── router/
│   │   └── router.tsx            # TanStack Router type definitions & factory
│   └── guards/
│       ├── AuthGuard.tsx         # Route authentication protection guard
│       └── PermissionGuard.tsx   # Role-Based Access Control (RBAC) permission boundary
│
├── components/                   # Global Components
│   ├── ui/                       # Preserved Radix UI / Shadcn UI primitive components
│   └── shared/                   # Generic infrastructure components
│       ├── PageHeader.tsx        # Top page title & action bar
│       ├── DataTable.tsx         # Reusable paginated data table
│       ├── FilterBar.tsx         # Search & filter toolbar
│       ├── StatCard.tsx          # KPI metric display card
│       ├── StatusBadge.tsx       # Domain status color badge
│       ├── ConfirmDialog.tsx     # Confirmation alert modal
│       └── PermissionGuard.tsx   # Inline permission protection
│
├── features/                     # Modular Feature Slices (Domain Modules)
│   ├── leads/                    # Leads CRM pipeline & conversion
│   ├── customers/                # Customer directory & 360 profile
│   ├── sales/                    # Sales orders & revenue
│   ├── quotations/               # Price proposals & quote builder
│   ├── inventory/                # Spare parts & warehouse stock
│   ├── services/                 # Service calls & technician dispatch
│   ├── finance/                  # Payments, expenses, due payments
│   ├── masters/                  # ERP Master definitions & categories
│   ├── staff/                    # Staff list & performance
│   └── auth/                     # Authentication & login
│
├── services/                     # Infrastructure & Communication Layer
│   ├── api/                      # REST API client infrastructure
│   │   ├── api-client.ts         # Standardized HTTP client (get, post, put, delete)
│   │   ├── api-error.ts          # Strongly typed ApiError class
│   │   └── api-response.ts       # API response envelope builders
│   └── storage/                  # Persistent Repository Storage Layer
│       ├── storage.service.ts    # Key-value persistent storage helper
│       └── repository.service.ts # Generic StorageRepository<T> for reactive localStorage state
│
├── types/                        # Core TypeScript Domain Models
│   ├── common.types.ts           # Shared pagination, sorting & response types
│   ├── api.types.ts              # API contracts & query option types
│   └── auth.types.ts             # User roles & session types
│
├── constants/                    # Application & Domain Constants
│   ├── app.constants.ts          # Central system constants
│   ├── lead.constants.ts         # Lead statuses & sources
│   └── status.constants.ts       # Global status tones & colors
│
├── lib/                          # Utility & helper modules
│   ├── utils.ts                  # Classname merging (`cn`) helper
│   ├── permissions.ts            # RBAC helper functions & simulation switcher
│   └── error-capture.ts          # Global error handling
│
└── routes/                       # Thin TanStack Router route definitions (< 30 lines each)
```

---

## 3. Feature Slice Anatomy (`src/features/<feature>/`)

Each domain module follows a standard modular layout:

```
features/leads/
├── components/         # Feature presentation UI components (LeadsPage, LeadTable, LeadDrawer)
├── hooks/              # Feature custom hooks (useLeads, useLeadDetails)
├── services/           # Service layer wrapping data access / REST API (lead.service.ts)
├── types/              # Domain interfaces & types (lead.types.ts)
├── constants/          # Feature constants & status tones (lead.constants.ts)
├── data/               # Module initial seed mock dataset (lead.mock.ts)
└── index.ts            # Barrel export index
```

---

## 4. REST API & PostgreSQL Integration Guide

Currently, feature services use `StorageRepository<T>` to manage local data reactivity in `localStorage`.
To connect any feature module to a PostgreSQL backend REST API, simply update the methods in the feature service (e.g. `lead.service.ts`):

```typescript
// Example transition from mock repository to REST API:
import { apiClient } from "@/services/api/api-client";
import type { LeadItem } from "@/types/lead.types";

class LeadService {
  public async getLeads(): Promise<LeadItem[]> {
    const res = await apiClient.get<LeadItem[]>("/leads");
    return res.data;
  }

  public async createLead(data: Omit<LeadItem, "id">): Promise<LeadItem> {
    const res = await apiClient.post<LeadItem>("/leads", data);
    return res.data;
  }
}
```
No changes are required in the UI components or hooks when connecting to real backend REST APIs!
