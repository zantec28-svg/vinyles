import { Jost, Shrikhand } from "next/font/google";

// Enseigne (années 70) et texte courant (façon dos de pochette).
const enseigne = Shrikhand({ weight: "400", subsets: ["latin"], variable: "--f-enseigne" });
const texte = Jost({ subsets: ["latin", "latin-ext"], variable: "--f-texte" });

export const metadata = {
  title: "Mes vinyles",
  description: "Suivi de ma collection de vinyles.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1f5550" },
    { media: "(prefers-color-scheme: dark)", color: "#0f2b2a" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${enseigne.variable} ${texte.variable}`}>
      <body>{children}</body>
    </html>
  );
}
