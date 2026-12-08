"""Signup choices apply once, when the member takes either room slot."""
from ..errors import APIError

BUILDS = {"Female": ("Petite", "Voluptuous", "Athletic"),
          "Male": ("Lean", "Fat", "Athletic", "Muscular")}


def starter(kind):
    if kind in (None, ""):
        return None
    if kind not in ("Female","Male"):
        raise APIError("Choose a female or male character, or choose later")
    female = kind == "Female"
    return {"characterType": kind, "build": "Petite" if female else "Athletic",
            "style": "Long" if female else "Short", "stature":"Petite" if female else "Medium",
            "shirt":"#bd91a6" if female else "#779eac", "outfit":"Pullover"}


def update_appearance(avatar, patch):
    kind = patch.get("characterType", avatar.get("characterType"))
    if kind in BUILDS:
        build = patch.get("build", avatar.get("build"))
        if build not in BUILDS[kind]:
            if "build" in patch:
                raise APIError("Choose a build for this character")
            patch["build"] = starter(kind)["build"]
    avatar.update(patch)
