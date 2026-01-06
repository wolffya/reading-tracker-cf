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
      "SELECT id, title, author, total_pages FROM books ORDER BY created_at DESC"
    ).all();
    return json(results);
  }

  if (request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const title = String(body?.title || "").trim();
    const author = String(body?.author || "").trim();
    const total_pages = Number(body?.total_pages);

    if (!title) return err("title required");
    if (!Number.isInteger(total_pages) || total_pages <= 0) return err("total_pages must be > 0");

    const r = await env.DB.prepare(
      "INSERT INTO books(title, author, total_pages) VALUES(?,?,?)"
    ).bind(title, author || null, total_pages).run();

    return json({ id: r?.meta?.last_row_id, title, author: author || null, total_pages });
  }

  return err("method not allowed", 405);
}
