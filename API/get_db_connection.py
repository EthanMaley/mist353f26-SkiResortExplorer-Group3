import os
import pymssql
from dotenv import find_dotenv, load_dotenv
from fastapi import HTTPException

# The login lives in the .env file in the repo root (git ignores it; see .env.example)
load_dotenv(find_dotenv())


def get_db_connection():
    return pymssql.connect(
        server=os.environ["DB_SERVER"],
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        database=os.environ["DB_NAME"],
    )


def sql_error_message(error):
    """Pull the readable text out of a SQL Server error (e.g. a THROW in a procedure)."""
    try:
        raw = error.args[0][1]
        text = raw.decode() if isinstance(raw, bytes) else str(raw)
        return text.split("DB-Lib error")[0].strip().rstrip(".") + "."
    except (IndexError, TypeError, AttributeError):
        return "Database error."


def run_procedure(sql, params=(), fetch="all", commit=False):
    """
    Run a stored procedure call and return its rows as dictionaries.
      fetch = "all"  -> list of rows
      fetch = "one"  -> single row (or None)
      fetch = None   -> nothing returned
    Errors raised by the procedure come back to the UI as a 400 with the SQL message.
    """
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)
    try:
        cursor.execute(sql, params)
        if fetch == "all":
            result = cursor.fetchall()
        elif fetch == "one":
            result = cursor.fetchone()
        else:
            result = None
        if commit:
            connection.commit()
        return result
    except pymssql.DatabaseError as error:
        connection.rollback()
        raise HTTPException(status_code=400, detail=sql_error_message(error))
    finally:
        # Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()
