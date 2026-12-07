CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS clubs (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  owner_id INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Links a user to a club and records their role (officer or member).
CREATE TABLE IF NOT EXISTS memberships (
  club_id INTEGER NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('officer', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (club_id, user_id)
);
-- Officers generate a code; people who enter it join the club as members.
-- UNIQUE allows many NULLs, so clubs made before this change are fine.
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS join_code TEXT UNIQUE;
CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  club_id INTEGER NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  event_date TIMESTAMPTZ NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  archived BOOLEAN NOT NULL DEFAULT FALSE, -- used later for US-10
  created_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Speeds up "this club's events, in date order".
CREATE INDEX IF NOT EXISTS idx_events_club_date ON events (club_id, event_date);
CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  assignee_id INTEGER NOT NULL REFERENCES users(id),
  due_date TIMESTAMPTZ NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE, -- toggled in US-6
  created_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Speeds up "this event's tasks" and, later, "my tasks by due date".
CREATE INDEX IF NOT EXISTS idx_tasks_event ON tasks (event_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks (assignee_id, due_date);
CREATE TABLE IF NOT EXISTS attachments (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Speeds up "this event's links".
CREATE INDEX IF NOT EXISTS idx_attachments_event ON attachments (event_id);
-- A comment belongs to an event. If task_id is set, it is a comment on that
-- task; if it is NULL, it is a comment on the event itself.
CREATE TABLE IF NOT EXISTS comments (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  author_id INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Speeds up "this thread's comments, oldest first".
CREATE INDEX IF NOT EXISTS idx_comments_thread ON comments (event_id, task_id, created_at);
-- US-9: reminders. Users can opt out, and each task is reminded at most once.
ALTER TABLE users ADD COLUMN IF NOT EXISTS reminders_enabled BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMPTZ;

-- Speeds up the reminder job: unfinished, not-yet-reminded tasks by due date.
CREATE INDEX IF NOT EXISTS idx_tasks_reminder_pending ON tasks (due_date)
  WHERE completed = FALSE AND reminder_sent_at IS NULL;