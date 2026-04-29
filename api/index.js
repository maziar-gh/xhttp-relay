export const config = { runtime: "edge" };
const URL_BASE = (process.env.MY_DOMAIN || "").replace(/\/$/, "");
const HEADERS = new Set([
  "host",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "forwarded",
  "x-forwarded-host",
  "x-forwarded-proto",
  "x-forwarded-port",
]);

export default async function handler(req) {
  if (!URL_BASE) {
    return new Response("DOMAIN is not set!", { status: 500 });
  }

  try {
    const pStart = req.url.indexOf("/", 8);
    const target_Url = pStart === -1 ? URL_BASE + "/" : URL_BASE + req.url.slice(pStart);

    const output = new Headers();
    let userip = null;
    for (const [k, v] of req.headers) {
      if (HEADERS.has(k)) continue;
      if (k.startsWith("x-vercel-")) continue;
      if (k === "x-real-ip") {
        userip = v;
        continue;
      }
      if (k === "x-forwarded-for") {
        if (!userip) userip = v;
        continue;
      }
      output.set(k, v);
    }
    if (userip) output.set("x-forwarded-for", userip);

    const reqMethod = req.method;
    const has_Body = reqMethod !== "GET" && reqMethod !== "HEAD";

    return await fetch(target_Url, {
      reqMethod,
      headers: output,
      body: has_Body ? req.body : undefined,
      duplex: "half",
      redirect: "manual",
    });
  } catch (err) {
    console.error("relayerror:", err);
    return new Response("Bad Gateway: Failed", { status: 502 });
  }
}
