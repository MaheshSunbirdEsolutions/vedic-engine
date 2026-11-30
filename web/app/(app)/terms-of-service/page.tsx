import type { Metadata } from "next";
import LegalPage, { type LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service — Jyotish Lab",
  description:
    "Terms of Service for Jyotish Lab web application and Android/iOS mobile application (com.mandavconsultancy.jyotishlab).",
};

const SECTIONS: LegalSection[] = [
  {
    heading: "1. Acceptance of Terms",
    paragraphs: [
      "By accessing or using the Jyotish Lab website or mobile application (com.mandavconsultancy.jyotishlab), operated by Sunbird E-Solutions / Mandav Consultancy, you agree to be bound by these Terms of Service and our Privacy Policy.",
    ],
  },
  {
    heading: "2. Description of Service",
    paragraphs: [
      "Jyotish Lab provides Vedic astrology calculations and traditional interpretive tools including Janma Kundli charts, divisional charts (Vargas), Vimshottari Dasha timelines, Daily Panchang, Ashtakoota Matchmaking, Daily Horoscopes, multi-system reports, astrological Q&A, PDF export/printing, and optional horoscope email delivery.",
    ],
  },
  {
    heading: "3. Astrological, Traditional & Health Disclaimer",
    bullets: [
      "Informational & Traditional Purpose Only: All charts, predictions, Muhurta windows, remedies, Lal Kitab/Bhrigu references, AI responses, and daily guidance in Jyotish Lab are provided for traditional, cultural, educational, and informational purposes only.",
      "Not Professional Advice: Outputs from Jyotish Lab do not constitute medical, health, psychological, legal, financial, or investment advice. Traditional nakshatra body-watch notes are classical correspondences and never a medical diagnosis—always consult a qualified healthcare or licensed professional for medical, legal, or financial decisions.",
      "No Guaranteed Outcomes: Astrological interpretations reflect traditional principles computed from user-supplied birth details and cannot guarantee specific future outcomes.",
    ],
  },
  {
    heading: "4. Accounts & User Responsibilities",
    bullets: [
      "You are responsible for maintaining the confidentiality of your login credentials and for the accuracy of birth details, coordinates, and time zones you enter.",
      "Email sharing of daily horoscopes is intended solely for your personal use or recipients who have consented to receive them.",
    ],
  },
  {
    heading: "5. Acceptable Use",
    paragraphs: [
      "You agree not to misuse Jyotish Lab, including attempting unauthorized access to backend APIs or user accounts, automated bulk scraping, disrupting infrastructure, or using the service in violation of applicable law.",
    ],
  },
  {
    heading: "6. Intellectual Property",
    paragraphs: [
      "The Jyotish Lab software, user interface, visual charts, translations, and compiled rule sets are the property of Sunbird E-Solutions / Mandav Consultancy or their respective licensors. Traditional Sanskrit names and referenced classical texts remain attributed to their traditional sources.",
    ],
  },
  {
    heading: "7. Service Availability & Changes",
    paragraphs: [
      "We may modify, update, suspend, or discontinue features of the web app or mobile app at any time without prior notice, including updates required for compatibility, security, or regulatory compliance.",
    ],
  },
  {
    heading: "8. Disclaimer of Warranties & Limitation of Liability",
    paragraphs: [
      "Jyotish Lab is provided on an \"as is\" and \"as available\" basis without warranties of any kind, whether express or implied. To the maximum extent permitted by applicable law, Sunbird E-Solutions / Mandav Consultancy shall not be liable for any indirect, incidental, consequential, or personal decisions arising out of or related to your use of the service.",
    ],
  },
  {
    heading: "9. Termination",
    paragraphs: [
      "We reserve the right to suspend or terminate access to accounts that violate these Terms or threaten system integrity. You may stop using the service and request deletion of your account data at any time.",
    ],
  },
  {
    heading: "10. Governing Law & Jurisdiction",
    paragraphs: [
      "These Terms of Service are governed by and construed in accordance with the laws of India, and any disputes shall be subject to the exclusive jurisdiction of the competent courts at District Mandi, Himachal Pradesh, India.",
    ],
  },
];

export default function TermsOfServicePage() {
  return (
    <LegalPage
      active="terms"
      title="Terms of Service"
      subtitle="Jyotish Lab — Web & Mobile Application Terms of Service"
      effectiveDate="November 30, 2026"
      sections={SECTIONS}
    />
  );
}

