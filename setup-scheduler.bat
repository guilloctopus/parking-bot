@echo off
REM ============================================
REM Configurar Task Scheduler para reserva de parqueo
REM Ejecutar como Administrador
REM Jueves y Viernes a las 5:51 AM
REM Con Wake Timer (despierta la PC del sleep)
REM ============================================

SET SCRIPT_PATH=%~dp0reservar-parqueo.js
SET TASK_NAME=ReservaParqueoParso
SET XML_JUEVES=%~dp0task-jueves.xml
SET XML_VIERNES=%~dp0task-viernes.xml
SET XML_MIERCOLES=%~dp0task-miercoles.xml

echo Creando tarea programada: %TASK_NAME%
echo Script: %SCRIPT_PATH%
echo Horario: Miercoles (desde 26/ago), Jueves y Viernes a las 5:51 AM
echo Wake Timer: ACTIVADO (despierta la PC del sleep/hibernate)
echo.

REM Generar XML para Jueves con WakeToRun
(
echo ^<?xml version="1.0" encoding="UTF-16"?^>
echo ^<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task"^>
echo   ^<Triggers^>
echo     ^<CalendarTrigger^>
echo       ^<StartBoundary^>2026-01-01T05:51:00^</StartBoundary^>
echo       ^<Enabled^>true^</Enabled^>
echo       ^<ScheduleByWeek^>
echo         ^<DaysOfWeek^>^<Thursday /^>^</DaysOfWeek^>
echo         ^<WeeksInterval^>1^</WeeksInterval^>
echo       ^</ScheduleByWeek^>
echo     ^</CalendarTrigger^>
echo   ^</Triggers^>
echo   ^<Settings^>
echo     ^<AllowStartOnDemand^>true^</AllowStartOnDemand^>
echo     ^<WakeToRun^>true^</WakeToRun^>
echo     ^<ExecutionTimeLimit^>PT10M^</ExecutionTimeLimit^>
echo     ^<AllowHardTerminate^>true^</AllowHardTerminate^>
echo   ^</Settings^>
echo   ^<Actions^>
echo     ^<Exec^>
echo       ^<Command^>node^</Command^>
echo       ^<Arguments^>"%SCRIPT_PATH%" --headless^</Arguments^>
echo       ^<WorkingDirectory^>%~dp0^</WorkingDirectory^>
echo     ^</Exec^>
echo   ^</Actions^>
echo ^</Task^>
) > "%XML_JUEVES%"

REM Generar XML para Viernes con WakeToRun
(
echo ^<?xml version="1.0" encoding="UTF-16"?^>
echo ^<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task"^>
echo   ^<Triggers^>
echo     ^<CalendarTrigger^>
echo       ^<StartBoundary^>2026-01-01T05:51:00^</StartBoundary^>
echo       ^<Enabled^>true^</Enabled^>
echo       ^<ScheduleByWeek^>
echo         ^<DaysOfWeek^>^<Friday /^>^</DaysOfWeek^>
echo         ^<WeeksInterval^>1^</WeeksInterval^>
echo       ^</ScheduleByWeek^>
echo     ^</CalendarTrigger^>
echo   ^</Triggers^>
echo   ^<Settings^>
echo     ^<AllowStartOnDemand^>true^</AllowStartOnDemand^>
echo     ^<WakeToRun^>true^</WakeToRun^>
echo     ^<ExecutionTimeLimit^>PT10M^</ExecutionTimeLimit^>
echo     ^<AllowHardTerminate^>true^</AllowHardTerminate^>
echo   ^</Settings^>
echo   ^<Actions^>
echo     ^<Exec^>
echo       ^<Command^>node^</Command^>
echo       ^<Arguments^>"%SCRIPT_PATH%" --headless^</Arguments^>
echo       ^<WorkingDirectory^>%~dp0^</WorkingDirectory^>
echo     ^</Exec^>
echo   ^</Actions^>
echo ^</Task^>
) > "%XML_VIERNES%"

REM Crear tarea para Miércoles (a partir del 26 de agosto 2026)
(
echo ^<?xml version="1.0" encoding="UTF-16"?^>
echo ^<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task"^>
echo   ^<Triggers^>
echo     ^<CalendarTrigger^>
echo       ^<StartBoundary^>2026-07-29T05:51:00^</StartBoundary^>
echo       ^<Enabled^>true^</Enabled^>
echo       ^<ScheduleByWeek^>
echo         ^<DaysOfWeek^>^<Wednesday /^>^</DaysOfWeek^>
echo         ^<WeeksInterval^>1^</WeeksInterval^>
echo       ^</ScheduleByWeek^>
echo     ^</CalendarTrigger^>
echo   ^</Triggers^>
echo   ^<Settings^>
echo     ^<AllowStartOnDemand^>true^</AllowStartOnDemand^>
echo     ^<WakeToRun^>true^</WakeToRun^>
echo     ^<ExecutionTimeLimit^>PT10M^</ExecutionTimeLimit^>
echo     ^<AllowHardTerminate^>true^</AllowHardTerminate^>
echo   ^</Settings^>
echo   ^<Actions^>
echo     ^<Exec^>
echo       ^<Command^>node^</Command^>
echo       ^<Arguments^>"%SCRIPT_PATH%" --headless^</Arguments^>
echo       ^<WorkingDirectory^>%~dp0^</WorkingDirectory^>
echo     ^</Exec^>
echo   ^</Actions^>
echo ^</Task^>
) > "%XML_MIERCOLES%"

REM Importar tareas con XML (permite WakeToRun)
schtasks /create /tn "%TASK_NAME%-Miercoles" /xml "%XML_MIERCOLES%" /f
schtasks /create /tn "%TASK_NAME%-Jueves" /xml "%XML_JUEVES%" /f
schtasks /create /tn "%TASK_NAME%-Viernes" /xml "%XML_VIERNES%" /f

REM Limpiar XMLs temporales
del "%XML_MIERCOLES%" 2>nul
del "%XML_JUEVES%" 2>nul
del "%XML_VIERNES%" 2>nul

echo.
echo ============================================
echo ✅ Tareas creadas exitosamente!
echo    - %TASK_NAME%-Miercoles (Miercoles 5:51 AM, desde 26/ago/2026)
echo    - %TASK_NAME%-Jueves  (Jueves 5:51 AM)
echo    - %TASK_NAME%-Viernes (Viernes 5:51 AM)
echo    - Wake Timer: ACTIVADO
echo ============================================
echo.
echo ⚠️  IMPORTANTE: Para que el Wake Timer funcione:
echo    1. La PC debe estar en SLEEP o HIBERNATE (no apagada)
echo    2. En Opciones de Energia: Configuracion avanzada
echo       -^> Suspender -^> Permitir temporizadores de reactivacion
echo       -^> Establecer en "Habilitar"
echo.
echo Para verificar: schtasks /query /tn "%TASK_NAME%-Jueves" /v
echo Para eliminar:  schtasks /delete /tn "%TASK_NAME%-Jueves" /f
echo.
pause
