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