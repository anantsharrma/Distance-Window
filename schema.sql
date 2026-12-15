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

CREATE TABLE IF NOT EXISTS account_starters (
    username TEXT PRIMARY KEY REFERENCES accounts(username),
    appearance TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS apply_character_on_pair AFTER INSERT ON members
WHEN EXISTS (SELECT 1 FROM account_starters WHERE username=NEW.username)
BEGIN
    UPDATE account_rooms
       SET state=json_set(state, '$.avatars['||NEW.slot||']',
           json_patch(json_extract(state,'$.avatars['||NEW.slot||']'),
                      (SELECT appearance FROM account_starters WHERE username=NEW.username)))
     WHERE code=NEW.code;
END;

CREATE VIEW IF NOT EXISTS signup_with_character AS
    SELECT a.username,a.salt,a.password_hash,p.appearance FROM accounts a
    JOIN account_starters p ON p.username=a.username;
CREATE TRIGGER IF NOT EXISTS create_account_with_character INSTEAD OF INSERT ON signup_with_character
BEGIN
    INSERT OR IGNORE INTO accounts(username,salt,password_hash)
        VALUES(NEW.username,NEW.salt,NEW.password_hash);
    INSERT OR IGNORE INTO account_starters(username,appearance)
        SELECT username,NEW.appearance FROM accounts WHERE username=NEW.username
        AND salt=NEW.salt AND password_hash=NEW.password_hash;
END;

CREATE TABLE IF NOT EXISTS recovery_codes (
    username TEXT PRIMARY KEY REFERENCES accounts(username),
    digest TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS clear_room_contents BEFORE DELETE ON account_rooms
BEGIN
    DELETE FROM letter_parts WHERE room=OLD.code;
    DELETE FROM members WHERE code=OLD.code;
END;
CREATE TRIGGER IF NOT EXISTS erase_account_contents BEFORE DELETE ON accounts
BEGIN
    DELETE FROM account_rooms WHERE code=(SELECT code FROM members WHERE username=OLD.username);
    DELETE FROM web_sessions WHERE username=OLD.username;
    DELETE FROM recovery_codes WHERE username=OLD.username;
    DELETE FROM account_starters WHERE username=OLD.username;
END;
CREATE TRIGGER IF NOT EXISTS invalidate_password_dependents AFTER UPDATE OF password_hash ON accounts
BEGIN
    DELETE FROM web_sessions WHERE username=NEW.username;
    DELETE FROM recovery_codes WHERE username=NEW.username;
END;
CREATE TRIGGER IF NOT EXISTS require_letter_room BEFORE INSERT ON letter_parts
WHEN NOT EXISTS (SELECT 1 FROM account_rooms WHERE code=NEW.room)
BEGIN
    SELECT RAISE(ABORT,'Room no longer exists');
END;

CREATE TABLE IF NOT EXISTS verified_emails (
    username TEXT PRIMARY KEY REFERENCES accounts(username) ON DELETE CASCADE,
    address TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS email_challenges (
    username TEXT NOT NULL REFERENCES accounts(username) ON DELETE CASCADE,
    purpose TEXT NOT NULL CHECK(purpose IN ('verify','reset')),
    address TEXT NOT NULL, digest TEXT NOT NULL UNIQUE, issued INTEGER NOT NULL,
    PRIMARY KEY(username,purpose)
);
CREATE TABLE IF NOT EXISTS email_send_budget (
    day INTEGER NOT NULL, recipient TEXT NOT NULL, sent INTEGER NOT NULL,
    PRIMARY KEY(day,recipient)
);
CREATE TRIGGER IF NOT EXISTS forget_email_tokens AFTER UPDATE OF password_hash ON accounts
BEGIN
    DELETE FROM email_challenges WHERE username=NEW.username;
END;
CREATE TRIGGER IF NOT EXISTS forget_account_email BEFORE DELETE ON accounts
BEGIN
    DELETE FROM email_challenges WHERE username=OLD.username;
    DELETE FROM verified_emails WHERE username=OLD.username;
END;
CREATE TRIGGER IF NOT EXISTS consume_email_verification AFTER INSERT ON verified_emails
BEGIN
    DELETE FROM email_challenges WHERE username=NEW.username;
END;

-- Private, short-lived support inbox. No client read route or room identifiers.
CREATE TABLE IF NOT EXISTS support_queue (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    detail TEXT NOT NULL,
    release TEXT NOT NULL,
    created INTEGER NOT NULL DEFAULT (unixepoch()),
    due INTEGER NOT NULL DEFAULT (unixepoch()),
    attempts INTEGER NOT NULL DEFAULT 0,
    delivered INTEGER
);
CREATE INDEX IF NOT EXISTS support_due ON support_queue(due) WHERE delivered IS NULL;
CREATE INDEX IF NOT EXISTS support_created ON support_queue(created);
