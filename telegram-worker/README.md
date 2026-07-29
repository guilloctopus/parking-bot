# Telegram Worker - Comandos por Telegram para el bot de parqueo

## Setup (una sola vez)

### 1. Instalar Wrangler (CLI de Cloudflare)
```bash
npm install -g wrangler
wrangler login
```

### 2. Desplegar el Worker
```bash
cd telegram-worker
wrangler deploy
```

### 3. Configurar secrets en Cloudflare
```bash
wrangler secret put TELEGRAM_BOT_TOKEN
# Pegar: 8730394204:AAF4toeL4bFVFSd-VLDI8xDGqiRc-GpH9JY

wrangler secret put GITHUB_TOKEN
# Pegar: tu PAT de guilloctopus
```

### 4. Registrar el webhook de Telegram
Después del deploy, Cloudflare te da una URL como:
`https://parking-bot-telegram.TU_USUARIO.workers.dev`

Registrá el webhook ejecutando en el browser:
```
https://api.telegram.org/bot8730394204:AAF4toeL4bFVFSd-VLDI8xDGqiRc-GpH9JY/setWebhook?url=https://parking-bot-telegram.TU_USUARIO.workers.dev
```

## Comandos disponibles en Telegram

| Comando | Acción |
|---------|--------|
| `/reservar` | Dispara reserva inmediata |
| `/status` | Ver estado del último run |
| `/help` | Mostrar ayuda |
