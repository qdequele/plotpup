import {
  createRemoteJWKSet,
  importPKCS8,
  jwtVerify,
  SignJWT,
} from "npm:jose@6.1.3";

const issuer = "https://appleid.apple.com";
const clientId = "com.qdequele.Cinemax";
const keys = createRemoteJWKSet(new URL("/auth/keys", issuer));

async function clientSecret() {
  const keyId = Deno.env.get("APPLE_SIGN_IN_KEY_ID");
  const pem = Deno.env.get("APPLE_SIGN_IN_PRIVATE_KEY")?.replaceAll(
    "\\n",
    "\n",
  );
  if (!keyId || !pem) throw new Error("Missing Apple configuration");
  const key = await importPKCS8(pem, "ES256");
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: keyId })
    .setIssuer("A8LSTC9XLW")
    .setSubject(clientId)
    .setAudience(issuer)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(key);
}

// Use a single-use native authorization code at deletion time. Never persist the resulting tokens.
export async function revokeApple(code: string, subject: string) {
  const client_secret = await clientSecret();
  async function post(path: string, fields: Record<string, string>) {
    const response = await fetch(issuer + path, {
      method: "POST",
      redirect: "error",
      body: new URLSearchParams({
        client_id: clientId,
        client_secret,
        ...fields,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (response.status !== 200) throw new Error("Apple request failed");
    return response;
  }
  const exchange = await post("/auth/token", {
    code,
    grant_type: "authorization_code",
  });
  const { id_token, refresh_token } = await exchange.json();
  if (
    typeof refresh_token !== "string" || !refresh_token ||
    typeof id_token !== "string"
  ) {
    throw new Error("Missing Apple tokens");
  }
  // The account being deleted must own the Apple grant, even when signed in via email.
  await jwtVerify(id_token, keys, {
    algorithms: ["RS256"],
    issuer,
    audience: clientId,
    subject,
    requiredClaims: ["exp", "iat"],
  });
  await post("/auth/revoke", {
    token: refresh_token,
    token_type_hint: "refresh_token",
  });
}
