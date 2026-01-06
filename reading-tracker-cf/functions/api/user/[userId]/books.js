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

  const { results } = await env.DB.prepare(`
    SELECT
      ub.user_id,
      ub.book_id,
      ub.current_page,
      ub.status,
      ub.started_on,
      ub.finished_on,
      b.title,
      b.author,
      b.total_pages
    FROM user_books ub
    JOIN books b ON b.id = ub.book_id
    WHERE ub.user_id = ?
    ORDER BY ub.created_at DESC
  `).bind(userId).all();

  const withProgress = results.map(r => ({
    ...r,
    progress: r.total_pages > 0 ? Math.round((r.current_page / r.total_pages) * 100) : 0
  }));

  return json(withProgress);
}
