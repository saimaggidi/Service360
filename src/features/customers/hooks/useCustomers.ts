import { useState, useEffect, useMemo } from "react";
import { customerService } from "../services/customer.service";
import type { Customer } from "@/types/customer.types";

export function useCustomers() {
  const [customers, setCustomers] = useState<Customer[]>(() => customerService.getCustomers());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    const unsubscribe = customerService.subscribe((updated) => {
      setCustomers(updated);
    });
    customerService
      .listCustomers({ limit: 100 })
      .then((res) => {
        if (Array.isArray(res.data)) {
          setCustomers(res.data.map((item) => customerService.mapApiItemToCustomer(item)));
        }
      })
      .catch((err: unknown) => {
        console.warn("Failed to fetch organization customers:", err);
      });
    return unsubscribe;
  }, []);

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchSearch =
        search === "" ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.phone.includes(search) ||
        (c.city && c.city.toLowerCase().includes(search.toLowerCase()));

      const matchStatus = statusFilter === "ALL" || c.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [customers, search, statusFilter]);

  const stats = useMemo(() => {
    const total = customers.length;
    const active = customers.filter((c) => c.status === "Active").length;
    const vip = customers.filter((c) => c.status === "VIP").length;
    return { total, active, vip };
  }, [customers]);

  return {
    customers: filteredCustomers,
    allCustomers: customers,
    stats,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    createCustomer: customerService.createCustomer.bind(customerService),
    updateCustomer: customerService.updateCustomer.bind(customerService),
    deleteCustomer: customerService.deleteCustomer.bind(customerService),
  };
}
