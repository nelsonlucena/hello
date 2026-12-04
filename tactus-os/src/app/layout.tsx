import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { Shell } from "@/components/shell/Shell";

export const metadata: Metadata = {
  title: "TACTUS OS — Voice-to-Margin Intelligence",
  description: "Closed-Loop Action & P&L Intelligence OS para Seguros e Bancos",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="font-sans">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
