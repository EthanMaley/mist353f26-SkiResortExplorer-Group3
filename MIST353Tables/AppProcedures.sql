-- =====================================================================
-- Group 3 - Ski Resort Explorer: stored procedures used by the API/UI
-- Run against mist353f26group3 (check the bottom bar - NOT master)
-- Highlight this whole file and run it. It only creates/alters procedures;
-- it does not change any tables or data. The 4 existing procedures in
-- "--populating Data.sql" are left as they are.
-- =====================================================================


-- ---------------------------------------------------------------------
-- RESORTS
-- ---------------------------------------------------------------------

-- States that have at least one resort (for the state filter dropdown)
CREATE OR ALTER PROCEDURE procGetResortStates
AS
BEGIN
    SET NOCOUNT ON;
    SELECT R.ResortState, COUNT(*) AS ResortCount
    FROM Resort R
    WHERE R.ResortState IS NOT NULL
    GROUP BY R.ResortState
    ORDER BY R.ResortState;
END;
GO

-- Search resorts: both filters optional (no filters = every resort)
CREATE OR ALTER PROCEDURE procSearchResorts
(
    @StateName NVARCHAR(50) = NULL,
    @SearchText NVARCHAR(100) = NULL
)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT R.ResortID, R.ResortName, R.ResortCity, R.ResortState,
           R.ResortVerticalDrop, R.ResortTrailCount, R.ResortSkiableAcres,
           R.ResortLiftCount, R.ResortAverageSnowFall, R.ResortPrice
    FROM Resort R
    WHERE (@StateName IS NULL OR R.ResortState = @StateName)
      AND (@SearchText IS NULL
           OR R.ResortName LIKE '%' + @SearchText + '%'
           OR R.ResortCity LIKE '%' + @SearchText + '%')
    ORDER BY R.ResortState, R.ResortName;
END;
GO

-- One resort with every detail
CREATE OR ALTER PROCEDURE procGetResortDetails
(
    @ResortID INT
)
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM Resort WHERE ResortID = @ResortID)
        THROW 50010, 'Resort not found.', 1;

    SELECT R.ResortID, R.ResortName, R.ResortCity, R.ResortState, R.ResortCountry,
           R.ResortZipCode, R.ResortStreetAddress, R.ResortVerticalDrop,
           R.ResortTrailCount, R.ResortSkiableAcres, R.ResortLiftCount,
           R.ResortAverageSnowFall, R.ResortPrice
    FROM Resort R
    WHERE R.ResortID = @ResortID;
END;
GO

-- Several resorts at once, by a comma-separated list of IDs (used by Compare)
CREATE OR ALTER PROCEDURE procGetResortsByIDs
(
    @ResortIDs NVARCHAR(200)          -- e.g. '3,17,42'
)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT R.ResortID, R.ResortName, R.ResortCity, R.ResortState,
           R.ResortVerticalDrop, R.ResortTrailCount, R.ResortSkiableAcres,
           R.ResortLiftCount, R.ResortAverageSnowFall, R.ResortPrice,
           (SELECT SUM(P.NumOfRuns) FROM RunProfile P WHERE P.ResortID = R.ResortID) AS TotalRuns
    FROM Resort R
    WHERE R.ResortID IN (SELECT TRY_CAST(value AS INT) FROM STRING_SPLIT(@ResortIDs, ','))
    ORDER BY R.ResortName;
END;
GO

-- Runs by terrain type for one resort
CREATE OR ALTER PROCEDURE procGetResortRunProfileByID
(
    @ResortID INT
)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT P.TerrainType, P.NumOfRuns
    FROM RunProfile P
    WHERE P.ResortID = @ResortID
    ORDER BY P.RunProfileID;
END;
GO

-- NOAA forecast periods for one resort
CREATE OR ALTER PROCEDURE procGetResortWeatherByID
(
    @ResortID INT
)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT W.ForecastStart, W.PeriodName, W.Temperature, W.TemperatureUnit,
           W.PrecipitationProbability, W.WindSpeed, W.ShortForecast, W.RetrievedAt
    FROM ResortWeather W
    WHERE W.ResortID = @ResortID
    ORDER BY W.ForecastStart;
END;
GO


-- ---------------------------------------------------------------------
-- USERS
-- ---------------------------------------------------------------------

