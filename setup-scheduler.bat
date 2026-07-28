@echo off
REM ============================================
REM Configurar Task Scheduler para reserva de parqueo
REM Ejecutar como Administrador
REM Jueves y Viernes a las 5:51 AM
REM ============================================

SET SCRIPT_PATH=%~dp0reservar-parqueo.js
SET TASK_NAME=ReservaParqueoParso

echo Creando tarea programada: %TASK_NAME%
echo Script: %SCRIPT_PATH%
echo Horario: Jueves y Viernes a las 5:51 AM

REM Crear tarea para Jueves (día 4)
schtasks /create /tn "%TASK_NAME%-Jueves" /tr "node \"%SCRIPT_PATH%\" --headless" /sc weekly /d THU /st 05:51 /f

REM Crear tarea para Viernes (día 5)  
schtasks /create /tn "%TASK_NAME%-Viernes" /tr "node \"%SCRIPT_PATH%\" --headless" /sc weekly /d FRI /st 05:51 /f

echo.
echo ✅ Tareas creadas exitosamente!
echo    - %TASK_NAME%-Jueves (Jueves 5:51 AM)
echo    - %TASK_NAME%-Viernes (Viernes 5:51 AM)
echo.
echo Para verificar: schtasks /query /tn "%TASK_NAME%-Jueves"
echo Para eliminar:  schtasks /delete /tn "%TASK_NAME%-Jueves" /f
pause
