CREATE TABLE IF NOT EXISTS accounts (
    username TEXT PRIMARY KEY,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS accounts_username_nocase ON accounts(username COLLATE NOCASE);
CREATE TABLE IF NOT EXISTS web_sessions (
    digest TEXT PRIMARY KEY,
    username TEXT NOT NULL REFERENCES accounts(username),
    expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS web_sessions_expiry ON web_sessions(expires_at);
CREATE TABLE IF NOT EXISTS account_rooms (
    code TEXT PRIMARY KEY,
    owner TEXT NOT NULL UNIQUE REFERENCES accounts(username),
    state TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS members (
    username TEXT PRIMARY KEY REFERENCES accounts(username),
    code TEXT NOT NULL REFERENCES account_rooms(code),
    slot INTEGER NOT NULL CHECK (slot IN (0, 1)),
    UNIQUE(code, slot)
);
CREATE TRIGGER IF NOT EXISTS add_room_owner AFTER INSERT ON account_rooms
BEGIN
    INSERT INTO members(username, code, slot) VALUES (NEW.owner, NEW.code, 0);
END;
CREATE TRIGGER IF NOT EXISTS name_joining_member AFTER INSERT ON members
WHEN NEW.slot = 1
BEGIN
    UPDATE account_rooms
       SET state = json_set(state, '$.avatars[1].name', substr(NEW.username,1,24)),
           version = version + 1
     WHERE code = NEW.code;
END;

CREATE TABLE IF NOT EXISTS letter_parts (
    room TEXT NOT NULL, sender INTEGER NOT NULL, letter TEXT NOT NULL,
    part INTEGER NOT NULL, body TEXT NOT NULL, written INTEGER DEFAULT (unixepoch()),
    PRIMARY KEY(room,sender,letter,part)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS push_devices (
    session TEXT PRIMARY KEY REFERENCES web_sessions(digest) ON DELETE CASCADE,
    endpoint TEXT NOT NULL UNIQUE,
    public_key TEXT NOT NULL,
    auth_key TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS web_sessions_user ON web_sessions(username);
CREATE TRIGGER IF NOT EXISTS forget_push_device AFTER DELETE ON web_sessions
BEGIN
    DELETE FROM push_devices WHERE session=OLD.digest;
END;
