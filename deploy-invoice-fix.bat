@echo off
echo ====================================================
echo            Invoice Balance Fix Deployment           
echo ====================================================
echo.

echo Step 1: Running fix-invoice-balances.js script...
cd server
node fix-invoice-balances.js
if %ERRORLEVEL% NEQ 0 (
  echo ERROR: Failed to run fix-invoice-balances.js
  exit /b %ERRORLEVEL%
)
echo.

echo Step 2: Restarting server to apply new invoice service changes...
echo NOTE: You'll need to manually restart your server or deployment.
echo.

echo Step 3: Rebuilding client to ensure latest changes are included...
cd ..
call rebuild-client.bat
if %ERRORLEVEL% NEQ 0 (
  echo ERROR: Failed to rebuild client
  exit /b %ERRORLEVEL%
)
echo.

echo ====================================================
echo        Invoice Balance Fix Deployment Complete
echo ====================================================
echo.
echo Recommendations:
echo - Test invoice listing and filtering
echo - Verify invoice balance calculations are consistent
echo - Monitor payment processing for any issues
echo.
