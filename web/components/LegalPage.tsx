import Link from "next/link";

export type LegalSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

type LegalPageProps = {
  active: "privacy" | "terms";
  title: string;
  subtitle: string;
  effectiveDate: string;
  sections: LegalSection[];
};

export const CONTACT_EMAIL = "office@sunbirdesolutions.com";
export const CONTACT_ADDRESS =
  "House No. 228/2, Near Government School, Purani Mandi, District Mandi – 175001, Himachal Pradesh, India";

export default function LegalPage({ active, title, subtitle, effectiveDate, sections }: LegalPageProps) {
  return (
    <div className="page legal-page">
      <div className="legal-nav noprint">
        <Link href="/" className="btn light">
          ← Back to Jyotish Lab
        </Link>
        <div className="btnrow">
          <Link
            href="/privacy-policy"
            className={active === "privacy" ? "btn" : "btn light"}
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms-of-service"
            className={active === "terms" ? "btn" : "btn light"}
          >
            Terms of Service
          </Link>
        </div>
      </div>

      <article className="card legal-card">
        <div className="legal-head">
          <span className="chip">Effective: {effectiveDate}</span>
          <h1>{title}</h1>
          <p className="note legal-sub">{subtitle}</p>
        </div>

        {sections.map((sec, idx) => (
          <section key={idx} className="legal-section">
            <h2>{sec.heading}</h2>
            {sec.paragraphs?.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            {sec.bullets && sec.bullets.length > 0 && (
              <ul>
                {sec.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section className="legal-contact">
          <h2>Contact Us</h2>
          <p>
            For privacy inquiries, data deletion requests, or legal questions regarding{" "}
            <strong>Jyotish Lab</strong> (operated by <strong>Sunbird E-Solutions / Mandav Consultancy</strong>),
            please reach us at:
          </p>
          <p>
            <strong>Email:</strong>{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            <br />
            <strong>Address:</strong> {CONTACT_ADDRESS}
          </p>
        </section>
      </article>
    </div>
  );
}

