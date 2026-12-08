import InstallPrompt from "@/components/InstallPrompt";
import "./globals.css";

export const metadata = {
  title: "BhajiWala Partner",
  description: "BhajiWala delivery partner dashboard",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "BW Partner" },
  icons: {
    icon: [
      { url: "/icons/partner-icon.svg", type: "image/svg+xml" },
      { url: "/icons/partner-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/partner-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/partner-192.png",
  },
};

export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#16833b" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <InstallPrompt />
        {children}
      </body>
    </html>
  );
}
