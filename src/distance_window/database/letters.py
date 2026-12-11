"""Immutable, room-scoped pieces. A retry with identical contents is safe."""

TABLE = """
CREATE TABLE IF NOT EXISTS letter_parts (
    room TEXT NOT NULL, sender INTEGER NOT NULL, letter TEXT NOT NULL,
    part INTEGER NOT NULL, body TEXT NOT NULL, written INTEGER DEFAULT (unixepoch()),
    PRIMARY KEY(room,sender,letter,part)
) WITHOUT ROWID
"""
INSERT = """
INSERT OR IGNORE INTO letter_parts(room,sender,letter,part,body)
SELECT ?,?,?,?,? WHERE ?=0 OR EXISTS (
    SELECT 1 FROM letter_parts WHERE room=? AND sender=? AND letter=? AND part=?
)
"""
READ = "SELECT body FROM letter_parts WHERE room=? AND sender=? AND letter=? AND part=?"


def published(room_table, room_key):
    # Identifiers come from the two adapters. Request values are always bound.
    return f"""EXISTS (
        SELECT 1 FROM {room_table} AS r, json_each(r.state,'$.letters') AS item
        WHERE r.{room_key}=letter_parts.room AND item.value->>'$.id'=letter_parts.letter
        AND item.value->>'$.sender'=letter_parts.sender
        AND letter_parts.part < item.value->>'$.parts'
    )"""


def read_published(room_table, room_key):
    return READ + " AND " + published(room_table, room_key)


def prune_drafts(room_table, room_key):
    return """DELETE FROM letter_parts WHERE room=? AND sender=? AND letter<>?
        AND written < unixepoch()-86400
        AND NOT EXISTS (SELECT 1 FROM letter_parts AS recent WHERE recent.room=letter_parts.room
            AND recent.sender=letter_parts.sender AND recent.letter=letter_parts.letter
            AND recent.written>=unixepoch()-86400)
        AND NOT EXISTS (SELECT 1 FROM room_package_archives a, json_each(a.state,'$.letters') entry
            WHERE a.room=letter_parts.room AND entry.value->>'$.id'=letter_parts.letter
              AND entry.value->>'$.sender'=letter_parts.sender)
        AND NOT """ + published(room_table, room_key)
