export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/flight") {
      if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
      return GET(request, env.AERODATABOX_API_KEY);
    }
    if (pathname === "/api/baggage") {
      if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
      return baggage.GET(request);
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    const asset = assets[pathname === "/" ? "/index.html" : pathname];
    if (!asset) return new Response("Not found", { status: 404 });
    const [contentType, base64] = asset;
    const headers = {
      "Content-Type": contentType,
      "Cache-Control": pathname.startsWith("/_next/static/") ? "public, max-age=31536000, immutable" : "no-cache",
      "X-Content-Type-Options": "nosniff",
    };
    return new Response(request.method === "HEAD" ? null : Uint8Array.from(atob(base64), (character) => character.charCodeAt(0)), { headers });
  },
};