-- Register a user and give them a default (balanced) preference row
CREATE OR ALTER PROCEDURE procRegisterSkiUser
(
    @FirstName NVARCHAR(50),
    @LastName NVARCHAR(50),
    @Email NVARCHAR(100),
    @Password NVARCHAR(255),
    @State NVARCHAR(50) = NULL,
    @Street NVARCHAR(150) = NULL,
    @ZipCode NVARCHAR(10) = NULL,
    @UserID INT OUTPUT
)
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM SkiResortExplorerUser WHERE UserEmail = @Email)
        THROW 50020, 'An account with that email already exists.', 1;

    INSERT INTO SkiResortExplorerUser
        (UserFirstName, UserLastName, UserEmail, UserPassword, UserState, UserStreet, UserZipCode)
    VALUES (@FirstName, @LastName, @Email, @Password, @State, @Street, @ZipCode);

    SET @UserID = SCOPE_IDENTITY();

    INSERT INTO UserPreference
        (UserID, PriceWeight, SnowfallWeight, TerrainWeight, RunsAvailableWeight, DistanceFromHomeWeight)
    VALUES (@UserID, 3, 3, 3, 3, 3);
END;
GO

-- Log in: returns the user (no password) or no rows if the login is wrong
CREATE OR ALTER PROCEDURE procAuthenticateSkiUser
(
    @Email NVARCHAR(100),
    @Password NVARCHAR(255)
)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT U.UserID, U.UserFirstName, U.UserLastName, U.UserEmail, U.UserState
    FROM SkiResortExplorerUser U
    WHERE U.UserEmail = @Email AND U.UserPassword = @Password;
END;
GO


-- ---------------------------------------------------------------------
-- FAVORITES
-- ---------------------------------------------------------------------

CREATE OR ALTER PROCEDURE procAddFavoriteResort
(
    @UserID INT,
    @ResortID INT
)
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM Favorite WHERE UserID = @UserID AND ResortID = @ResortID)
        INSERT INTO Favorite (UserID, ResortID) VALUES (@UserID, @ResortID);
END;
GO

CREATE OR ALTER PROCEDURE procRemoveFavoriteResort
(
    @UserID INT,
    @ResortID INT
)
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM Favorite WHERE UserID = @UserID AND ResortID = @ResortID;
END;
GO

CREATE OR ALTER PROCEDURE procGetFavoriteResorts
(
    @UserID INT
)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT R.ResortID, R.ResortName, R.ResortCity, R.ResortState,
           R.ResortVerticalDrop, R.ResortTrailCount, R.ResortSkiableAcres,
           R.ResortLiftCount, R.ResortAverageSnowFall, R.ResortPrice, F.DateAdded
    FROM Favorite F
    JOIN Resort R ON R.ResortID = F.ResortID
    WHERE F.UserID = @UserID
    ORDER BY F.DateAdded DESC, R.ResortName;
END;
GO


-- ---------------------------------------------------------------------
-- BOOKINGS
-- ---------------------------------------------------------------------

-- Book a trip; cost = resort price x guests (0 if the resort has no price yet)
CREATE OR ALTER PROCEDURE procCreateBooking
(
    @UserID INT,
    @ResortID INT,
    @BookingDate DATE,
    @GuestCount INT,
    @BookingID INT OUTPUT
)
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM Resort WHERE ResortID = @ResortID)
        THROW 50030, 'Resort not found.', 1;
    IF @GuestCount < 1 OR @GuestCount > 20
        THROW 50031, 'Guest count must be between 1 and 20.', 1;
    IF @BookingDate < CAST(GETDATE() AS DATE)
        THROW 50032, 'The trip date can''t be in the past.', 1;

    DECLARE @Price DECIMAL(10,2) = (SELECT ResortPrice FROM Resort WHERE ResortID = @ResortID);

    INSERT INTO Booking (ResortID, UserID, BookingDate, GuestCount, TotalCost, Status)
    VALUES (@ResortID, @UserID, @BookingDate, @GuestCount, ISNULL(@Price, 0) * @GuestCount, 'Confirmed');

    SET @BookingID = SCOPE_IDENTITY();
END;
GO

CREATE OR ALTER PROCEDURE procGetUserBookings
(
    @UserID INT
)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT B.BookingID, B.BookingDate, B.GuestCount, B.TotalCost, B.Status,
           R.ResortID, R.ResortName, R.ResortCity, R.ResortState
    FROM Booking B
    JOIN Resort R ON R.ResortID = B.ResortID
    WHERE B.UserID = @UserID
    ORDER BY B.BookingDate DESC;
END;
GO

-- Cancel one of the user's own bookings
CREATE OR ALTER PROCEDURE procCancelBooking
(
    @UserID INT,
    @BookingID INT
)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Booking
    SET Status = 'Cancelled'
    WHERE BookingID = @BookingID AND UserID = @UserID AND Status <> 'Cancelled';

    IF @@ROWCOUNT = 0
        THROW 50040, 'Booking not found or already cancelled.', 1;
