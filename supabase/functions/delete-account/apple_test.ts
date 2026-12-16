import { strict as assert } from "node:assert";
import {
  exportJWK,
  exportPKCS8,
  generateKeyPair,
  jwtVerify,
  SignJWT,
} from "npm:jose@6.1.3";
import { revokeApple } from "./apple.ts";

Deno.test("Apple exchange, identity validation and revocation without network access", async (t) => {
  const apple = await generateKeyPair("RS256");
  const client = await generateKeyPair("ES256", { extractable: true });
  const issuer = "https://appleid.apple.com";
  const bundle = "com.qdequele.Cinemax";
  const original = globalThis.fetch;
  const env = {
    APPLE_SIGN_IN_KEY_ID: "test-key",
    APPLE_SIGN_IN_PRIVATE_KEY: await exportPKCS8(client.privateKey),
  };
  const old = Object.keys(env).map((key) => [key, Deno.env.get(key)] as const);
  try {
    for (const [k, v] of Object.entries(env)) Deno.env.set(k, v);
    for (
      const scenario of [
        "success",
        "exchange failed",
        "wrong account",
        "revocation failed",
      ]
    ) {
      await t.step(scenario, async () => {
        const calls: string[] = [];
        globalThis.fetch = async (input, init) => {
          const url = String(input);
          if (url === issuer + "/auth/keys") {
            return Response.json({
              keys: [{ ...await exportJWK(apple.publicKey), kid: "apple" }],
            });
          }
          const body = init?.body as URLSearchParams;
          assert.equal(init?.method, "POST");
          assert.equal(body.get("client_id"), bundle);
          await jwtVerify(body.get("client_secret")!, client.publicKey, {
            audience: issuer,
            subject: bundle,
            issuer: "A8LSTC9XLW",
            algorithms: ["ES256"],
          });
          if (url === issuer + "/auth/token") {
            assert.equal(body.get("code"), "sample-code");
            calls.push("exchange");
            if (scenario === "exchange failed") {
              return new Response(null, { status: 400 });
            }
            const id_token = await new SignJWT({}).setProtectedHeader({
              alg: "RS256",
              kid: "apple",
            })
              .setIssuer(issuer).setAudience(bundle).setIssuedAt()
              .setExpirationTime("2m")
              .setSubject(scenario === "wrong account" ? "other" : "owner")
              .sign(apple.privateKey);
            return Response.json({ id_token, refresh_token: "sample-token" });
          }
          assert.equal(url, issuer + "/auth/revoke");
          assert.equal(body.get("token"), "sample-token");
          assert.equal(body.get("token_type_hint"), "refresh_token");
          calls.push("revoke");
          return new Response(null, {
            status: scenario === "revocation failed" ? 500 : 200,
          });
        };
        const attempt = revokeApple("sample-code", "owner");
        if (scenario === "success") await attempt;
        else await assert.rejects(attempt);
        assert.deepEqual(
          calls,
          ["wrong account", "exchange failed"].includes(scenario)
            ? ["exchange"]
            : ["exchange", "revoke"],
        );
      });
    }
  } finally {
    globalThis.fetch = original;
    for (const [k, v] of old) {
      if (v === undefined) Deno.env.delete(k);
      else Deno.env.set(k, v);
    }
  }
});
