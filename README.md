# 🚗 Agente de Reserva de Parqueo - Parso Corporate Experience

Automatiza la reserva del espacio **B10 - Piso 1** en la plataforma Corporate Experience de Parso.

## Requisitos

- Node.js 18+
- Google Chrome instalado
- Credenciales de la plataforma Parso

## Instalación

```bash
npm install
```

## Configuración

1. Copiar `.env.example` a `.env`:
```bash
copy .env.example .env
```

2. Editar `.env` y poner tu contraseña:
```
PARSO_EMAIL=hjimenezg@baccredomatic.com
PARSO_PASSWORD=tu_contraseña_aqui
```

## Uso

### Ejecución manual (con ventana visible para debug)
```bash
node reservar-parqueo.js
```

### Ejecución headless (sin ventana)
```bash
node reservar-parqueo.js --headless
```

### Programar ejecución automática (Jueves y Viernes 5:51 AM)
```bash
# Ejecutar como Administrador
setup-scheduler.bat
```

## Screenshots

Los screenshots de cada paso se guardan en la carpeta `screenshots/` para debugging.

## Primera ejecución

La primera vez, ejecutá **sin** `--headless` para ver el proceso y verificar que los selectores funcionan correctamente con la UI actual de la app. Si algo falla, los screenshots te ayudarán a ajustar los selectores.

## Troubleshooting

- Si cambia la UI de la app, ajustá los selectores en `reservar-parqueo.js`
- Revisá la carpeta `screenshots/` para ver en qué paso falló
- Si hay problemas de certificados corporativos, el script usa el Chrome del sistema (no descarga uno aparte)
