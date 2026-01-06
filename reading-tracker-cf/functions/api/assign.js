function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}
function err(message, status = 400) { return json({ error: message }, status); }

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return err("method not allowed", 405);

  const body = await request.json().catch(() => ({}));
  const user_id = Number(body?.user_id);
  const book_id = Number(body?.book_id);
  const current_page = Number.isFinite(Number(body?.current_page)) ? Number(body.current_page) : 0;

  if (!Number.isInteger(user_id) || user_id <= 0) return err("user_id required");
  if (!Number.isInteger(book_id) || book_id <= 0) return err("book_id required");
  if (!Number.isInteger(current_page) || current_page < 0) return err("current_page must be >= 0");

  const book = await env.DB.prepare("SELECT total_pages FROM books WHERE id=?")
    .bind(book_id)
    .first();
  if (!book) return err("book not found", 404);

  const capped = Math.min(current_page, Number(book.total_pages));

  await env.DB.prepare(`
    INSERT INTO user_books(user_id, book_id, current_page, started_on, status)
    VALUES(?,?,?, date('now'), 'reading')
    ON CONFLICT(user_id, book_id) DO UPDATE SET current_page=excluded.current_page
  `).bind(user_id, book_id, capped).run();

  return json({ ok: true });
}
