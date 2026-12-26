
import { prisma } from "../db";

export type LeadWebhookInput = {
  agencyId: string;
  eventId: string;
  name?: string;
  budget?: number | string;
  locationQuery?: string;
};

export type LeadWebhookResult =
  | {
      ok: true;
      duplicate: boolean;
      agencyId: string;
      eventId: string;
      leadId?: string;
      matchedCount: number;
      matches: Array<{ id: string; area: string; priceLabel: string }>;
    }
  | {
      ok: false;
      error: string;
    };

export async function handleLeadWebhook(
  input: LeadWebhookInput
): Promise<LeadWebhookResult> {
  const agencyId = input.agencyId.trim();
  const eventId = input.eventId.trim();

  if (!agencyId || !eventId) {
    return { ok: false, error: "MISSING_AGENCY_OR_EVENT_ID" };
  }

  // 1. Idempotency check (composite unique: @@unique([agencyId, eventId]))
  const existing = await prisma.webhookEvent.findUnique({
    where: {
      agencyId_eventId: { agencyId, eventId },
    },
  });

  if (existing) {
    return {
      ok: true,
      duplicate: true,
      agencyId,
      eventId,
      matchedCount: 0,
      matches: [],
    };
  }

  // 2. Claim event (race condition handled via P2002)
  try {
    await prisma.webhookEvent.create({
      data: { agencyId, eventId },
    });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "P2002") {
      return {
        ok: true,
        duplicate: true,
        agencyId,
        eventId,
        matchedCount: 0,
        matches: [],
      };
    }
    throw err;
  }

  const budget = Math.max(0, Number(input.budget) || 0);
  const locationQuery = (input.locationQuery ?? "").trim();
  const normalizedQuery = locationQuery.toLowerCase();

  // 3. Tenant-scoped property lookup + matching
  const properties = await prisma.property.findMany({
    where: { agencyId },
    orderBy: { createdAt: "desc" },
  });

  const matches = properties
    .filter((item) => {
      const withinBudget = budget === 0 ? true : item.price <= budget;
      const matchesArea =
        normalizedQuery === ""
          ? true
          : item.area.toLowerCase().includes(normalizedQuery);
      return withinBudget && matchesArea;
    })
    .map((item) => ({
      id: item.id,
      area: item.area,
      priceLabel: `BDT ${item.price}`,
    }));

  // 4. Persist lead under the same agencyId
  const lead = await prisma.lead.create({
    data: {
      agencyId,
      name: input.name?.trim() || null,
      budget,
      areaQuery: locationQuery || null,
    },
  });

  return {
    ok: true,
    duplicate: false,
    agencyId,
    eventId,
    leadId: lead.id,
    matchedCount: matches.length,
    matches,
  };
}



