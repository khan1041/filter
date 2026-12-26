

import express, { Request, Response } from "express";
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 4000;

app.get("/health", (_req: Request, res: Response) => {
  res.json({ ok: true, service: "estate-agent-os" });
});

app.post("/webhooks/leads", (req: Request, res: Response) => {
  const { agencyId, eventId, budget } = req.body ?? {};

  if (!agencyId || !eventId) {
    return res.status(400).json({
      ok: false,
      error: "MISSING_AGENCY_OR_EVENT_ID",
    });
  }

  return res.status(200).json({
    ok: true,
    agencyId,
    eventId,
    budget: Number(budget) || 0,
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});


