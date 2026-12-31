import { guard } from "@/lib/auth";
import { saveCatalog, StaleError } from "@/lib/store";
import { InvalidError, parseCatalog } from "@/lib/validate";

export async function PUT(request: Request) {
  const refused = guard(request);
  if (refused) return refused;
  try {
    return Response.json(await saveCatalog(parseCatalog(await request.json().catch(() => null))));
  } catch (error) {
    if (error instanceof InvalidError) return Response.json({ error: error.message }, { status: 400 });
    if (error instanceof StaleError)
      return Response.json({ error: "The shop was changed in another tab or device. Reload this page to get the latest version." }, { status: 409 });
    console.error("Could not save the shop:", error);
    const hint = process.env.VERCEL && !process.env.MONGODB_URI ? " Add MONGODB_URI in your Vercel settings." : " Check the database connection.";
    return Response.json({ error: `Your changes were not saved.${hint}` }, { status: 500 });
  }
}
