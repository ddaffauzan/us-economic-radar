import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "US Economic News | DaffaFX",
  description: "US macroeconomic intelligence terminal — rates, inflation, employment, growth and market impact.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}