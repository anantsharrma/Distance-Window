"""Wake room clients after a committed change. D1 remains authoritative."""
async def signal(env, code, slot, version, event):
    try:
        room = env.INVITATIONS.getByName(code)
        await room.fetch("https://internal/notify", method="POST", headers={
            "X-Room":code, "X-Slot":str(slot), "X-Version":str(version), "X-Event":event,
        })
    except Exception:
        # The write succeeded. Reconnect and safety reads also recover missed signals.
        print("Room change signal unavailable")
