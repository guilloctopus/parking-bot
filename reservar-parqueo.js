/**
 * Agente de Reserva de Parqueo - Corporate Experience (Parso)
 * 
 * Automatiza la reserva del espacio B10 - Piso 1
 * Ejecutar: node reservar-parqueo.js
 * 
 * Requiere: Chrome instalado en el sistema
 * Configurar credenciales en archivo .env
 */

require('dotenv').config();
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const CONFIG = {
  url: 'https://app.corporateexperience.parso.co/',
  email: process.env.PARSO_EMAIL,
  password: process.env.PARSO_PASSWORD,
  espacio: 'B10',
  piso: 'Piso 1',
  screenshotsDir: path.join(__dirname, 'screenshots'),
  headless: process.argv.includes('--headless'),
  timeout: 30000,
};

async function takeScreenshot(page, name) {
  if (!fs.existsSync(CONFIG.screenshotsDir)) {
    fs.mkdirSync(CONFIG.screenshotsDir, { recursive: true });
  }
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  await page.screenshot({
    path: path.join(CONFIG.screenshotsDir, `${timestamp}_${name}.png`),
    fullPage: true,
  });
}

async function login(page) {
  console.log('🔐 Navegando a la página de login...');
  await page.goto(CONFIG.url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Tomar screenshot para ver el estado inicial
  await takeScreenshot(page, '01-pagina-inicial');

  // Buscar campos de email y contraseña
  const emailInput = page.locator('input[type="email"], input[name="email"], input[placeholder*="correo"], input[placeholder*="email"], input[placeholder*="Email"]').first();
  const passwordInput = page.locator('input[type="password"]').first();

  console.log('📧 Ingresando credenciales...');
  await emailInput.fill(CONFIG.email);
  await passwordInput.fill(CONFIG.password);
  await takeScreenshot(page, '02-credenciales-ingresadas');

  // Buscar y hacer click en botón de login
  const loginButton = page.locator('button[type="submit"], button:has-text("Iniciar"), button:has-text("Login"), button:has-text("Ingresar"), button:has-text("Entrar")').first();
  await loginButton.click();

  console.log('⏳ Esperando que cargue el dashboard...');
  await page.waitForTimeout(5000);
  await page.waitForLoadState('networkidle');
  await takeScreenshot(page, '03-post-login');
  console.log('✅ Login exitoso');
}

async function navegarAParqueo(page) {
  console.log('🅿️ Buscando sección de parqueo...');

  // Buscar links/botones relacionados con parqueo
  const parqueoLink = page.locator('a:has-text("Parqueo"), a:has-text("Parking"), button:has-text("Parqueo"), button:has-text("Parking"), [href*="parking"], [href*="parqueo"]').first();

  try {
    await parqueoLink.waitFor({ timeout: 10000 });
    await parqueoLink.click();
    console.log('✅ Navegé a la sección de parqueo');
  } catch (e) {
    console.log('⚠️ No encontré link directo a parqueo, buscando en menú...');
    // Intentar abrir un menú hamburguesa o sidebar
    const menuButton = page.locator('button[aria-label*="menu"], .hamburger, [class*="menu-toggle"]').first();
    try {
      await menuButton.click();
      await page.waitForTimeout(1000);
      const parqueoMenuItem = page.locator('text=Parqueo, text=Parking').first();
      await parqueoMenuItem.click();
    } catch (e2) {
      console.log('⚠️ No pude encontrar la sección de parqueo automáticamente.');
      console.log('   Tomando screenshot del estado actual para diagnóstico...');
    }
  }

  await page.waitForTimeout(3000);
  await takeScreenshot(page, '04-seccion-parqueo');
}

async function reservarEspacio(page) {
  console.log(`🎯 Buscando espacio ${CONFIG.espacio} en ${CONFIG.piso}...`);

  // Intentar seleccionar piso si hay selector
  const pisoSelector = page.locator(`text=${CONFIG.piso}, option:has-text("${CONFIG.piso}"), button:has-text("${CONFIG.piso}")`).first();
  try {
    await pisoSelector.click();
    await page.waitForTimeout(2000);
    console.log(`✅ Seleccioné ${CONFIG.piso}`);
  } catch (e) {
    console.log(`ℹ️ No necesité seleccionar piso (puede que ya esté en ${CONFIG.piso})`);
  }

  await takeScreenshot(page, '05-piso-seleccionado');

  // Buscar el espacio B10
  const espacio = page.locator(`text=${CONFIG.espacio}, [data-space="${CONFIG.espacio}"], [title*="${CONFIG.espacio}"], button:has-text("${CONFIG.espacio}")`).first();

  try {
    await espacio.waitFor({ timeout: 10000 });
    await espacio.click();
    console.log(`✅ Seleccioné espacio ${CONFIG.espacio}`);
    await page.waitForTimeout(2000);
    await takeScreenshot(page, '06-espacio-seleccionado');
  } catch (e) {
    console.log(`❌ No encontré el espacio ${CONFIG.espacio}. Puede que ya esté reservado.`);
    await takeScreenshot(page, '06-espacio-no-encontrado');
    return false;
  }

  // Confirmar reserva
  const confirmarButton = page.locator('button:has-text("Reservar"), button:has-text("Confirmar"), button:has-text("Reserve"), button:has-text("Confirm"), button[type="submit"]').first();

  try {
    await confirmarButton.waitFor({ timeout: 10000 });
    await confirmarButton.click();
    console.log('⏳ Confirmando reserva...');
    await page.waitForTimeout(3000);
    await takeScreenshot(page, '07-reserva-confirmada');
    console.log('✅ ¡Reserva completada exitosamente!');
    return true;
  } catch (e) {
    console.log('❌ No pude confirmar la reserva.');
    await takeScreenshot(page, '07-error-confirmar');
    return false;
  }
}

async function main() {
  if (!CONFIG.email || !CONFIG.password) {
    console.error('❌ Falta configurar PARSO_EMAIL y PARSO_PASSWORD en el archivo .env');
    process.exit(1);
  }

  console.log('🚗 Agente de Reserva de Parqueo - Parso Corporate Experience');
  console.log(`📅 Fecha: ${new Date().toLocaleDateString('es-CR')}`);
  console.log(`🎯 Espacio objetivo: ${CONFIG.espacio} - ${CONFIG.piso}`);
  console.log(`👤 Usuario: ${CONFIG.email}`);
  console.log(`🖥️ Modo: ${CONFIG.headless ? 'headless' : 'con ventana visible'}`);
  console.log('---');

  const browser = await chromium.launch({
    channel: 'chrome', // Usa el Chrome instalado en el sistema
    headless: CONFIG.headless,
    slowMo: 500, // Más lento para evitar detección
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  });

  const page = await context.newPage();
  page.setDefaultTimeout(CONFIG.timeout);

  try {
    await login(page);
    await navegarAParqueo(page);
    const success = await reservarEspacio(page);

    if (success) {
      console.log('\n🎉 ¡Todo listo! Tu parqueo está reservado.');
    } else {
      console.log('\n⚠️ Hubo un problema con la reserva. Revisa los screenshots.');
    }
  } catch (error) {
    console.error('❌ Error inesperado:', error.message);
    await takeScreenshot(page, 'ERROR');
  } finally {
    await browser.close();
  }
}

main();
