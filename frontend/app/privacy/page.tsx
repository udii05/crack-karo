import type { Metadata } from "next";
import InfoPage from "@/components/landing/InfoPage";

export const metadata: Metadata = {
  title: "Privacy | Crack Karo",
  description: "How Crack Karo handles account, interview, and AI processing data.",
};

export default function PrivacyPage() {
  return (
    <InfoPage
      eyebrow="Legal"
      title="Privacy, plainly."
      description="This page explains the data Crack Karo needs to run your practice workspace and how it is handled."
    >
      <p>
        We store the account details you provide, the interview questions and
        transcripts you create, your scores and feedback, and the preferences you
        save in your workspace.
      </p>
      <h2 className="pt-4 text-base font-bold text-ink-900">AI processing</h2>
      <p>
        When you run an interview or ask for coaching, relevant content is sent to
        the platform's configured AI provider so it can generate questions, scores,
        and feedback. The AI credential is stored server-side and is never sent to
        the browser or stored in your account.
      </p>
      <h2 className="pt-4 text-base font-bold text-ink-900">Your choices</h2>
      <p>
        To request access, correction, or deletion of your account data, contact us
        through GitHub Issues. We do not sell personal data.
      </p>
      <p className="text-xs text-[#8b98aa]">
        This policy is a working draft and may be updated as the product evolves.
      </p>
    </InfoPage>
  );
}
