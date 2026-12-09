import type { Metadata } from "next";
import InfoPage from "@/components/landing/InfoPage";

export const metadata: Metadata = {
  title: "Integrations | Crack Karo",
  description: "Crack Karo is powered by a server-managed Gemini integration.",
};

export default function IntegrationsPage() {
  return (
    <InfoPage
      eyebrow="Product"
      title="AI that is ready when you are."
      description="Crack Karo uses a server-managed Gemini integration. There are no provider keys to connect or manage in your workspace."
    >
      <p>
        Interview questions, answer scoring, coaching, and job analysis are
        generated through the platform's Gemini configuration. The browser never
        receives the AI credential.
      </p>
      <h2 className="pt-4 text-base font-bold text-ink-900">What this means for you</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>No API key setup inside the product</li>
        <li>No provider key stored in your account</li>
        <li>One consistent AI experience across practice modes</li>
      </ul>
      <p>
        AI availability and model behaviour are managed by the Crack Karo workspace
        administrator. Provider-side outages can still affect AI-generated feedback.
      </p>
    </InfoPage>
  );
}
