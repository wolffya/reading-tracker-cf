async function api(url, options) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

const el = (id) => document.getElementById(id);

const userSelect = el("userSelect");
const addUserBtn = el("addUserBtn");
const addBookBtn = el("addBookBtn");
const assignBtn = el("assignBtn");
const booksList = el("booksList");

const bookForLog = el("bookForLog");
const logDate = el("logDate");
const pagesRead = el("pagesRead");
const minutes = el("minutes");
const note = el("note");
const logForm = el("logForm");
const formMsg = el("formMsg");

const bookForLogs = el("bookForLogs");
const refreshLogsBtn = el("refreshLogsBtn");
const logsEl = el("logs");

let users = [];
let libraryBooks = [];
let userBooks = [];

function todayISO() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, m => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[m]));
}

function renderUsers() {
  userSelect.innerHTML = users.map(u => `<option value="${u.id}">${escapeHtml(u.name)}</option>`).join("");
  const saved = localStorage.getItem("reading_tracker_user_id");
  if (saved && users.some(u => String(u.id) === saved)) {
    userSelect.value = saved;
  } else if (users[0]) {
    userSelect.value = String(users[0].id);
  }
}

function renderUserBooks() {
  if (userBooks.length === 0) {
    booksList.innerHTML = `<div class="muted">当前用户还没有分配书籍</div>`;
  } else {
    booksList.innerHTML = userBooks.map(b => `
      <div class="item">
        <div class="item-title">
          ${escapeHtml(b.title)}
          <span class="muted">(${b.current_page}/${b.total_pages}页, ${b.progress}%)</span>
        </div>
        <div class="muted">${escapeHtml(b.author || "未知作者")} · 状态：${escapeHtml(b.status)}</div>
        <div class="bar"><div class="bar-in" style="width:${b.progress}%"></div></div>
      </div>
    `).join("");
  }

  const options = userBooks.map(b => `<option value="${b.book_id}">${escapeHtml(b.title)}</option>`).join("");
  bookForLog.innerHTML = options;
  bookForLogs.innerHTML = `<option value="">全部</option>` + options;
}

function renderLogs(rows) {
  if (!rows.length) {
    logsEl.innerHTML = `<div class="muted">暂无日志</div>`;
    return;
  }
  logsEl.innerHTML = rows.map(r => `
    <div class="item">
      <div class="item-title">${escapeHtml(r.log_date)} · ${escapeHtml(r.title)}</div>
      <div class="muted">读了 ${r.pages_read} 页 · ${r.minutes} 分钟</div>
      ${r.note ? `<div>${escapeHtml(r.note)}</div>` : `<div class="muted">（无备注）</div>`}
    </div>
  `).join("");
}

async function loadUserBooks() {
  const uid = Number(userSelect.value);
  userBooks = await api(`/api/user/${uid}/books`);
  renderUserBooks();
}

async function loadLogs() {
  const uid = Number(userSelect.value);
  const bookId = bookForLogs.value;
  const qs = bookId ? `?book_id=${encodeURIComponent(bookId)}` : "";
  const rows = await api(`/api/user/${uid}/logs${qs}`);
  renderLogs(rows);
}

async function loadAll() {
  users = await api("/api/users");
  libraryBooks = await api("/api/books");

  if (users.length === 0) {
    const name = prompt("还没有用户。请输入第一个用户名字：");
    if (name) await api("/api/users", { method: "POST", body: JSON.stringify({ name }) });
    users = await api("/api/users");
  }

  renderUsers();
  logDate.value = todayISO();

  await loadUserBooks();
  await loadLogs();
}

addUserBtn.addEventListener("click", async () => {
  const name = prompt("用户名字：");
  if (!name) return;
  try {
    await api("/api/users", { method: "POST", body: JSON.stringify({ name }) });
    users = await api("/api/users");
    renderUsers();
    localStorage.setItem("reading_tracker_user_id", userSelect.value);
    await loadUserBooks();
    await loadLogs();
  } catch (e) {
    alert(e.message);
  }
});

addBookBtn.addEventListener("click", async () => {
  const title = prompt("书名：");
  if (!title) return;
  const author = prompt("作者（可空）：") || "";
  const total_pages = Number(prompt("总页数（必填）：") || 0);
  try {
    await api("/api/books", { method: "POST", body: JSON.stringify({ title, author, total_pages }) });
    libraryBooks = await api("/api/books");
    alert("已加入书库。现在可以分配给用户。");
  } catch (e) {
    alert(e.message);
  }
});

assignBtn.addEventListener("click", async () => {
  const uid = Number(userSelect.value);
  if (!uid) return;

  libraryBooks = await api("/api/books");
  if (libraryBooks.length === 0) {
    alert("书库为空，请先新增书籍。");
    return;
  }

  const pick = prompt(
    "输入要分配的书籍编号：\n" +
    libraryBooks.map(b => `${b.id}: ${b.title} (${b.total_pages}页)`).join("\n")
  );
  const book_id = Number(pick);
  if (!book_id) return;

  const current_page = Number(prompt("当前读到第几页？（默认0）") || 0);

  try {
    await api("/api/assign", { method: "POST", body: JSON.stringify({ user_id: uid, book_id, current_page }) });
    await loadUserBooks();
    alert("分配成功。");
  } catch (e) {
    alert(e.message);
  }
});

userSelect.addEventListener("change", async () => {
  localStorage.setItem("reading_tracker_user_id", userSelect.value);
  await loadUserBooks();
  await loadLogs();
});

refreshLogsBtn.addEventListener("click", loadLogs);
bookForLogs.addEventListener("change", loadLogs);

logForm.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  formMsg.textContent = "";

  const uid = Number(userSelect.value);
  const book_id = Number(bookForLog.value);
  const log_date = logDate.value;
  const pages_read = Number(pagesRead.value || 0);
  const mins = Number(minutes.value || 0);
  const nt = note.value || "";

  try {
    await api("/api/logs", {
      method: "POST",
      body: JSON.stringify({
        user_id: uid,
        book_id,
        log_date,
        pages_read,
        minutes: mins,
        note: nt
      })
    });

    pagesRead.value = "0";
    minutes.value = "0";
    note.value = "";
    formMsg.textContent = "已保存 ✅";

    await loadUserBooks();
    await loadLogs();
  } catch (e) {
    formMsg.textContent = e.message;
  }
});

loadAll().catch(err => alert(err.message));
