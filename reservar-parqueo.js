/**
 * Agente de Reserva de Parqueo - Corporate Experience (Parso)
 * 
 * Automatiza la reserva del espacio "B10 - Piso 1" (alternativa: "B10 - BDP")
 * La reserva se hace para el mismo día de la SIGUIENTE semana.
 * 
 * Flujo:
 *  1. Login (correo → contraseña)
 *  2. Cerrar modal de notificaciones
 *  3. Click "+ Nueva reserva"
 *  4. Paso 1 wizard: Estacionamiento → Continuar
 *  5. Paso 2 wizard: Fecha (próxima semana), Hora (8:00am), Vehículo, Estacionamiento
 *  6. Confirmar
 * 
 * Ejecutar: node reservar-parqueo.js
 * Headless: node reservar-parqueo.js --headless
 */

require('dotenv').config();
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const https = require('https');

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
  // Espacios en orden de prioridad (como aparecen en el dropdown)
  espacios: ['B10 - Piso 1', 'B10 - BDP'],
  horaLlegada: '8:00 am',
  fechaObjetivo: getFechaObjetivo(),
  screenshotsDir: path.join(__dirname, 'screenshots'),
  headless: process.argv.includes('--headless'),
  timeout: 30000,
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN || '8730394204:AAF4toeL4bFVFSd-VLDI8xDGqiRc-GpH9JY',
    chatId: process.env.TELEGRAM_CHAT_ID || '577807881',
  },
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
  await takeScreenshot(page, '01-pagina-inicial');

  // PASO 1: Ingresar correo electrónico
  console.log('📧 Ingresando correo electrónico...');
  const emailInput = page.locator('input[placeholder*="correo"], input[placeholder*="electrónico"], input[type="email"], input[type="text"]').first();
  await emailInput.fill(CONFIG.email);
  
  const siguienteButton = page.locator('button:has-text("Siguiente")').first();
  await siguienteButton.click();
  console.log('⏳ Esperando pantalla de contraseña...');
  await page.waitForTimeout(3000);

  // PASO 2: Ingresar contraseña
  console.log('🔑 Ingresando contraseña...');
  const passwordInput = page.locator('input[type="password"]').first();
  await passwordInput.waitFor({ timeout: 15000 });
  await passwordInput.fill(CONFIG.password);

  const loginButton = page.locator('button:has-text("Siguiente"), button:has-text("Iniciar"), button:has-text("Ingresar")').first();
  await loginButton.click();

  console.log('⏳ Esperando dashboard...');
  await page.waitForTimeout(5000);
  await page.waitForLoadState('networkidle');
  await takeScreenshot(page, '02-dashboard');
  console.log('✅ Login exitoso');
}

async function cerrarModalNotificaciones(page) {
  console.log('🔔 Cerrando modal de notificaciones...');
  const entendidoBtn = page.locator('button:has-text("Entendido")');
  try {
    await entendidoBtn.waitFor({ timeout: 5000 });
    await entendidoBtn.click();
    await page.waitForTimeout(1000);
    console.log('✅ Modal cerrado');
  } catch (e) {
    console.log('ℹ️ No apareció modal de notificaciones');
  }
}

async function clickNuevaReserva(page) {
  console.log('➕ Buscando botón "+ Nueva reserva"...');
  const btn = page.locator('button:has-text("Nueva reserva"), a:has-text("Nueva reserva"), span:has-text("Nueva reserva")').first();
  await btn.waitFor({ timeout: 10000 });
  await btn.click();
  await page.waitForTimeout(3000);
  await takeScreenshot(page, '03-wizard-paso1');
  console.log('✅ Click en "+ Nueva reserva"');
}

async function paso1Estacionamiento(page) {
  console.log('📋 Paso 1: Seleccionando tipo "Estacionamiento"...');
  // "Estacionamiento" ya debería estar seleccionado, solo click en Continuar
  const continuarBtn = page.locator('button:has-text("Continuar")').first();
  await continuarBtn.waitFor({ timeout: 10000 });
  await continuarBtn.click();
  await page.waitForTimeout(3000);
  await takeScreenshot(page, '04-wizard-paso2');
  console.log('✅ Paso 1 completado → Continuar');
}

