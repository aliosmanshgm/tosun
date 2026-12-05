@echo off
setlocal
cd /d "%~dp0"
echo TOSUN - Copernicus GLO-90 DEM pack
where py >nul 2>&1
if errorlevel 1 (
  echo Python launcher not found. Install Python 3.10+ from python.org first.
  pause
  exit /b 1
)
py -3 -c "import rasterio,numpy" >nul 2>&1
if errorlevel 1 (
  echo Required packages are missing. Run: py -3 -m pip install rasterio numpy
  pause
  exit /b 1
)
echo 1 - Ankara ^(4 tiles, up to 11 MiB^)
echo 2 - Ankara-Aydin ^(28 tiles, up to 77 MiB^)
echo 3 - Turkiye bounding rectangle ^(168 tiles, up to 462 MiB^)
choice /c 123 /n /m "Choose region (1/2/3): "
if errorlevel 3 (set "REGION=turkiye") else if errorlevel 2 (set "REGION=ankara-aydin") else (set "REGION=ankara")
py -3 prepare_offline_dem.py --region %REGION% --output "%USERPROFILE%\Downloads\TOSUN-%REGION%.tdempack"
echo.
echo Check the result above. Import the .tdempack in TOSUN Settings.
pause
