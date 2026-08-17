# Service360 — Enterprise Service & Operations ERP

Service360 is a premium, state-of-the-art Enterprise Resource Planning (ERP) platform custom-designed to manage field service calls, customer accounts, SLA contracts, spare parts inventory, CRM pipeline follow-ups, and master data configurations.

---

## 🚀 Core Features & How to Use the Application

### 1. Customer Directory & Rich Profiles (`/customers`)
*   **Customer Profiles**: Access a complete view of individual customer profiles, including contact information, GST ID, house number details, area/zone routing, and operational metadata.
*   **Product Warranty & AMC Tabs**:
    *   *Warranty Tab*: Displays product warranty coverage histories and an interactive **Services Covered Under Product Warranty** table.
    *   *AMC Contracts Tab*: Shows active Service Level Agreements (SLA), contract coverage values, invoice histories, and a bi-monthly **Services Covered Under AMC Contract** scheduling tracker.
*   **Technician Service Scheduling**:
    *   Any service check in a `Pending` status has a **Schedule Service** calendar action button.
    *   Clicking it opens the scheduling dialog to set the date, time, and assign one of the field technicians (*Rahul Sharma, Sneha Iyer, Priya Nair, Ahmed Khan, Vikram Rao*). The status automatically updates to `Assigned` and stores the details persistently in `localStorage`.

### 2. Spare Parts Replacement Tracker (`/service-parts-tracker`)
*   Accessible directly from the left sidebar's **Operations** menu group, or via the **Spare Parts** tab inside any Customer Profile.
*   **Field Installation Logs**: Tracks part ID, name, category, original purchase date, replacement due date, price paid, and technician notes.
*   **Overdue Filters**: Allows managers to filter spare parts by *All Statuses*, *Overdue / Due* (highlighting membrane/sediment filters requiring replacement attention), and *Installed / Completed*.
*   **Interactive Log Cards**: Click the detail eye icon on any row to open the tracking logs sheet.

### 3. CRM Leads & Dedicated Follow-ups Pipeline (`/follow-ups`)
*   Accessible from the left sidebar's **Sales & CRM** menu group.
*   **Interactive Call Schedule Dashboard**: Shows summary stat counters for *Total Follow-up Actions*, *Scheduled*, *Missed*, *Completed*, and *Pending Mail*.
*   **Add Follow-up Callback**:
    *   Click **+ New Follow-up** to open a creation drawer.
    *   Input customer/lead name, phone number, product interest, channel (Call, WhatsApp, Email, In-person), date, time, and instructions.
*   **Outcome Logger**:
    *   Click the checkmark button next to any scheduled follow-up row.
    *   Log customer response details (e.g., Converted, Quotation Requested, Rejected) and select if it is *Completed*, *Rescheduled* (opens new date/time pickers), or *Missed*.

### 4. Master Data Management (`/masters`)
*   Configure application-wide drop-downs, settings, and business rule definitions.
*   **Cleaned Interfaces**: Removed old payment terms and income category master configurations. Ticket priorities, lost reasons, service status, visit types, quotation status, and invoice types are organized in side-by-side structures.
*   **CSV Import Review Screen**:
    *   Click **Download Template** to get an customized CSV file formatted with headers corresponding to the selected master group.
    *   Click **Import** to upload files and view them on a live **Review Screen Dialog** before committing changes to the active workspace state.

---

## 🛠️ Local Development & Running

### Dependencies
This application is powered by **TanStack Start (Router)**, **React**, **TypeScript**, and **Tailwind CSS**.

### Setup Instructions
1. Install project dependencies:
   ```bash
   npm install
   ```
2. Launch the local Vite development server:
   ```bash
   npm run dev
   ```
3. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```
