from get_db_connection import run_procedure


def get_resort_states():
    return run_procedure("execute procGetResortStates")


def search_resorts(state_name: str = None, search_text: str = None):
    return run_procedure(
        "execute procSearchResorts @StateName = %s, @SearchText = %s",
        (state_name, search_text),
    )


def get_resort_details(resort_id: int):
    return run_procedure("execute procGetResortDetails @ResortID = %s", (resort_id,), fetch="one")


def get_resorts_by_ids(resort_ids: str):
    return run_procedure("execute procGetResortsByIDs @ResortIDs = %s", (resort_ids,))


def get_resort_run_profile(resort_id: int):
    return run_procedure("execute procGetResortRunProfileByID @ResortID = %s", (resort_id,))


def get_resort_weather(resort_id: int):
    return run_procedure("execute procGetResortWeatherByID @ResortID = %s", (resort_id,))
