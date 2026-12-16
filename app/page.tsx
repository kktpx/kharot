import Calculator from "@/components/Calculator";
import Faq from "@/components/Faq";
import { FAQ } from "@/data/faq";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

// "<" is escaped so no text inside the JSON can close the script tag.
const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");

const APP_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  inLanguage: ["th", "en"],
  applicationCategory: "TravelApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "THB" },
};

const FAQ_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: "th",
  mainEntity: FAQ.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function Page() {
  return (
    <>
      <Calculator />
      <Faq />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(APP_LD) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(FAQ_LD) }} />
    </>
  );
}
