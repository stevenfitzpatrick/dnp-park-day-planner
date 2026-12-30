export type GoogleProfile = { email: string; verified?: boolean };

const TOKEN_URL = "https://oauth2.googleapis.com/token";

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

export const googleAnswering =
  (whoHas: (code: string) => GoogleProfile): typeof fetch =>
  async (input, init) => {
    const request = new Request(input, init);
    if (request.url !== TOKEN_URL) throw new Error(`Unexpected call: ${request.url}`);
    const code = new URLSearchParams(await request.text()).get("code") ?? "";
    const { email, verified = true } = whoHas(code);
    const seconds = Math.floor(Date.now() / 1000);
    const claims = {
      iss: "https://accounts.google.com",
      aud: "client-id",
      sub: `google-${email}`,
      email,
      email_verified: verified,
      name: `Name of ${email}`,
      picture: "https://pictures.example/face.png",
      iat: seconds,
      exp: seconds + 3600,
    };
    return Response.json({
      access_token: "google-access-token",
      refresh_token: "google-refresh-token",
      expires_in: 3600,
      token_type: "Bearer",
      id_token: `${encode({ alg: "RS256", kid: "key" })}.${encode(claims)}.signature`,
    });
  };
