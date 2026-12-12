// Cloudflare Worker entry point: Strava webhook receiver.
//  - GET  /<WEBHOOK_PATH>  Strava subscription handshake
//  - POST /<WEBHOOK_PATH>  Strava event: reply 200 immediately (2s limit), sync afterwards
import { shouldSync } from "./lib.js";
import { sync } from "./sync.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== `/${env.WEBHOOK_PATH}`) {
      return new Response("Not found", { status: 404 });
    }

    if (request.method === "GET") {
      if (
        url.searchParams.get("hub.mode") === "subscribe" &&
        url.searchParams.get("hub.verify_token") === env.STRAVA_VERIFY_TOKEN
      ) {
        return Response.json({ "hub.challenge": url.searchParams.get("hub.challenge") });
      }
      return new Response("Forbidden", { status: 403 });
    }

    if (request.method === "POST") {
      let event;
      try {
        event = await request.json();
      } catch {
        return new Response("Bad request", { status: 400 });
      }
      if (shouldSync(event, env)) {
        ctx.waitUntil(
          sync(event.object_id, env).catch((err) =>
            console.error(`sync failed for activity ${event.object_id}:`, err.message)
          )
        );
      }
      return new Response("ok");
    }

    return new Response("Method not allowed", { status: 405 });
  },
};
