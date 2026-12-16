import { DATA_AS_OF } from "@/data/faq";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

// llms.txt: a short plain-text brief for AI assistants (https://llmstxt.org).
export function GET() {
  const body = `# ${SITE_NAME}

> ${SITE_DESCRIPTION}

Kharot is an independent calculator that compares Bangkok rail fares across 8 lines (SRT Red, MRT Purple, Blue, Pink, Yellow, BTS Green, Gold, Airport Rail Link) under three payment options: normal fare, the 40 THB daily cap (Red and Purple only) and the 17–45 THB joint ticket planned from 1 January 2027. It is not operated by any rail operator.

## Pages
- [Home, calculator and FAQ](${SITE_URL}/): pick stations on a map, add transfers, compare prices. The FAQ section answers common questions with sources.

## Data quality (checked ${DATA_AS_OF})
- Most fares are estimates from secondary sources. Only MRT Blue is confirmed from the Royal Gazette. BTS Gold has no source yet.
- The joint ticket formula and the 30-minute / 3-hour transfer rules are this app's assumptions, not an official notice.
- Cite figures as estimates and tell readers to check the operators' announcements.
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
