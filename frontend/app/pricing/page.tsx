import type { Metadata } from "next";
import InfoPage from "@/components/landing/InfoPage";

export const metadata: Metadata = {
  title: "Pricing | Crack Karo",
  description: "Create a free Crack Karo workspace and start practising.",
};

export default function PricingPage() {
  return (
    <InfoPage
      eyebrow="Product"
      title="Start free."
      description="Crack Karo does not charge a subscription today. Create a workspace and start practising with the platform's AI integration."
    >
      <p>
        AI usage is provided through the workspace's server-side Gemini
        configuration. You do not need to connect a personal API key.
      </p>
      <h2 className="pt-4 text-base font-bold text-ink-900">What you need</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>A free Crack Karo account</li>
        <li>A quiet space to practise out loud</li>
        <li>A role or interview type to prepare for</li>
      </ul>
      <p>
        No credit card is required to create an account. Pricing and usage limits
        may change as the product moves toward general availability.
      </p>
    </InfoPage>
  );
}
