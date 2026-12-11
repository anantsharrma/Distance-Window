-- The view is used only for explicit package switches. Normal state reads and
-- writes never look up the inactive room. The trigger runs in one transaction.
CREATE TABLE IF NOT EXISTS room_package_archives (
    room TEXT NOT NULL, package TEXT NOT NULL, state TEXT NOT NULL,
    PRIMARY KEY(room,package)
) WITHOUT ROWID;
CREATE VIEW IF NOT EXISTS active_package_switch AS
    SELECT code,state,version FROM account_rooms;
CREATE TRIGGER IF NOT EXISTS swap_room_package INSTEAD OF UPDATE ON active_package_switch
BEGIN
    INSERT OR REPLACE INTO room_package_archives(room,package,state)
    VALUES (OLD.code,coalesce(json_extract(OLD.state,'$.package'),'apartment'),
            json_remove(OLD.state,'$.avatars','$.interaction','$.visit'));
    DELETE FROM room_package_archives
    WHERE room=OLD.code AND package=json_extract(NEW.state,'$.package');
    UPDATE account_rooms SET state=NEW.state,version=NEW.version WHERE code=OLD.code;
END;
CREATE TRIGGER IF NOT EXISTS erase_room_packages BEFORE DELETE ON account_rooms
BEGIN
    DELETE FROM room_package_archives WHERE room=OLD.code;
END;
