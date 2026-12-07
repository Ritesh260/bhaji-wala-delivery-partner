
import api from "./axios";

// GET DELIVERY PARTNER PROFILE
export const getDeliveryPartnerProfile = () => {
  return api.get("/delivery-partners/me");
};

// GET APPLICATION STATUS
export const getDeliveryPartnerApplicationStatus = () => {
  return api.get("/delivery-partners/application-status");
};

// GET DELIVERY PARTNER DASHBOARD
export const getDeliveryPartnerDashboard = () => {
  return api.get("/delivery-partners/dashboard");
};

// UPDATE DELIVERY PARTNER AVAILABILITY
export const updateDeliveryPartnerAvailability = (isOnline) => {
  return api.patch("/delivery-partners/availability", {
    isOnline,
  });
};

// GET ASSIGNED ORDER
export const getAssignedOrder = () => {
  return api.get("/delivery-partners/assigned-order");
};

// ACCEPT MANUALLY ASSIGNED ORDER
export const acceptAssignedOrder = (orderId) => {
  return api.patch(`/delivery-partners/orders/${orderId}/accept`);
};

// REJECT MANUALLY ASSIGNED ORDER
export const rejectAssignedOrder = (orderId) => {
  return api.patch(`/delivery-partners/orders/${orderId}/reject`);
};

// ACCEPT AUTOMATIC ORDER OFFER
export const getCurrentOrderOffer = () =>
  api.get("/delivery-partners/offers/current");

export const acceptOrderOffer = (orderId) => {
  return api.patch(
    `/delivery-partners/offers/${orderId}/accept`
  );
};

// REJECT AUTOMATIC ORDER OFFER
export const rejectOrderOffer = (orderId, reason = "") => {
  return api.patch(
    `/delivery-partners/offers/${orderId}/reject`,
    { reason }
  );
};

// UPDATE ORDER STATUS
// UPDATE ORDER STATUS
export const updatePartnerOrderStatus = (
  orderId,
  orderStatus,
  extraData = {}
) => {
  return api.patch(
    `/delivery-partners/orders/${orderId}/status`,
    {
      status: orderStatus,
      ...extraData,
    }
  );
};
// Update delivery partner live GPS location
export const updatePartnerLocation = (locationData) =>
  api.patch("/delivery-partners/location", locationData);

export const getPartnerFinanceSummary = () => api.get("/delivery-partners/finance/summary");
export const getPartnerEarnings = (params = {}) => api.get("/delivery-partners/finance/earnings", { params });
export const getPartnerDeliveryHistory = (params = {}) => api.get("/delivery-partners/finance/deliveries", { params });
export const getPartnerNotifications = () => api.get("/delivery-partners/finance/notifications");
export const requestPartnerPayout = (amount) => api.post("/delivery-partners/finance/payouts", { amount });
export const getPartnerPayouts = () => api.get("/delivery-partners/finance/payouts");
export const getPartnerCOD = () => api.get("/delivery-partners/finance/cod");
export const getPartnerBankDetails = () => api.get("/delivery-partners/finance/bank-details");
export const updatePartnerBankDetails = (bankDetails) => api.patch("/delivery-partners/finance/bank-details", bankDetails);
export const reportDeliveryIssue = (orderId, data) => api.post(`/delivery-partners/finance/orders/${orderId}/issues`, data);