async function paso2Formulario(page) {
  console.log('📝 Paso 2: Llenando formulario de reserva...');

  // --- FECHA: click en el campo de fecha y seleccionar próxima semana ---
  console.log('📅 Seleccionando fecha para próxima semana...');
  
  // Click en el contenedor de la fecha para abrir el date picker popover
  const fechaContainer = page.locator('text=Fecha').locator('..').locator('div').last();
  try {
    await fechaContainer.click();
  } catch (e) {
    // Fallback: buscar directamente el texto de la fecha actual
    const fechaText = page.locator('text=de jul 2026, text=de ago 2026, text=de jun 2026').first();
    await fechaText.click();
  }
  await page.waitForTimeout(2000);
  await takeScreenshot(page, '05a-calendario-abierto');
  
  try {
    const dia = CONFIG.fechaObjetivo.getDate();
    const mesActual = new Date().getMonth();
    const mesObjetivo = CONFIG.fechaObjetivo.getMonth();
    
    // El popover del calendario tiene flechas < > para navegar meses
    if (mesObjetivo !== mesActual) {
      console.log('   Navegando al siguiente mes (click en >)...');
      // La flecha > está dentro del popover MUI
      const nextArrow = page.locator('.MuiPopover-root button:has-text(">"), .MuiPopover-root [aria-label*="next"], .MuiPopover-root svg').last();
      try {
        await nextArrow.click();
        await page.waitForTimeout(1000);
      } catch (e2) {
        // Intentar con la flecha > visible en el calendario
        const arrows = page.locator('button').filter({ hasText: '>' });
        const arrowCount = await arrows.count();
        if (arrowCount > 0) {
          await arrows.last().click();
          await page.waitForTimeout(1000);
        }
      }
    }
    
    // Seleccionar el día en el calendario
    const diaStr = dia.toString();
    console.log(`   Buscando día ${diaStr} en el calendario...`);
    
    // Los días en el calendario MUI suelen ser botones dentro del popover
    const popover = page.locator('.MuiPopover-root, [role="presentation"]');
    const diaButton = popover.locator(`button:text-is("${diaStr}"), td:text-is("${diaStr}"), p:text-is("${diaStr}")`).first();
    await diaButton.waitFor({ timeout: 5000 });
    await diaButton.click();
    console.log(`   ✅ Día ${diaStr} seleccionado`);
    await page.waitForTimeout(1000);
    
    // Click en "Continuar" dentro del popover del calendario
    const continuarCalendario = popover.locator('button:has-text("Continuar")').first();
    await continuarCalendario.waitFor({ timeout: 5000 });
    await continuarCalendario.click();
    console.log(`✅ Fecha confirmada: ${CONFIG.fechaObjetivo.toLocaleDateString('es-CR')}`);
    await page.waitForTimeout(2000);
  } catch (e) {
    console.log('⚠️ Error seleccionando fecha:', e.message);
    // Intentar cerrar el popover con Escape
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1000);
  }
  await takeScreenshot(page, '05-fecha-seleccionada');

  // --- HORA DE LLEGADA: dejar 8:00 am ---
  console.log('🕗 Hora de llegada: 8:00 am (por defecto)');
  // La hora ya está en ~8:00 am según el screenshot, no la tocamos

  // --- ESTACIONAMIENTO (dropdown): seleccionar "B10 - Piso 1" o alternativa ---
  console.log('🅿️ Seleccionando estacionamiento...');
  
  // El dropdown de estacionamiento es el último select/dropdown del formulario
  // Buscamos por el texto "Estacionamiento" que es su label
  const allDropdowns = page.locator('select, div[class*="select"], [role="combobox"], [role="listbox"]');
  const estDropdown = allDropdowns.last();
  
  let espacioSeleccionado = false;
  try {
    await estDropdown.click();
    await page.waitForTimeout(1500);
    await takeScreenshot(page, '06-dropdown-abierto');

    for (const espacio of CONFIG.espacios) {
      console.log(`   Buscando: "${espacio}"...`);
      // Los items del dropdown muestran texto como "B10 - Piso 1 - 0 Espacios disponibles"
      // Buscar items que contengan el nombre del espacio
      const opciones = page.locator(`text=/${espacio}/i`);
      const count = await opciones.count();
      
      for (let i = 0; i < count; i++) {
        const opcion = opciones.nth(i);
        const texto = await opcion.textContent();
        
        // Verificar que no tenga "0 Espacios disponibles" (usar regex para match exacto del número)
        if (texto && /- 0 Espacios disponibles/i.test(texto)) {
          console.log(`   ⚠️ "${texto.trim()}" → sin disponibilidad, saltando`);
          continue;
        }
        
        // Tiene disponibilidad, seleccionarlo
        await opcion.click();
        console.log(`   ✅ Seleccionado: "${texto.trim()}"`);
        espacioSeleccionado = true;
        break;
      }
      
      if (espacioSeleccionado) break;
    }
  } catch (e) {
    console.log('⚠️ Error interactuando con dropdown:', e.message);
  }

  await page.waitForTimeout(1000);
  await takeScreenshot(page, '07-formulario-completo');

  if (!espacioSeleccionado) {
    console.log('❌ No se pudo seleccionar ningún espacio de estacionamiento');
    return false;
  }

  // --- BOTÓN CONFIRMAR RESERVA ---
  const continuarBtn = page.locator('button:has-text("CONFIRMAR RESERVA"), button:has-text("Confirmar reserva"), button:has-text("Continuar"), button:has-text("Reservar")').first();
  await continuarBtn.waitFor({ timeout: 10000 });
  await continuarBtn.click();
  await page.waitForTimeout(3000);
  await takeScreenshot(page, '08-post-confirmar');
  console.log('✅ Reserva confirmada');
  return true;
}

