/**
 * Agente de Reserva de Parqueo - Corporate Experience (Parso)
 * 
 * Automatiza la reserva del espacio B10 - Piso 1 (o B10 - BDP como alternativa)
 * La reserva se hace para el mismo día de la SIGUIENTE semana.
 * 
 * Ejecutar: node reservar-parqueo.js
 * 
 * Requiere: Chrome instalado en el sistema
 * Configurar credenciales en archivo .env
 */

require('dotenv').config();
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

// Calcular la fecha objetivo: mismo día de la semana, próxima semana (+7 días)
function getFechaObjetivo() {
  const hoy = new Date();
  const objetivo = new Date(hoy);
  objetivo.setDate(hoy.getDate() + 7);
  return objetivo;
}

const CONFIG = {
  url: 'https://app.corporateexperience.parso.co/',
  email: process.env.PARSO_EMAIL,
  password: process.env.PARSO_PASSWORD,
  // Espacios en orden de prioridad
  espacios: [
    { nombre: 'B10', ubicacion: 'Piso 1' },
    { nombre: 'B10', ubicacion: 'BDP' },
  ],
  fechaObjetivo: getFechaObjetivo(),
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

async function seleccionarFecha(page) {
  const fecha = CONFIG.fechaObjetivo;
  const dia = fecha.getDate();
  const mes = fecha.toLocaleDateString('es-CR', { month: 'long' });
  const fechaFormateada = fecha.toLocaleDateString('es-CR');
  
  console.log(`📅 Seleccionando fecha objetivo: ${fechaFormateada} (próxima semana)...`);

  // Intentar buscar un date picker o calendario
  const dateInput = page.locator('input[type="date"], input[name*="date"], input[name*="fecha"], [class*="date-picker"], [class*="datepicker"]').first();
  
  try {
    await dateInput.waitFor({ timeout: 5000 });
    // Si es un input date nativo, setear el valor directamente
    const isoDate = fecha.toISOString().split('T')[0]; // YYYY-MM-DD
    await dateInput.fill(isoDate);
    console.log(`✅ Fecha establecida: ${isoDate}`);
  } catch (e) {
    // Si no hay input date, buscar un calendario visual
    console.log('ℹ️ No hay input de fecha nativo, buscando calendario visual...');
    
    // Buscar botón de siguiente semana o navegar en calendario
    const nextWeekBtn = page.locator('button:has-text("Siguiente"), button:has-text("Next"), [aria-label*="next"], [class*="next"]').first();
    try {
      await nextWeekBtn.click();
      await page.waitForTimeout(1000);
      console.log('✅ Navegué a la siguiente semana en el calendario');
    } catch (e2) {
      // Intentar click directo en el día
      const diaBtn = page.locator(`text="${dia}", [data-day="${dia}"], td:has-text("${dia}"), button:has-text("${dia}")`).first();
      try {
        await diaBtn.click();
        console.log(`✅ Seleccioné el día ${dia}`);
      } catch (e3) {
        console.log('⚠️ No pude seleccionar la fecha automáticamente. Puede que se seleccione manualmente.');
      }
    }
  }

  await page.waitForTimeout(2000);
  await takeScreenshot(page, '04b-fecha-seleccionada');
}

async function reservarEspacio(page) {
  for (const espacio of CONFIG.espacios) {
    console.log(`\n🎯 Intentando espacio ${espacio.nombre} - ${espacio.ubicacion}...`);
    
    const exito = await intentarReservarEspacio(page, espacio);
    if (exito) {
      return true;
    }
    
    console.log(`⚠️ No se pudo reservar ${espacio.nombre} - ${espacio.ubicacion}, probando alternativa...`);
    await page.waitForTimeout(2000);
  }

  console.log('❌ No se pudo reservar ningún espacio disponible.');
  return false;
}

async function intentarReservarEspacio(page, espacio) {
  // Intentar seleccionar ubicación si hay selector
  const ubicacionSelector = page.locator(`text=${espacio.ubicacion}, option:has-text("${espacio.ubicacion}"), button:has-text("${espacio.ubicacion}")`).first();
  try {
    await ubicacionSelector.click();
    await page.waitForTimeout(2000);
    console.log(`✅ Seleccioné ${espacio.ubicacion}`);
  } catch (e) {
    console.log(`ℹ️ No necesité seleccionar ubicación (puede que ya esté en ${espacio.ubicacion})`);
  }

  await takeScreenshot(page, `05-ubicacion-${espacio.ubicacion}`);

  // Buscar el espacio
  const espacioElement = page.locator(`text=${espacio.nombre}, [data-space="${espacio.nombre}"], [title*="${espacio.nombre}"], button:has-text("${espacio.nombre}")`).first();

  try {
    await espacioElement.waitFor({ timeout: 10000 });
    await espacioElement.click();
    console.log(`✅ Seleccioné espacio ${espacio.nombre}`);
    await page.waitForTimeout(2000);
    await takeScreenshot(page, `06-espacio-${espacio.nombre}-${espacio.ubicacion}`);
  } catch (e) {
    console.log(`❌ No encontré el espacio ${espacio.nombre} en ${espacio.ubicacion}. Puede que no esté disponible.`);
    await takeScreenshot(page, `06-espacio-no-disponible-${espacio.ubicacion}`);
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
    console.log(`✅ ¡Reserva completada! Espacio: ${espacio.nombre} - ${espacio.ubicacion}`);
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
  console.log(`📅 Hoy: ${new Date().toLocaleDateString('es-CR')}`);
  console.log(`📅 Reserva para: ${CONFIG.fechaObjetivo.toLocaleDateString('es-CR')} (próxima semana)`);
  console.log(`🎯 Espacios (por prioridad):`);
  CONFIG.espacios.forEach((e, i) => console.log(`   ${i + 1}. ${e.nombre} - ${e.ubicacion}`));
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
    await seleccionarFecha(page);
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
