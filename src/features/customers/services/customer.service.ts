import { StorageRepository } from "@/services/storage/repository.service";
import type { Customer } from "@/types/customer.types";
import { customers as defaultCustomersData } from "@/lib/mock-data";

const initialCustomers: Customer[] = defaultCustomersData.map((c: any, index: number) => ({
  id: c.id || `CUS-${1000 + index}`,
  sl: String(index + 1).padStart(2, "0"),
  name: c.name,
  phone: c.phone || "+91 98450 00000",
  email: c.contact ? `${c.contact.toLowerCase().replace(/\s+/g, ".")}@example.com` : undefined,
  address: `${c.city || "Bengaluru"}, India`,
  city: c.city || "Bengaluru",
  status: (c.status || "Active") as any,
  joinedDate: "2025-01-15",
  totalSpent: c.value || 50000,
  productsCount: 2,
}));

class CustomerService {
  private repo = new StorageRepository<Customer>("customers", initialCustomers);

  public getCustomers(): Customer[] {
    return this.repo.getAll();
  }

  public getCustomerById(id: string): Customer | undefined {
    return this.repo.getById(id);
  }

  public createCustomer(customer: Omit<Customer, "id"> & { id?: string }): Customer {
    const newId = customer.id || `CUS-${Date.now()}`;
    const newCustomer: Customer = {
      ...customer,
      id: newId,
      joinedDate: customer.joinedDate || new Date().toISOString().split("T")[0],
    };
    return this.repo.create(newCustomer);
  }

  public updateCustomer(id: string, updates: Partial<Customer>): Customer | undefined {
    return this.repo.update(id, updates);
  }

  public deleteCustomer(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (customers: Customer[]) => void) {
    return this.repo.subscribe(callback);
  }
}

export const customerService = new CustomerService();
