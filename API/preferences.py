from get_db_connection import run_procedure


def get_user_preference(user_id: int):
    return run_procedure("execute procGetUserPreference @UserID = %s", (user_id,), fetch="one")


def save_user_preference(user_id: int, price_weight: int, snowfall_weight: int, terrain_weight: int,
                         runs_available_weight: int, distance_from_home_weight: int):
    run_procedure(
        """execute procSaveUserPreference @UserID = %s, @PriceWeight = %s, @SnowfallWeight = %s,
           @TerrainWeight = %s, @RunsAvailableWeight = %s, @DistanceFromHomeWeight = %s""",
        (user_id, price_weight, snowfall_weight, terrain_weight, runs_available_weight, distance_from_home_weight),
        fetch=None,
        commit=True,
    )
    return get_user_preference(user_id)


def get_recommended_resorts(user_id: int, state_name: str = None, top: int = 12):
    return run_procedure(
        "execute procGetRecommendedResorts @UserID = %s, @StateName = %s, @Top = %s",
        (user_id, state_name, top),
    )