END;
GO


-- ---------------------------------------------------------------------
-- PREFERENCES + RECOMMENDATIONS
-- ---------------------------------------------------------------------

CREATE OR ALTER PROCEDURE procGetUserPreference
(
    @UserID INT
)
AS
BEGIN
    SET NOCOUNT ON;
    -- Fall back to balanced weights if the user has no preference row yet
    SELECT ISNULL(P.PriceWeight, 3) AS PriceWeight,
           ISNULL(P.SnowfallWeight, 3) AS SnowfallWeight,
           ISNULL(P.TerrainWeight, 3) AS TerrainWeight,
           ISNULL(P.RunsAvailableWeight, 3) AS RunsAvailableWeight,
           ISNULL(P.DistanceFromHomeWeight, 3) AS DistanceFromHomeWeight
    FROM SkiResortExplorerUser U
    LEFT JOIN UserPreference P ON P.UserID = U.UserID
    WHERE U.UserID = @UserID;
END;
GO

-- Insert or update the user's weights (each 0-5)
CREATE OR ALTER PROCEDURE procSaveUserPreference
(
    @UserID INT,
    @PriceWeight INT,
    @SnowfallWeight INT,
    @TerrainWeight INT,
    @RunsAvailableWeight INT,
    @DistanceFromHomeWeight INT
)
AS
BEGIN
    SET NOCOUNT ON;
    IF @PriceWeight NOT BETWEEN 0 AND 5 OR @SnowfallWeight NOT BETWEEN 0 AND 5
       OR @TerrainWeight NOT BETWEEN 0 AND 5 OR @RunsAvailableWeight NOT BETWEEN 0 AND 5
       OR @DistanceFromHomeWeight NOT BETWEEN 0 AND 5
        THROW 50050, 'Each preference weight must be between 0 and 5.', 1;

    IF EXISTS (SELECT 1 FROM UserPreference WHERE UserID = @UserID)
        UPDATE UserPreference
        SET PriceWeight = @PriceWeight, SnowfallWeight = @SnowfallWeight,
            TerrainWeight = @TerrainWeight, RunsAvailableWeight = @RunsAvailableWeight,
            DistanceFromHomeWeight = @DistanceFromHomeWeight
        WHERE UserID = @UserID;
    ELSE
        INSERT INTO UserPreference
            (UserID, PriceWeight, SnowfallWeight, TerrainWeight, RunsAvailableWeight, DistanceFromHomeWeight)
        VALUES (@UserID, @PriceWeight, @SnowfallWeight, @TerrainWeight, @RunsAvailableWeight, @DistanceFromHomeWeight);
END;
GO

-- Score every resort 0-100 using the user's weights:
--   price (cheaper = better), snowfall, terrain (vertical drop), runs (trail count),
--   distance from home (same state as the user = closest).
-- Each factor is a percentile among resorts; missing values count as average (0.5).
CREATE OR ALTER PROCEDURE procGetRecommendedResorts
(
    @UserID INT,
    @StateName NVARCHAR(50) = NULL,
    @Top INT = 12
)
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @PriceW INT = 3, @SnowW INT = 3, @TerrainW INT = 3, @RunsW INT = 3, @DistW INT = 3;
    DECLARE @HomeState NVARCHAR(50);

    SELECT @PriceW = PriceWeight, @SnowW = SnowfallWeight, @TerrainW = TerrainWeight,
           @RunsW = RunsAvailableWeight, @DistW = DistanceFromHomeWeight
    FROM UserPreference WHERE UserID = @UserID;

    SELECT @HomeState = UserState FROM SkiResortExplorerUser WHERE UserID = @UserID;

    DECLARE @TotalW DECIMAL(9,4) = @PriceW + @SnowW + @TerrainW + @RunsW + @DistW;

    WITH Factors AS (
        SELECT R.ResortID, R.ResortName, R.ResortCity, R.ResortState,
               R.ResortVerticalDrop, R.ResortTrailCount, R.ResortSkiableAcres,
               R.ResortLiftCount, R.ResortAverageSnowFall, R.ResortPrice,
               CASE WHEN R.ResortPrice IS NULL THEN 0.5
                    ELSE 1 - PERCENT_RANK() OVER (PARTITION BY CASE WHEN R.ResortPrice IS NULL THEN 1 ELSE 0 END
                                                  ORDER BY R.ResortPrice) END AS PriceScore,
               CASE WHEN R.ResortAverageSnowFall IS NULL THEN 0.5
                    ELSE PERCENT_RANK() OVER (PARTITION BY CASE WHEN R.ResortAverageSnowFall IS NULL THEN 1 ELSE 0 END
                                              ORDER BY R.ResortAverageSnowFall) END AS SnowScore,
               CASE WHEN R.ResortVerticalDrop IS NULL THEN 0.5
                    ELSE PERCENT_RANK() OVER (PARTITION BY CASE WHEN R.ResortVerticalDrop IS NULL THEN 1 ELSE 0 END
                                              ORDER BY R.ResortVerticalDrop) END AS TerrainScore,
               CASE WHEN R.ResortTrailCount IS NULL THEN 0.5
                    ELSE PERCENT_RANK() OVER (PARTITION BY CASE WHEN R.ResortTrailCount IS NULL THEN 1 ELSE 0 END
                                              ORDER BY R.ResortTrailCount) END AS RunsScore,
               CASE WHEN @HomeState IS NULL THEN 0.5
                    WHEN R.ResortState = @HomeState THEN 1.0 ELSE 0.0 END AS DistanceScore
        FROM Resort R
    )
    SELECT TOP (@Top)
           F.ResortID, F.ResortName, F.ResortCity, F.ResortState,
           F.ResortVerticalDrop, F.ResortTrailCount, F.ResortSkiableAcres,
           F.ResortLiftCount, F.ResortAverageSnowFall, F.ResortPrice,
           CAST(ROUND(CASE WHEN @TotalW = 0 THEN 0
                ELSE 100 * (@PriceW * F.PriceScore + @SnowW * F.SnowScore + @TerrainW * F.TerrainScore
                            + @RunsW * F.RunsScore + @DistW * F.DistanceScore) / @TotalW END, 0) AS INT) AS MatchScore
    FROM Factors F
    WHERE (@StateName IS NULL OR F.ResortState = @StateName)
    ORDER BY MatchScore DESC, F.ResortName;
