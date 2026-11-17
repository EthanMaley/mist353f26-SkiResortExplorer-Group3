Select * from Resort;
SELECT ResortName, ResortState, ResortCountry FROM Resort;

DELETE FROM Resort
WHERE ResortState IN ('Alberta','British Columbia','Manitoba','New Brunswick',
  'Newfoundland and Labrador','Nova Scotia','Ontario','Quebec','Saskatchewan',
  'Yukon','Northwest Territories','Nunavut','Prince Edward Island',
  'AB','BC','MB','NB','NL','NS','ON','QC','SK','YT','NT','NU','PE')
   OR ResortState IS NULL;

UPDATE Resort SET ResortCountry = 'United States';

SELECT COUNT(*) AS USResortsLeft FROM Resort;

GO


CREATE OR ALTER PROCEDURE procGetAllResortsInAState
(
    @StateName NVARCHAR(50)
)
AS
BEGIN
    SELECT R.ResortName, R.ResortCity, R.ResortState,
           R.ResortVerticalDrop, R.ResortTrailCount, R.ResortPrice
    FROM Resort R
    WHERE R.ResortState = @StateName
    ORDER BY R.ResortName;
END;

GO


CREATE OR ALTER PROCEDURE procGetAllResortsByState
(
    @StateName NVARCHAR(50) = NULL
)
AS
BEGIN
    SELECT R.ResortName, R.ResortCity, R.ResortState,
           R.ResortVerticalDrop, R.ResortTrailCount, R.ResortPrice
    FROM Resort R
    WHERE R.ResortState = ISNULL(@StateName, R.ResortState)
    ORDER BY R.ResortState, R.ResortName;
END;

GO


CREATE OR ALTER PROCEDURE procGetResortWeather
(
    @ResortName NVARCHAR(100)
)
AS
BEGIN
    SELECT R.ResortName, W.PeriodName, W.Temperature, W.TemperatureUnit,
           W.PrecipitationProbability, W.WindSpeed, W.ShortForecast
    FROM Resort R
    JOIN ResortWeather W ON R.ResortID = W.ResortID
    WHERE R.ResortName = @ResortName
    ORDER BY W.ForecastStart;
END;

GO


CREATE OR ALTER PROCEDURE procGetResortRunProfile
(
    @ResortName NVARCHAR(100)
)
AS
BEGIN
    SELECT R.ResortName, P.TerrainType, P.NumOfRuns
    FROM Resort R
    JOIN RunProfile P ON R.ResortID = P.ResortID
    WHERE R.ResortName = @ResortName
    ORDER BY P.RunProfileID;
END;

GO

EXEC procGetAllResortsInAState @StateName = 'Colorado';
EXEC procGetAllResortsByState @StateName = 'Vermont';
EXEC procGetAllResortsByState;                       
EXEC procGetResortWeather @ResortName = 'Ski Cooper';
EXEC procGetResortRunProfile @ResortName = 'Ski Cooper';
