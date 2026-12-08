from get_db_connection import run_procedure


def register_user(first_name: str, last_name: str, email: str, password: str,
                  state: str = None, street: str = None, zip_code: str = None):
    result = run_procedure(
        """
        declare @userID int;
        execute procRegisterSkiUser @FirstName = %s, @LastName = %s, @Email = %s, @Password = %s,
            @State = %s, @Street = %s, @ZipCode = %s, @UserID = @userID output;
        select @userID as UserID;
        """,
        (first_name, last_name, email, password, state, street, zip_code),
        fetch="one",
        commit=True,
    )
    return {
        "UserID": result["UserID"],
        "UserFirstName": first_name,
        "UserLastName": last_name,
        "UserEmail": email,
        "UserState": state,
    }


def authenticate_user(email: str, password: str):
    user = run_procedure(
        "execute procAuthenticateSkiUser @Email = %s, @Password = %s",
        (email, password),
        fetch="one",
    )
    if user is None:
        return {"Message": "Invalid email or password."}
    return user
