function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}
function err(message, status = 400) { return json({ error: message }, status); }

export async function onRequest({ request, env, params }) {
  if (request.method !== "GET") return err("method not allowed", 405);

  const userId = Number(params.userId);
  if (!Number.isInteger(userId) || userId <= 0) return err("bad userId");

  const url = new URL(request.url);
  const book_id = url.searchParams.get("book_id");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");

  let sql = `
    SELECT l.id, l.user_id, l.book_id, l.log_date, l.pages_read, l.minutes, l.note,
           b.title, b.total_pages
    FROM reading_logs l
    JOIN books b ON b.id = l.book_id
    WHERE l.user_id = ?
  `;
  const binds = [userId];

  if (book_id && Number(book_id) > 0) { sql += " AND l.book_id = ?"; binds.push(Number(book_id)); }
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) { sql += " AND l.log_date >= ?"; binds.push(from); }
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) { sql += " AND l.log_date <= ?"; binds.push(to); }

  sql += " ORDER BY l.log_date DESC, l.id DESC";

  const { results } = await env.DB.prepare(sql).bind(...binds).all();
  return json(results);
}
