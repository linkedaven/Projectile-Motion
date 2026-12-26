import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Projectile Motion Simulator — No Drag vs Linear vs Quadratic Drag",
  description:
    "An interactive projectile motion simulator. Launch a projectile under no drag, linear drag, and quadratic drag, and watch the three trajectories race in real time with live height, speed, and range readouts.",
  keywords: [
    "projectile motion",
    "drag",
    "physics simulator",
    "quadratic drag",
    "linear drag",
    "kinematics",
    "trajectory",
  ],
  openGraph: {
    title: "Projectile Motion — three drag models, one launch",
    description:
      "Compare no drag, linear drag, and quadratic drag side by side in a live, animated simulator.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0e1319",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} bg-background`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
