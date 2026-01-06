function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}
function err(message, status = 400) { return json({ error: message }, status); }

export async function onRequest({ request, env }) {
  if (request.method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT id, name FROM users ORDER BY name"
    ).all();
    return json(results);
  }

  if (request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const name = String(body?.name || "").trim();
    if (!name) return err("name required");

    try {
      const r = await env.DB.prepare("INSERT INTO users(name) VALUES(?)")
        .bind(name)
        .run();
      return json({ id: r?.meta?.last_row_id, name });
    } catch (e) {
      const msg = String(e);
      if (msg.includes("UNIQUE")) return err("user exists", 409);
      return err("server error", 500);
    }
  }

  return err("method not allowed", 405);
}
