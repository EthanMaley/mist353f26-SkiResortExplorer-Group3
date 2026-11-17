-- Group 3 - NOAA forecast for each resort
-- Run against mist353f26group3 (check the bottom bar - NOT master)
-- Highlight this whole file and run it. It only touches ResortWeather.

IF OBJECT_ID('dbo.ResortWeather', 'U') IS NOT NULL DROP TABLE dbo.ResortWeather;
GO

CREATE TABLE dbo.ResortWeather (
    WeatherID INT NOT NULL IDENTITY(1,1),
    ResortID INT NOT NULL,
    ForecastStart DATETIME2 NOT NULL,          -- start of the NOAA forecast period
    PeriodName NVARCHAR(50) NOT NULL,          -- e.g. "Tonight", "Thursday"
    Temperature INT NOT NULL,
    TemperatureUnit CHAR(1) NOT NULL DEFAULT 'F',
    PrecipitationProbability INT NULL,         -- % chance, NOAA sometimes leaves it blank
    WindSpeed NVARCHAR(30) NULL,               -- e.g. "5 to 10 mph"
    ShortForecast NVARCHAR(150) NOT NULL,      -- e.g. "Snow Showers Likely"
    RetrievedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT PK_ResortWeather PRIMARY KEY (WeatherID),
    CONSTRAINT UQ_ResortWeather UNIQUE (ResortID, ForecastStart),
    CONSTRAINT FK_ResortWeather_Resort FOREIGN KEY (ResortID) REFERENCES dbo.Resort(ResortID)
);
GO
