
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
export const updatePartnerOrderStatus = (orderId, orderStatus) => {
  return api.patch(
    `/delivery-partners/orders/${orderId}/status`,
    {
      status: orderStatus,
    }
  );
};
// Update delivery partner live GPS location
export const updatePartnerLocation = (locationData) =>
  api.patch("/delivery-partners/location", locationData);