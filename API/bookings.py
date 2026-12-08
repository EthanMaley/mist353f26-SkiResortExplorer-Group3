from get_db_connection import run_procedure


def create_booking(user_id: int, resort_id: int, booking_date: str, guest_count: int):
    result = run_procedure(
        """
        declare @bookingID int;
        execute procCreateBooking @UserID = %s, @ResortID = %s, @BookingDate = %s,
            @GuestCount = %s, @BookingID = @bookingID output;
        select @bookingID as BookingID;
        """,
        (user_id, resort_id, booking_date, guest_count),
        fetch="one",
        commit=True,
    )
    return {"BookingID": result["BookingID"]}


def get_user_bookings(user_id: int):
    return run_procedure("execute procGetUserBookings @UserID = %s", (user_id,))


def cancel_booking(user_id: int, booking_id: int):
    run_procedure("execute procCancelBooking @UserID = %s, @BookingID = %s",
                  (user_id, booking_id), fetch=None, commit=True)
    return {"BookingID": booking_id, "Status": "Cancelled"}
