import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  DM_Sans,
  Noto_Sans_Devanagari,
  Noto_Serif_Devanagari,
} from "next/font/google";

import { siteMetadata } from "@/config/site-metadata";
import { PublicSiteChrome } from "@/components/layout/public-site-chrome";
import { PageTransition } from "@/components/motion/page-transition";
import { SectionMotion } from "@/components/motion/section-motion";
import { PublicSchoolSettingsProvider } from "@/components/settings/public-school-settings-provider";
import { SchoolStructuredData } from "@/components/ui/structured-data";
import { getPublicSchoolSettings } from "@/lib/settings/settings-repository";
import { getCmsText } from "@/lib/settings/cms-content";

import "./globals.css";
import "./public-layout.css";

const displayFont = Cormorant_Garamond({
  variable: "--font-vv-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const sansFont = DM_Sans({
  variable: "--font-vv-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const hindiDisplayFont = Noto_Serif_Devanagari({
  variable: "--font-vv-hi-display",
  subsets: ["devanagari"],
  weight: ["600", "700"],
});

const hindiSansFont = Noto_Sans_Devanagari({
  variable: "--font-vv-hi-sans",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
});

function normalizeSchoolFacts(value: string) {
  return value
    .replaceAll("Nursery to Class 8", "Nursery to Class 9")
    .replaceAll("through Class 8", "through Class 9")
    .replaceAll("CBSE Pattern", "MP Board")
    .replaceAll("following a CBSE Pattern", "under the MP Board");
}

function safeHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSchoolSettings();
  const seo = settings.cmsContent.seo;
  const title = getCmsText(settings.cmsContent, "seo", "siteTitle", String(siteMetadata.title ?? settings.name));
  const description = normalizeSchoolFacts(
    getCmsText(settings.cmsContent, "seo", "metaDescription", String(siteMetadata.description ?? "")),
  );
  const ogTitle = getCmsText(settings.cmsContent, "seo", "ogTitle", title);
  const ogDescription = normalizeSchoolFacts(
    getCmsText(settings.cmsContent, "seo", "ogDescription", description),
  );
  const canonical = safeHttpUrl(seo?.canonicalUrl ?? "");
  const ogImage = safeHttpUrl(seo?.ogImageUrl ?? "");

  return {
    ...siteMetadata,
    title,
    description,
    ...(seo?.keywords ? { keywords: seo.keywords.split(",").map((keyword) => keyword.trim()).filter(Boolean) } : {}),
    ...(canonical ? { alternates: { canonical } } : {}),
    openGraph: {
      ...siteMetadata.openGraph,
      title: ogTitle,
      description: ogDescription,
      ...(canonical ? { url: canonical } : {}),
      ...(ogImage ? { images: [{ url: ogImage, alt: `${settings.name} school preview` }] } : {}),
    },
    twitter: {
      ...siteMetadata.twitter,
      title: ogTitle,
      description: ogDescription,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const settings = await getPublicSchoolSettings();

  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${sansFont.variable} ${hindiDisplayFont.variable} ${hindiSansFont.variable} h-full antialiased`}
      >
      <head><meta name="google" content="notranslate" /></head>
      <body className="flex min-h-full flex-col">
        <SchoolStructuredData settings={settings} />
        <PublicSchoolSettingsProvider settings={settings}>
          <PageTransition>{children}</PageTransition>
          <SectionMotion />
          <PublicSiteChrome />
        </PublicSchoolSettingsProvider>
      </body>
    </html>
  );
}
