export { CustomersPage } from "./components/CustomersPage";
export { AddCustomerPage } from "./components/AddCustomerPage";
export { CustomerDetailPage } from "./components/CustomerDetailPage";
export { AddCustomerProductPage } from "./components/AddCustomerProductPage";
export { CustomerBillingPage } from "./components/CustomerBillingPage";
export { NewCustomerServicePage } from "./components/NewCustomerServicePage";
export { customerService } from "./services/customer.service";
export { customerProductService } from "./services/customer-product.service";
export { customerSparePartService } from "./services/customer-spare-part.service";
export { customerServiceRequestService } from "./services/customer-service-request.service";
export { useCustomers } from "./hooks/useCustomers";
export * from "@/types/customer.types";
export type {
  CustomerProductType,
  CreateCustomerProductInput,
  UpdateCustomerProductInput,
  CustomerProductListResult,
  ListCustomerProductsParams,
} from "@/types/customer-product.types";
export type {
  CustomerSparePart,
  CreateCustomerSparePartInput,
  UpdateCustomerSparePartInput,
  ReplacementStatus,
} from "@/types/customer-spare-part.types";
