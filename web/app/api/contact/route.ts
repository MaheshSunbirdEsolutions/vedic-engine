import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(req: Request) {
  try {
    const { name, email, subject, message, recaptchaToken } = await req.json();
    if (!name || !email || !message) {
      return NextResponse.json({ error: "Name, email, and message are required." }, { status: 400 });
    }

    const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY;
    if (recaptchaSecret) {
      if (!recaptchaToken) {
        return NextResponse.json({ error: "Please complete the Google reCAPTCHA." }, { status: 400 });
      }
      const verifyRes = await fetch("https://www.google.com/recaptcha/api/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          secret: recaptchaSecret,
          response: recaptchaToken,
        }).toString(),
        signal: AbortSignal.timeout(5000),
      });
      const verifyData = await verifyRes.json();
      if (!verifyData.success) {
        console.error("reCAPTCHA siteverify failed:", verifyData);
        return NextResponse.json(
          { error: `Google reCAPTCHA verification failed (${(verifyData["error-codes"] || []).join(", ") || "unknown"}).` },
          { status: 400 }
        );
      }
    }

    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || "587");
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;
    const from = process.env.SMTP_FROM || process.env.EMAIL_FROM || user;

    if (!host || !user || !pass) {
      return NextResponse.json(
        { error: "SMTP is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env.local." },
        { status: 500 }
      );
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,
    });

    await transporter.sendMail({
      from: `"Jyotish Lab Contact" <${from}>`,
      to: "office@sunbirdesolutions.com",
      replyTo: email,
      subject: subject ? `[Jyotish Lab] ${subject}` : `[Jyotish Lab] Contact from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject || "-"}\n\nMessage:\n${message}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Contact SMTP error:", err);
    const msg = err instanceof Error ? err.message : "Failed to send email.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
