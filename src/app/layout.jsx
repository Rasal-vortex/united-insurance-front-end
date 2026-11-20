import "./globals.css";
import { ToastProvider } from "@/components/ui/toast-provider";

export const metadata = {
  title: "United Insurance CRM",
  description:
    "Insurance CRM for policy administration, claims processing, customer operations, and branch management.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#f1f6fa] text-[#183d50] font-sans antialiased"><ToastProvider>{children}</ToastProvider></body>
    </html>
  );
}