async function paso3Confirmar(page) {
  console.log('✔️ Paso 3: Confirmando reserva...');
  const confirmarBtn = page.locator('button:has-text("Confirmar"), button:has-text("Reservar"), button:has-text("Finalizar")').first();
  try {
    await confirmarBtn.waitFor({ timeout: 10000 });
    await confirmarBtn.click();
    await page.waitForTimeout(3000);
    await takeScreenshot(page, '09-reserva-confirmada');
    console.log('✅ ¡Reserva confirmada!');
    return true;
  } catch (e) {
    console.log('ℹ️ No hubo paso de confirmación adicional (puede que ya esté lista)');
    await takeScreenshot(page, '09-estado-final');
    return true;
  }
}

async function enviarTelegram(mensaje) {
  const url = `https://api.telegram.org/bot${CONFIG.telegram.botToken}/sendMessage`;
  const body = JSON.stringify({
    chat_id: CONFIG.telegram.chatId,
    text: mensaje,
    parse_mode: 'HTML',
  });

  return new Promise((resolve) => {
    const req = https.request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' } }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 200) {
          console.log('📱 Notificación Telegram enviada');
        } else {
          console.log('⚠️ Error enviando Telegram:', data);
        }
        resolve();
      });
    });
    req.on('error', (e) => { console.log('⚠️ Error Telegram:', e.message); resolve(); });
    req.write(body);
    req.end();
  });
}

async function main() {
  if (!CONFIG.email || !CONFIG.password) {
    console.error('❌ Falta configurar PARSO_EMAIL y PARSO_PASSWORD en el archivo .env');
    process.exit(1);
  }

  console.log('🚗 Agente de Reserva de Parqueo - Parso Corporate Experience');
  console.log(`📅 Hoy: ${new Date().toLocaleDateString('es-CR')}`);
  console.log(`📅 Reserva para: ${CONFIG.fechaObjetivo.toLocaleDateString('es-CR')} (próxima semana)`);
  console.log(`🎯 Espacios (prioridad): ${CONFIG.espacios.join(' | ')}`);
  console.log(`👤 Usuario: ${CONFIG.email}`);
  console.log(`🖥️ Modo: ${CONFIG.headless ? 'headless' : 'con ventana visible'}`);
  console.log('---');

  const isCI = process.env.CI === 'true' || process.env.GITHUB_ACTIONS === 'true';
  
  const browser = await chromium.launch({
    channel: isCI ? undefined : 'chrome', // En CI usa Playwright Chromium, en local usa Chrome del sistema
    headless: CONFIG.headless || isCI,
    slowMo: isCI ? 200 : 500,
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  });

  const page = await context.newPage();
  page.setDefaultTimeout(CONFIG.timeout);

  try {
    await login(page);
    await cerrarModalNotificaciones(page);
    await clickNuevaReserva(page);
    await paso1Estacionamiento(page);
    const formularioOk = await paso2Formulario(page);
    if (formularioOk !== false) {
      await paso3Confirmar(page);
      const msg = `🚗 ¡Reserva realizada!\n📅 ${CONFIG.fechaObjetivo.toLocaleDateString('es-CR')}\n🅿️ Parqueo reservado exitosamente`;
      console.log('\n🎉 ¡Todo listo! Parqueo reservado para ' + CONFIG.fechaObjetivo.toLocaleDateString('es-CR'));
      await enviarTelegram(msg);
    } else {
      console.log('\n⚠️ No se pudo completar la reserva. Revisa screenshots.');
      await enviarTelegram('❌ No se pudo completar la reserva de parqueo. Revisa GitHub Actions.');
    }
  } catch (error) {
    console.error('❌ Error inesperado:', error.message);
    await takeScreenshot(page, 'ERROR');
    await enviarTelegram(`❌ Error en reserva de parqueo: ${error.message}`);
  } finally {
    await browser.close();
  }
}

main();
