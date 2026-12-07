
import api from "./axios";

// REGISTER DELIVERY PARTNER
export const registerDeliveryPartner = (formData) => {
  return api.post("/delivery-partners/register", formData);
};

// Request and verify delivery partner email OTP using mobile or email identity
export const requestDeliveryPartnerOtp = (identifier) => api.post(
  "/delivery-partners/login/request-otp",
  { identifier }
);

export const resendDeliveryPartnerOtp = (identifier) => api.post(
  "/delivery-partners/login/resend-otp",
  { identifier }
);

export const loginDeliveryPartner = async ({ identifier, otp }) => {
  const response = await api.post("/delivery-partners/login", { identifier, otp });

  const token =
    response.data?.token ||
    response.data?.data?.token;

  if (token && typeof window !== "undefined") {
    localStorage.setItem("deliveryPartnerToken", token);
  }

  return response;
};

// LOGOUT DELIVERY PARTNER
export const logoutDeliveryPartner = () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("deliveryPartnerToken");
  }
};
