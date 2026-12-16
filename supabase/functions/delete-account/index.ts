/**
 * Deletes the signed-in user's account: their sign-in, profile, backed-up history, friendships, recommendations,
 * cards and blocks (every table cascades from auth.users through public.profiles). App Review requires apps that
 * let people create an account to let them delete it from the app (guideline 5.1.1(v)).
 *
 * POST with the user's session (supabase.functions.invoke sends it). Returns { deleted: true }.
 * What the app keeps on the phone (the SQLite library) is the phone's, and stays there.
 */
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { revokeApple } from "./apple.ts";

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return Response.json({ error: "Use POST." }, { status: 405 });
    }
    const id = ctx.userClaims?.id;
    if (!id) return Response.json({ error: "Sign in first." }, { status: 401 });

    const body = await req.json().catch(() => null);
    if (
      !body || typeof body !== "object" || Array.isArray(body) ||
      (body.expectedUserId !== undefined && body.expectedUserId !== id)
    ) {
      return Response.json({ error: "Invalid deletion request." }, {
        status: 400,
      });
    }

    const admin = ctx.supabaseAdmin.auth.admin;
    const { data, error: lookupError } = await admin.getUserById(id);
    if (lookupError || !data.user?.identities) {
      return Response.json({ error: "Could not verify account." }, {
        status: 503,
      });
    }
    const apple = data.user.identities.find((identity) =>
      identity.provider === "apple"
    );
    if (apple) {
      const subject = apple.identity_data?.sub ?? apple.id;
      if (
        typeof subject !== "string" || !subject ||
        typeof body.appleCode !== "string" || !body.appleCode
      ) {
        return Response.json({
          error: "Confirm your Apple Account in the latest app.",
        }, { status: 409 });
      }
      try {
        await revokeApple(body.appleCode, subject);
      } catch {
        // Never log Apple responses, authorization codes or signing material.
        return Response.json(
          { error: "Could not revoke Apple authorization." },
          { status: 502 },
        );
      }
    }
    const { error } = await admin.deleteUser(id);
    if (error) {
      return Response.json({ error: "Could not delete account." }, {
        status: 500,
      });
    }
    return Response.json({ deleted: true });
  }),
};
