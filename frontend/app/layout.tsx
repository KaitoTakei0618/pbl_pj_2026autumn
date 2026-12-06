
import type { Metadata } from "next";
import "./globals.css";

import { AuthProvider } from "../contexts/AuthContext";

export const metadata: Metadata = {
  title: {
    default: "オモマヂ | OMOMAJI",
    template: "%s | オモマヂ",
  },
  description: "思い出と、もっと間近に。",
  applicationName: "OMOMAJI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
