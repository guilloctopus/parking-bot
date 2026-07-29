/**
 * Cloudflare Worker - Telegram Bot Webhook para Reserva de Parqueo
 * 
 * Comandos disponibles:
 *   /reservar  - Dispara una reserva inmediata via GitHub Actions
 *   /status    - Muestra el estado del último run
 *   /help      - Muestra ayuda
 * 
 * Variables de entorno requeridas (Cloudflare Secrets):
 *   TELEGRAM_BOT_TOKEN  - Token del bot de Telegram
 *   GITHUB_TOKEN        - PAT de GitHub con permiso 'repo'
 *   ALLOWED_CHAT_ID     - Tu chat ID (para que solo vos puedas usarlo)
 */

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') {
      return new Response('OK', { status: 200 });
    }

    const update = await request.json();
    
    if (!update.message || !update.message.text) {
      return new Response('OK', { status: 200 });
    }

    const chatId = update.message.chat.id.toString();
    const text = update.message.text.trim();

    // Solo permitir tu chat ID
    if (chatId !== env.ALLOWED_CHAT_ID) {
      await sendTelegram(env.TELEGRAM_BOT_TOKEN, chatId, '⛔ No autorizado.');
      return new Response('OK', { status: 200 });
    }

    if (text === '/reservar' || text === '/reservar@ParkingBACBot') {
      await sendTelegram(env.TELEGRAM_BOT_TOKEN, chatId, '⏳ Disparando reserva de parqueo...');
      
      const result = await triggerGitHubAction(env.GITHUB_TOKEN);
      
      if (result.ok) {
        await sendTelegram(env.TELEGRAM_BOT_TOKEN, chatId, '✅ Workflow disparado! Recibirás notificación cuando termine.');
      } else {
        await sendTelegram(env.TELEGRAM_BOT_TOKEN, chatId, `❌ Error disparando workflow: ${result.error}`);
      }
    } else if (text === '/status' || text === '/status@ParkingBACBot') {
      const status = await getLastRunStatus(env.GITHUB_TOKEN);
      await sendTelegram(env.TELEGRAM_BOT_TOKEN, chatId, status);
    } else if (text === '/help' || text === '/start' || text === '/help@ParkingBACBot') {
      await sendTelegram(env.TELEGRAM_BOT_TOKEN, chatId, 
        '🚗 <b>Bot de Reserva de Parqueo</b>\n\n' +
        '📋 Comandos:\n' +
        '/reservar - Hacer reserva ahora\n' +
        '/status - Ver último estado\n' +
        '/help - Mostrar esta ayuda\n\n' +
        '⏰ También corre automáticamente:\n' +
        'Mié, Jue, Vie a las 5:51 AM'
      );
    }

    return new Response('OK', { status: 200 });
  }
};

async function sendTelegram(botToken, chatId, text) {
  await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
  });
}

async function triggerGitHubAction(githubToken) {
  try {
    const response = await fetch(
      'https://api.github.com/repos/guilloctopus/parking-bot/actions/workflows/reservar-parqueo.yml/dispatches',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${githubToken}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'parking-bot-telegram',
        },
        body: JSON.stringify({ ref: 'main' }),
      }
    );
    
    if (response.status === 204) {
      return { ok: true };
    } else {
      const body = await response.text();
      return { ok: false, error: `HTTP ${response.status}: ${body}` };
    }
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

async function getLastRunStatus(githubToken) {
  try {
    const response = await fetch(
      'https://api.github.com/repos/guilloctopus/parking-bot/actions/runs?per_page=1',
      {
        headers: {
          Authorization: `Bearer ${githubToken}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'parking-bot-telegram',
        },
      }
    );
    
    const data = await response.json();
    if (data.workflow_runs && data.workflow_runs.length > 0) {
      const run = data.workflow_runs[0];
      const status = run.conclusion || run.status;
      const fecha = new Date(run.created_at).toLocaleString('es-CR');
      const emoji = status === 'success' ? '✅' : status === 'failure' ? '❌' : '⏳';
      return `${emoji} Último run: ${status}\n📅 ${fecha}\n🔗 ${run.html_url}`;
    }
    return 'No hay ejecuciones previas.';
  } catch (e) {
    return `Error: ${e.message}`;
  }
}
