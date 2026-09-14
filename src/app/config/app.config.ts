export const APP_CONFIG = {
  appName: "Service360",
  appDescription: "Enterprise-grade Sales & Service ERP",
  version: "2.4.0",
  apiBaseUrl: import.meta.env?.VITE_API_BASE_URL || "https://service-api.paychey.in",
  storagePrefix: "service360_",
  pagination: {
    defaultPageSize: 10,
    pageSizeOptions: [5, 10, 25, 50, 100],
  },
  dateFormat: "yyyy-MM-dd",
  displayDateFormat: "dd/MM/yyyy",
  currency: "INR",
  currencySymbol: "₹",
};
