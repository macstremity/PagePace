import { z } from "zod";
import { getCurrentUserId } from "@/lib/auth";
import { logSession } from "@/lib/reading";
import { ok, fail, parseBody } from "@/lib/api";

const createSessionSchema = z
  .object({
    shelfId: z.string().min(1),
    startPage: z.number().int().min(0),
    endPage: z.number().int().min(0),
    durationSeconds: z.number().int().positive().max(86_400),
    note: z.string().max(500).optional(),
    readAt: z.string().datetime().optional(),
  })
  .refine((v) => v.endPage >= v.startPage, {
    message: "endPage must be greater than or equal to startPage",
    path: ["endPage"],
  });

// POST /api/sessions — log a reading session (the core "activity" of PagePace).
export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return fail("Not signed in", 401);

  const parsed = await parseBody(request, createSessionSchema);
  if ("error" in parsed) return parsed.error;

  try {
    const session = await logSession({
      userId,
      shelfId: parsed.data.shelfId,
      startPage: parsed.data.startPage,
      endPage: parsed.data.endPage,
      durationSeconds: parsed.data.durationSeconds,
      note: parsed.data.note,
      readAt: parsed.data.readAt ? new Date(parsed.data.readAt) : undefined,
    });
    return ok({ session }, { status: 201 });
  } catch (err) {
    return fail(err instanceof Error ? err.message : "Could not log session", 400);
  }
}
