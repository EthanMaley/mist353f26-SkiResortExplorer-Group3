from get_db_connection import run_procedure


def add_favorite_resort(user_id: int, resort_id: int):
    run_procedure("execute procAddFavoriteResort @UserID = %s, @ResortID = %s",
                  (user_id, resort_id), fetch=None, commit=True)
    return {"UserID": user_id, "ResortID": resort_id}


def remove_favorite_resort(user_id: int, resort_id: int):
    run_procedure("execute procRemoveFavoriteResort @UserID = %s, @ResortID = %s",
                  (user_id, resort_id), fetch=None, commit=True)
    return {"UserID": user_id, "ResortID": resort_id}


def get_favorite_resorts(user_id: int):
    return run_procedure("execute procGetFavoriteResorts @UserID = %s", (user_id,))
