import type { Metadata } from "next";
import "./globals.css";

const repository = process.env.GITHUB_REPOSITORY?.split("/");
const repositoryPath = repository?.[1] && !repository[1].endsWith(".github.io") ? `/${repository[1]}` : "";
const siteOrigin = process.env.GITHUB_ACTIONS === "true" && repository?.[0]
  ? `https://${repository[0]}.github.io${repositoryPath}/`
  : "http://localhost:3000/";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: "Cloudgarden Courier — A Storybook Skyway Game",
  description: "Deliver magical cargo, wake floating gardens, and master the wind in an original one-button Phaser adventure.",
  applicationName: "Cloudgarden Courier",
  openGraph: {
    title: "Cloudgarden Courier",
    description: "Hold to rise. Release to fall. Leave every floating garden brighter than you found it.",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Cloudgarden Courier flying between watercolor floating gardens" }],
  },
  twitter: { card: "summary_large_image", title: "Cloudgarden Courier", description: "A storybook skyway delivery game.", images: ["/og.png"] },
  icons: { icon: "/og.png" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
