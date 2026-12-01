import Link from "next/link";
import Header from "@/components/Header";
import { I18nProvider } from "@/lib/i18n";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <div className="app-shell">
        <Header />
        <div className="app-main">{children}</div>
        <footer className="site-footer noprint">
          <span>Jyotish Lab</span>
          <span>·</span>
          <Link href="/privacy-policy">Privacy Policy</Link>
          <span>·</span>
          <Link href="/terms-of-service">Terms of Service</Link>
          <span>·</span>
          <Link href="/account">Delete Account</Link>
          <span>·</span>
          <a href="mailto:office@sunbirdesolutions.com">office@sunbirdesolutions.com</a>
        </footer>
      </div>
    </I18nProvider>
  );
}
