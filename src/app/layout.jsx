import "./globals.css";
import { headers } from "next/headers";
import { ToastProvider } from "@/components/ui/toast-provider";

export async function generateMetadata() {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host");
  const forwardedProtocol = requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (host
    ? `${forwardedProtocol || "https"}://${host}`
    : "http://localhost:3000");

  return {
    metadataBase: new URL(siteUrl),
    title: "United Insurance CRM",
    description:
      "Insurance CRM for policy administration, customer operations, and branch management.",
    openGraph: {
      title: "United Insurance Agency",
      description: "Trusted vehicle insurance solutions for cars, two-wheelers, and commercial vehicles.",
      images: [{
        url: "/og-image.png",
        width: 1734,
        height: 907,
        alt: "United Insurance Agency — Vehicle Insurance You Can Trust",
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: "United Insurance Agency",
      description: "Trusted vehicle insurance solutions for cars, two-wheelers, and commercial vehicles.",
      images: ["/og-image.png"],
    },
  };
}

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
