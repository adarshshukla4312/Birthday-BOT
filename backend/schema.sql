DROP TABLE IF EXISTS contacts;
CREATE TABLE contacts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    birthday TEXT NOT NULL,
    relationship TEXT,
    notes TEXT,
    timezone TEXT,
    last_message TEXT,
    last_message_date TEXT
);

DROP TABLE IF EXISTS push_subscriptions;
CREATE TABLE push_subscriptions (
    id TEXT PRIMARY KEY,
    endpoint TEXT NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL
);
