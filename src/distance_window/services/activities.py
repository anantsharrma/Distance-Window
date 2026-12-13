"""Only the current floor may start an activity. Both bedrooms share one menu."""
COMMON_SOLO = {"Resting", "Eating", "Listening to music", "Walking", "Missing you", "Private", "Custom"}
BEDROOM_SOLO = COMMON_SOLO | {"Studying", "Working", "In college", "Sleeping", "At the gym", "Reading a book"}
LIVING_SOLO = COMMON_SOLO | {"Cooking", "Watching TV"}

COMMON_PAIR = {"Wave", "Hug", "Hold hands", "Sit together", "Sit on sofa together",
               "Kiss", "Dance", "Make out on the sofa"}
BEDROOM_PAIR = COMMON_PAIR | {"Study together", "Sleep & cuddle", "Read together",
                              "Make out on the desk", "Make out on the bed"}
LIVING_PAIR = COMMON_PAIR | {"Cook together", "Cook & chat", "Dinner for two", "Movie night",
                            "Make out on the kitchen counter", "Make out by the window"}


def allowed(state, name, *, together=False):
    if not isinstance(name, str):
        return False
    living = state.get("package") == "living"
    if together:
        return name in (LIVING_PAIR if living else BEDROOM_PAIR)
    return name in (LIVING_SOLO if living else BEDROOM_SOLO)


def duration(kind):
    if kind.startswith("Make out "):
        return 90_000
    return {
        "Sleep & cuddle": 28_800_000,
        "Sit on sofa together": 1_800_000,
        "Sit together": 1_800_000,
        "Read together": 1_800_000,
        "Movie night": 5_400_000,
        "Cook together": 900_000,
        "Cook & chat": 900_000,
        "Dinner for two": 1_200_000,
        "Kiss": 22_000,
    }.get(kind, 45_000)
