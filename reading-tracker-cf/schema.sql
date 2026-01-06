PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  author TEXT,
  total_pages INTEGER NOT NULL CHECK(total_pages > 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  book_id INTEGER NOT NULL,
  current_page INTEGER NOT NULL DEFAULT 0 CHECK(current_page >= 0),
  started_on TEXT,
  finished_on TEXT,
  status TEXT NOT NULL DEFAULT 'reading' CHECK(status IN ('reading','finished','paused')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, book_id),
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY(book_id) REFERENCES books(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reading_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  book_id INTEGER NOT NULL,
  log_date TEXT NOT NULL,             -- YYYY-MM-DD
  pages_read INTEGER NOT NULL CHECK(pages_read >= 0),
  minutes INTEGER NOT NULL DEFAULT 0 CHECK(minutes >= 0),
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY(book_id) REFERENCES books(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_logs_user_date ON reading_logs(user_id, log_date);
CREATE INDEX IF NOT EXISTS idx_logs_user_book_date ON reading_logs(user_id, book_id, log_date);
