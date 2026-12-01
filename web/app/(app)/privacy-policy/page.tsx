import type { Metadata } from "next";
import LegalPage, { CONTACT_ADDRESS, CONTACT_EMAIL, type LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy — Jyotish Lab",
  description:
    "Privacy Policy for Jyotish Lab web application and Android/iOS mobile application (com.mandavconsultancy.jyotishlab).",
};

const SECTIONS: LegalSection[] = [
  {
    heading: "1. Scope & Overview",
    paragraphs: [
      "This Privacy Policy explains how Jyotish Lab (operated by Sunbird E-Solutions / Mandav Consultancy) collects, uses, stores, and protects information when you use the Jyotish Lab web platform and the Jyotish Lab mobile application (package ID: com.mandavconsultancy.jyotishlab).",
      "By creating an account or using Jyotish Lab, you agree to the practices described in this Privacy Policy.",
    ],
  },
  {
    heading: "2. Information We Collect",
    bullets: [
      "Account & Identity Data: When you sign up or sign in (via Clerk authentication or Google Sign-In), we receive your account identifier, email address, and display name/profile details if provided.",
      "Birth & Kundli Data You Enter: Name, gender, date of birth, local time of birth, birthplace name, geographic coordinates (latitude/longitude), time zone, preferred ayanamsa/node settings, and optional notes or tags saved to your account.",
      "Interactive Feature Inputs: Questions submitted through Ask Jyotish, compatibility matching inputs, and email-sharing requests for sending your daily horoscope to your verified account email.",
      "Local Device Preferences: UI language (English/Hindi), chart style (North/South Indian), theme preference, selected horoscope chart ID, and daily notification reminder schedule stored locally on your device.",
    ],
  },
  {
    heading: "3. How We Use Your Information",
    bullets: [
      "To compute Vedic astrology charts, planetary positions, Vimshottari Dasha, Sade Sati, Panchang, Matchmaking (Ashtakoota), Daily Horoscopes, and astrological reports.",
      "To authenticate your account and sync your saved Kundli profiles securely across sessions.",
      "To send your requested daily horoscope preview or email via SMTP when explicitly triggered by you.",
      "To schedule local on-device daily horoscope reminder notifications when enabled by you in Settings.",
      "To verify internet connectivity cleanly and maintain service reliability, security, and abuse prevention.",
    ],
  },
  {
    heading: "4. Mobile App Permissions & Device Access",
    bullets: [
      "Internet & Network State: Required to communicate with Jyotish Lab servers and detect offline state.",
      "Notifications & Reminders (Android POST_NOTIFICATIONS / SCHEDULE_EXACT_ALARM): Requested only so the app can deliver your chosen daily horoscope reminder at your configured time. You can disable notifications anytime in Settings or device settings.",
      "Secure Token Storage: Authentication session tokens are stored in encrypted on-device storage (Expo SecureStore / Android Keystore / iOS Keychain).",
      "No Background GPS Location or Ad Tracking: Jyotish Lab does not track your device's background GPS location (birth locations come strictly from manual search/input), does not display third-party ads, and does not sell personal data.",
    ],
  },
  {
    heading: "5. Third-Party Service Providers",
    paragraphs: [
      "We rely on trusted infrastructure providers strictly to deliver core app functionality:",
    ],
    bullets: [
      "Clerk (Authentication & user session management, including optional Google OAuth).",
      "Supabase (Encrypted cloud database storage for user profiles and saved Kundli records with per-user access controls).",
      "Vercel (Hosting for the Jyotish Lab web interface and backend API).",
      "Configured SMTP mail server / AI providers strictly when you invoke Email Horoscope sharing or AI Q&A.",
    ],
  },
  {
    heading: "6. Data Retention & Account Deletion",
    paragraphs: [
      "Saved Kundli charts remain in your account until you delete them directly inside the app or web dashboard.",
      `You can permanently delete your entire account and all associated profile, Kundli, and subscription data anytime via Account -> Delete account on the web (/account) or Settings -> Account -> Delete account inside the Jyotish Lab mobile app, or by emailing ${CONTACT_EMAIL} from your registered email address (or writing to ${CONTACT_ADDRESS}). Verified deletion requests remove your stored profile, Kundli records, subscriptions, and login identity from our active systems.`,
    ],
  },
  {
    heading: "7. Data Security",
    paragraphs: [
      "All communications between the mobile app, web frontend, authentication provider, and backend APIs use HTTPS/TLS encryption in transit, alongside authenticated per-user database access controls.",
    ],
  },
  {
    heading: "8. Children's Privacy",
    paragraphs: [
      "Jyotish Lab is intended for general audiences and is not directed to children under the age of 13 (or the minimum digital consent age in your jurisdiction) without parental or guardian involvement. If you believe a child has submitted personal data without appropriate consent, please contact us for removal.",
    ],
  },
  {
    heading: "9. Changes to This Policy",
    paragraphs: [
      "We may update this Privacy Policy periodically as features or legal requirements evolve. Updates will be published on this page with an updated effective date.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      active="privacy"
      title="Privacy Policy"
      subtitle="Jyotish Lab — Web & Mobile Application Privacy Policy"
      effectiveDate="November 30, 2026"
      sections={SECTIONS}
    />
  );
}