END;
GO


-- ---------------------------------------------------------------------
-- COMPARISONS
-- ---------------------------------------------------------------------

-- Save a comparison of 2-4 resorts (comma-separated IDs)
CREATE OR ALTER PROCEDURE procCreateComparison
(
    @UserID INT,
    @ResortIDs NVARCHAR(200),
    @ComparisonID INT OUTPUT
)
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @Ids TABLE (ResortID INT PRIMARY KEY);

    INSERT INTO @Ids (ResortID)
    SELECT DISTINCT R.ResortID
    FROM STRING_SPLIT(@ResortIDs, ',') S
    JOIN Resort R ON R.ResortID = TRY_CAST(S.value AS INT);

    IF (SELECT COUNT(*) FROM @Ids) NOT BETWEEN 2 AND 4
        THROW 50060, 'A comparison needs 2 to 4 different resorts.', 1;

    INSERT INTO ResortComparison (UserID) VALUES (@UserID);
    SET @ComparisonID = SCOPE_IDENTITY();

    INSERT INTO ResortComparisonResort (ComparisonID, ResortID)
    SELECT @ComparisonID, ResortID FROM @Ids;
END;
GO

-- The user's saved comparisons, newest first, with the resorts in each
CREATE OR ALTER PROCEDURE procGetUserComparisons
(
    @UserID INT
)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT C.ComparisonID, C.DateCreated,
           STRING_AGG(CAST(R.ResortID AS NVARCHAR(10)), ',') AS ResortIDs,
           STRING_AGG(R.ResortName, ', ') AS ResortNames
    FROM ResortComparison C
    JOIN ResortComparisonResort CR ON CR.ComparisonID = C.ComparisonID
    JOIN Resort R ON R.ResortID = CR.ResortID
    WHERE C.UserID = @UserID
    GROUP BY C.ComparisonID, C.DateCreated
    ORDER BY C.DateCreated DESC;
END;
GO


/*
-- Quick tests (UserID 1 is one of the sample users)
EXEC procGetResortStates;
EXEC procSearchResorts @StateName = 'Colorado';
EXEC procSearchResorts @SearchText = 'Mountain';
EXEC procGetResortDetails @ResortID = 1;
EXEC procGetResortsByIDs @ResortIDs = '1,2,3';
EXEC procGetResortRunProfileByID @ResortID = 1;
EXEC procGetResortWeatherByID @ResortID = 1;
EXEC procAuthenticateSkiUser @Email = 'someone@example.com', @Password = 'ChangeMe123!';
EXEC procGetFavoriteResorts @UserID = 1;
EXEC procGetUserBookings @UserID = 1;
EXEC procGetUserPreference @UserID = 1;
EXEC procGetRecommendedResorts @UserID = 1;
EXEC procGetUserComparisons @UserID = 1;
*/
