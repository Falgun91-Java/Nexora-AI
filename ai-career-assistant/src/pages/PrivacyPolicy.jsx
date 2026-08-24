import { Link } from "react-router-dom";
import { ArrowLeft, Sparkles, ShieldCheck } from "lucide-react";
import ThemeToggle from "../components/ui/ThemeToggle";

const SECTIONS = [
  {
    title: "1. Information We Collect",
    body: `We collect the information you provide directly to us when you create an account and use Nexora AI — such as your name, username, email address, and phone number — along with information generated as you use the product, like your AI conversations, uploaded resumes, and saved preferences.`,
  },
  {
    title: "2. Account and Authentication Information",
    body: `To create and secure your account, we collect your username, email address, phone number, and password (stored in hashed form, never in plain text). If you sign in with Google or GitHub, we receive the basic profile information those providers share with us (such as your name and email) to create and authenticate your account — we never see or store your password on those services.`,
  },
  {
    title: "3. AI Conversations and User Prompts",
    body: `The prompts you send to Nexora AI's features — including AI Roadmap, Interview Prep, Project Suggestions, Coding Review, and API Review — and the responses you receive are stored so you can return to a conversation later and so the AI can maintain context within that conversation. Treat conversations as you would any other personal record: avoid sharing sensitive information (such as government ID numbers or financial account details) in your prompts.`,
  },
  {
    title: "4. Resume and Uploaded Files",
    body: `If you upload a resume or other document to the Resume Analyzer, we process its contents to generate feedback and suggestions. Uploaded files are used only to provide the feature you requested and are not shared with third parties for advertising or unrelated purposes.`,
  },
  {
    title: "5. How We Use Information",
    body: `We use the information we collect to operate, maintain, and improve Nexora AI; to authenticate you and keep your account secure; to generate the AI responses, roadmaps, reviews, and summaries you request; to communicate with you about your account (such as verification codes and password resets); and to detect, prevent, and address technical issues or misuse.`,
  },
  {
    title: "6. AI Processing",
    body: `Your prompts and relevant conversation context are sent to our AI processing providers to generate a response. This processing is done to deliver the feature you're using, and the resulting content is returned to you and, where the feature supports history, stored so you can resume the conversation later.`,
  },
  {
    title: "7. Cookies and Local Storage",
    body: `We use cookies and browser local storage to keep you signed in, remember your interface preferences (such as light or dark theme and sidebar state), and remember choices you've made — including your cookie consent decision. We do not use cookies for third-party advertising or ad tracking.`,
  },
  {
    title: "8. Data Retention",
    body: `We retain account information and conversation history for as long as your account remains active, or as needed to provide the service to you. You may request deletion of your data at any time — see "Data Deletion Requests" below.`,
  },
  {
    title: "9. Data Security",
    body: `We use reasonable technical and organizational measures — such as password hashing, encrypted transport (HTTPS), and access controls — designed to protect your information. No method of transmission or storage is 100% secure, and we cannot guarantee absolute security.`,
  },
  {
    title: "10. Third-Party Services",
    body: `Nexora AI relies on third-party service providers to operate — including our AI processing provider, our transactional email provider (for verification codes and account notices), and, if you choose to use them, OAuth sign-in providers such as Google and GitHub. These providers process data on our behalf and under their own privacy terms.`,
  },
  {
    title: "11. User Rights and Choices",
    body: `Depending on your location, you may have rights to access, correct, or delete your personal information, and to object to or restrict certain processing. You can update most account information directly from your profile, and you can manage cookie preferences at any time.`,
  },
  {
    title: "12. Data Deletion Requests",
    body: `To request deletion of your account and associated data, please contact us at [Privacy Contact]. We will process verified deletion requests within a reasonable timeframe, except where we are required or permitted to retain certain information for legal or security reasons.`,
  },
  {
    title: "13. Changes to This Policy",
    body: `We may update this Privacy Policy from time to time to reflect changes to our practices or for legal, operational, or regulatory reasons. We will update the "Effective Date" below when we do. Continued use of Nexora AI after changes take effect constitutes acceptance of the revised policy.`,
  },
  {
    title: "14. Contact Information",
    body: `If you have questions about this Privacy Policy or how your information is handled, please contact us:\n\n[Company Name]\n[Contact Email]\n[Privacy Contact]`,
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="min-h-dvh bg-(--color-bg) text-(--color-text)">
      <header className="sticky top-0 z-10 border-b border-(--color-border) bg-(--color-bg)/85 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3.5 lg:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-(--color-text-muted) transition-colors hover:text-(--color-text)"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-(--color-accent-1) to-(--color-accent-2) shadow-token-sm">
              <Sparkles size={16} className="text-white" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-(--color-text)">Nexora AI</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 lg:px-6">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-(--color-text-faint) transition-colors hover:text-(--color-text)"
        >
          <ArrowLeft size={13} /> Back to Nexora AI
        </Link>

        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-(--color-panel-raised) text-(--color-accent-1)">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-(--color-text)">Privacy Policy</h1>
            <p className="mt-0.5 text-xs text-(--color-text-faint)">Effective Date: [Effective Date]</p>
          </div>
        </div>

        <p className="mb-10 text-sm leading-relaxed text-(--color-text-muted)">
          This Privacy Policy explains how [Company Name] ("Nexora AI", "we", "us") collects, uses, and protects
          information when you use our career and interview assistant application. This policy describes our
          current practices; it is not a substitute for legal advice, and it does not claim compliance with any
          specific regulation unless stated elsewhere.
        </p>

        <div className="space-y-8">
          {SECTIONS.map((section) => (
            <section key={section.title} className="scroll-mt-20">
              <h2 className="mb-2 text-base font-semibold tracking-tight text-(--color-text)">{section.title}</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-(--color-text-muted)">{section.body}</p>
            </section>
          ))}
        </div>

        <div className="mt-12 rounded-xl border border-(--color-border) bg-(--color-panel) p-5">
          <p className="text-xs leading-relaxed text-(--color-text-faint)">
            Questions about this policy or your data? Reach us at{" "}
            <span className="text-(--color-text-muted)">[Contact Email]</span>.
          </p>
        </div>
      </main>
    </div>
  );
}
