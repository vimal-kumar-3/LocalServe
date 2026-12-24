@echo off
setlocal
set "SCRIPT_DIR=%~dp0"
if exist "%SCRIPT_DIR%.mvn\apache-maven-3.9.9\bin\mvn.cmd" (
    call "%SCRIPT_DIR%.mvn\apache-maven-3.9.9\bin\mvn.cmd" %*
    exit /b %ERRORLEVEL%
)
where mvn >nul 2>nul
if %ERRORLEVEL%==0 (
    mvn %*
    exit /b %ERRORLEVEL%
)
echo Apache Maven not found in .mvn\apache-maven-3.9.9 or PATH.
exit /b 1
