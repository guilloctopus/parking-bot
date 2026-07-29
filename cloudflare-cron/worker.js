/**
 * Cloudflare Worker - Cron Trigger para Reserva de Parqueo
 * 
 * Dispara el workflow de GitHub Actions en horario puntual.
 * Cloudflare Cron Triggers son más confiables que GitHub Actions cron.
 * 
 * Cron: Mié/Jue/Vie a las 5:51 AM Costa Rica (11:51 UTC)
 * 
 * Variables de entorno (Cloudflare Secrets):
 *   GITHUB_TOKEN - PAT de GitHub (classic) con permisos repo + workflow
 */

export default {
  // HTTP endpoint - permite disparar manualmente visitando la URL
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/trigger') {
      const result = await triggerGitHubAction(env.GITHUB_TOKEN);
      if (result.ok) {
        return new Response('✅ Workflow disparado', { status: 200 });
      } else {
        return new Response(`❌ Error: ${result.error}`, { status: 500 });
      }
    }

    return new Response('🅿️ Parking Bot Cron - Activo\n\nGET /trigger para disparar manualmente', { status: 200 });
  },

  // Cron trigger - se ejecuta según el schedule definido en wrangler.toml
  async scheduled(event, env, ctx) {
    const now = new Date();
    const dayOfWeek = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'America/Costa_Rica' }).format(now);

    // Solo Miércoles, Jueves y Viernes
    if (!['Wed', 'Thu', 'Fri'].includes(dayOfWeek)) {
      console.log(`Hoy es ${dayOfWeek}, no se reserva.`);
      return;
    }

    console.log(`Disparando reserva (${dayOfWeek})...`);
    const result = await triggerGitHubAction(env.GITHUB_TOKEN);
    console.log(result.ok ? '✅ Workflow disparado' : `❌ Error: ${result.error}`);
  }
};

async function triggerGitHubAction(githubToken) {
  try {
    const response = await fetch(
      'https://api.github.com/repos/guilloctopus/parking-bot/actions/workflows/reservar-parqueo.yml/dispatches',
      {
        method: 'POST',
        headers: {
          'Authorization': `token ${githubToken}`,
          'Accept': 'application/vnd.github+json',
          'User-Agent': 'parking-bot-cron',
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
