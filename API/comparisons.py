from get_db_connection import run_procedure


def create_comparison(user_id: int, resort_ids: str):
    result = run_procedure(
        """
        declare @comparisonID int;
        execute procCreateComparison @UserID = %s, @ResortIDs = %s, @ComparisonID = @comparisonID output;
        select @comparisonID as ComparisonID;
        """,
        (user_id, resort_ids),
        fetch="one",
        commit=True,
    )
    return {"ComparisonID": result["ComparisonID"]}


def get_user_comparisons(user_id: int):
    return run_procedure("execute procGetUserComparisons @UserID = %s", (user_id,))
