import moment from 'moment'
import Printd from 'printd'

const COMPANY = {
  nombre: 'JOYERIA ROSARIO',
  sucursal: 'ORURO',
  direccion: 'DIR. ADOLFO MIER, POTOSI Y PAGADOR (LADO PALACE HOTEL)',
  cel: '73800584',
  telefono: '52-55713'
}

const DIRECT_PRINT_STYLES = `
  @page { size: letter portrait; margin: 5mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111; }
  .print-root { width: 100%; color: #111; }
  .order-double-sheet {
    height: calc(279.4mm - 10mm);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 2mm;
    overflow: hidden;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .sheet {
    border: 1.6px solid #d50000;
    border-radius: 12px;
    padding: 7px 8px 8px;
    height: calc((279.4mm - 10mm - 2mm) / 2);
    page-break-inside: avoid;
    break-inside: avoid;
    overflow: hidden;
  }
  .sheet.order-copy-top { margin-bottom: 0; }
  .sheet.order-copy-bottom { margin-bottom: 0; }
  .head { width: 100%; border-collapse: collapse; }
  .head td { vertical-align: top; }
  .center { text-align: center; }
  .right { text-align: right; }
  .middle { vertical-align: middle; }
  .brand { color: #d50000; }
  .title { font-size: 24.5px; font-weight: 800; letter-spacing: .15px; }
  .subtitle { font-size: 17px; font-weight: 800; letter-spacing: .3px; margin-top: 3px; }
  .sub { font-size: 12.2px; line-height: 1.18; }
  .small { font-size: 12.1px; line-height: 1.18; }
  .medium { font-size: 14.2px; line-height: 1.24; }
  .large { font-size: 15.4px; line-height: 1.28; }
  .large-name { font-size: 18.2px; line-height: 1.18; }
  .bold { font-weight: 700; }
  .logo-box { width: 112px; text-align: center; }
  .logo-box img { max-width: 46px; max-height: 46px; display: block; margin: 0 auto 2px; object-fit: contain; }
  .fallback-image {
    width: 42px;
    height: 42px;
    object-fit: contain;
    display: inline-block;
  }
  .badge {
    display: inline-block;
    min-width: 100px;
    max-width: 108px;
    text-align: center;
    border: 1.3px solid #d50000;
    border-radius: 8px;
    padding: 3px 5px;
    font-size: 11.8px;
    line-height: 1.12;
    margin-bottom: 3px;
    word-break: break-word;
  }
  .grid {
    width: 100%;
    border-collapse: separate;
    border-spacing: 3px;
    margin-top: 3px;
  }
  .cell {
    border: 1.7px solid #d50000;
    border-radius: 12px;
    padding: 8px 8px 7px;
    position: relative;
    vertical-align: top;
  }
  .label {
    position: absolute;
    top: -6px;
    left: 8px;
    background: #fff;
    padding: 0 4px;
    color: #d50000;
    font-size: 11.9px;
    font-weight: 700;
  }
  .note-text, .justify { text-align: justify; line-height: 1.15; }
  .info-pills {
    display: table;
    width: 100%;
    border-spacing: 4px 0;
    margin-top: 5px;
  }
  .info-pills .item {
    display: table-cell;
    width: 50%;
    border: 1.7px solid #d50000;
    border-radius: 12px;
    padding: 7px 6px;
    text-align: center;
    font-size: 11.5px;
    font-weight: 700;
  }
  .date-box {
    display: inline-block;
    border: 1.5px solid #d50000;
    border-radius: 6px;
    padding: 2px 6px;
    min-width: 34px;
    text-align: center;
    font-weight: 700;
    margin: 0 2px;
  }
  .dot { border-top: 1px dashed #bbb; margin: 3px 0 1px; }
  .customer-box {
    min-height: 44px;
    padding-top: 12px;
    padding-bottom: 10px;
  }
  .job-box {
    min-height: 86px;
    padding-top: 12px;
  }
  .sketch-box {
    min-height: 136px;
    padding-top: 12px;
  }
  .sketch-guide {
    margin-top: 8px;
    min-height: 96px;
    border: 1px dashed #e7c0c0;
    border-radius: 8px;
  }
  .reference-box {
    min-height: 110px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 8px;
    border: 1px dashed #e7c0c0;
    border-radius: 8px;
    padding: 6px;
    overflow: hidden;
    background: #fffdfd;
  }
  .reference-image {
    width: 100%;
    max-width: 100%;
    max-height: 98px;
    object-fit: contain;
    display: block;
  }
  .observaciones-box { min-height: 26px; }
  .signature-table { width: 100%; border-collapse: collapse; margin-top: 3px; }
  .signature-table td { width: 50%; text-align: center; font-size: 11.8px; }
  .signature-line { border-top: 1px solid #333; width: 75%; margin: 12px auto 3px; }
  .muted { color: #666; }
  .mt-6 { margin-top: 5px; }
  .order-copy-top .head { margin-bottom: 0; }
  .order-copy-top .cell { padding-top: 7px; padding-bottom: 6px; }
  .order-copy-top .grid { margin-top: 3px; }
  .half-separator {
    border-top: 1px dashed #999;
    height: 0;
  }
`

function escapeHtml (value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function money (value) {
  return Number(value || 0).toFixed(2)
}

function formatDate (value, format = 'DD/MM/YYYY') {
  if (!value) return '-'
  return moment(value).format(format)
}

function formatPhone (order) {
  return order?.cliente?.cellphone || order?.celular || 'N/A'
}

function normalizeBaseUrl (axiosInstance) {
  const rawBase = axiosInstance?.defaults?.baseURL || window.location.origin
  const url = new URL(rawBase, window.location.origin)
  url.pathname = url.pathname.replace(/\/api\/?$/, '/')
  return url.toString().replace(/\/$/, '')
}

function imageUrl (baseUrl, fileName) {
  if (!fileName) return ''
  return `${baseUrl}/images/${fileName}`
}

function buildOrderPrintModel (order, precioOro, axiosInstance) {
  const baseUrl = normalizeBaseUrl(axiosInstance)
  const creationDate = moment(order?.fecha_creacion || new Date())
  const today = moment()
  // console.log(order.cliente)
  return {
    company: COMPANY,
    logo: imageUrl(baseUrl, 'logo.png'),
    fallbackRings: imageUrl(baseUrl, 'rings.png'),
    photo: imageUrl(baseUrl, order?.foto_modelo),
    numero: order?.numero || '',
    cliente: order?.cliente?.name || 'N/A',
    celular: order?.cliente?.cellphone || 'N/A',
    detalle: [
      order?.detalle || '-',
      // En ventas directas no se muestra el peso de la joya
      order?.tipo === 'Venta directa' ? null : `Peso: ${order?.peso || 0} gr.`,
      `Oro: ${order?.kilates18 || '-'}`
    ].filter(Boolean).join(' / '),
    costoTotal: money(order?.costo_total),
    adelanto: money(Number(order?.adelanto || 0) + Number(order?.totalPagos || 0)),
    saldo: money(order?.saldo),
    entrega: order?.fecha_entrega ? formatDate(order.fecha_entrega) : '-',
    observaciones: order?.observacion || order?.observaciones || '',
    nota: order?.nota || 'Ningun trabajo sera entregado sin la presente orden. Importante en caso de no recojo se espera un maximo de 90 dias antes de proceder a la fundicion de la joya',
    garantia: {
      codigo: order?.numero || '-',
      fecha: today.format('DD/MM/YYYY'),
      dia: today.format('DD'),
      mes: today.format('MM'),
      ano: today.format('YYYY'),
      cliente: order?.cliente?.name || 'N/A',
      tipo: 'Joya',
      periodo: '1 ano',
      detalle: order?.detalle || '-',
      mantenimientoMeses: 12,
      precioOro: money(precioOro)
    },
    fechaTrabajo: {
      hoy: today.format('DD/MM/YYYY'),
      dia: creationDate.format('DD'),
      mes: creationDate.format('MM'),
      ano: creationDate.format('YYYY')
    }
  }
}

function renderOrderWorkSheet (model, variant = 'top') {
  console.log(model)
  const referenceHtml = model.photo
    ? `<div class="reference-box"><img class="reference-image" src="${escapeHtml(model.photo)}" alt="Foto de referencia"></div>`
    : `
      <div class="small muted">Espacio para dibujo o detalle del cliente</div>
      <div class="sketch-guide"></div>
    `

  return `
    <div class="sheet order-copy-${escapeHtml(variant)}">
      <table class="head">
        <tr>
          <td class="logo-box">
            <img src="${escapeHtml(model.logo)}" alt="Logo">
            <div class="small">
              Calidad y garantia<br>
              Oro 18 Klts<br>
              Plata 925 decimos
            </div>
          </td>
          <td class="center">
            <div class="small">${escapeHtml(model.fechaTrabajo.hoy)}</div>
            <div style="height:6px"></div>
            <div class="brand title">${escapeHtml(model.company.nombre)}</div>
            <div class="sub">
              ${escapeHtml(model.company.direccion)}<br>
              CEL. ${escapeHtml(model.company.cel)} TELF. ${escapeHtml(model.company.telefono)}<br>
              ${escapeHtml(model.company.sucursal)} - Bolivia
            </div>
            <div class="brand subtitle">ORDEN DE TRABAJO</div>
          </td>
          <td class="right" style="width:174px">
            <table style="width:100%">
              <tr>
                <td class="right middle" style="width:110px">
                  <div class="badge"><b>Nro: ${escapeHtml(model.numero)}</b></div>
                  <div class="badge"><b>Bs.</b> ${escapeHtml(model.costoTotal)}</div>
                </td>
                <td class="right" style="padding-left:4px">
                  <img class="fallback-image" src="${escapeHtml(model.fallbackRings)}" alt="Rings">
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <table class="grid" style="padding-top: 8px">
        <tr>
          <td class="cell customer-box" style="width:54%">
            <span class="label">El Senor:</span>
            <div class="large-name center">${escapeHtml(String(model.cliente).toUpperCase())}</div>
          </td>
          <td class="cell sketch-box" rowspan="2" style="width:46%">
            <span class="label">Grafico / Referencia:</span>
            ${referenceHtml}
          </td>
        </tr>
        <tr>
          <td class="cell job-box" style="width:54%">
            <span class="label">Trabajo de Joya:</span>
            <div class="large">${escapeHtml(model.detalle)}</div>
          </td>
        </tr>
      </table>

      <table class="grid">
        <tr>
          <td class="cell" style="width:33.33%">
            <span class="label">Costo Total</span>
            <div class="center large bold">${escapeHtml(model.costoTotal)}</div>
          </td>
          <td class="cell" style="width:33.33%">
            <span class="label">A cuenta</span>
            <div class="center large bold">${escapeHtml(model.adelanto)}</div>
          </td>
          <td class="cell" style="width:33.33%">
            <span class="label">Saldo</span>
            <div class="center large bold">${escapeHtml(model.saldo)}</div>
          </td>
        </tr>
      </table>

      <table class="grid">
        <tr>
          <td class="cell" style="width:40%">
            <span class="label">Fecha de Entrega:</span>
            <div class="center large bold">${escapeHtml(model.entrega)}</div>
          </td>
          <td class="cell observaciones-box" style="width:60%">
            <span class="label">Telefono:</span>
            <div class="center large bold">${escapeHtml(model.celular)}</div>
          </td>
        </tr>
      </table>

      <div class="cell mt-6">
        <span class="label">NOTA</span>
        <div class="small note-text">${escapeHtml(model.nota)}</div>
      </div>

      <div class="dot"></div>
    </div>
  `
}

function renderWarrantySheet (model) {
  return `
    <div class="sheet">
      <table class="head">
        <tr>
          <td style="width:82px">
            <img src="${escapeHtml(model.logo)}" alt="Logo" style="max-width:58px;max-height:58px;object-fit:contain;">
          </td>
          <td class="center">
            <div class="brand bold medium">${escapeHtml(model.company.nombre)}</div>
            <div class="small">${escapeHtml(model.company.direccion)}</div>
            <div class="small">Cel: ${escapeHtml(model.company.cel)} - ${escapeHtml(model.company.sucursal)}</div>
            <div class="brand title" style="margin-top:6px">GARANTIA</div>
            <div class="small muted">Cobertura por defectos de fabricacion segun condiciones indicadas</div>
          </td>
          <td class="right" style="width:138px">
            <div class="badge">
              <b>Bs.</b> ${escapeHtml(model.garantia.precioOro)}<br>
              <span class="small muted">${escapeHtml(model.garantia.fecha)}</span>
            </div>
            <div class="badge">Codigo: ${escapeHtml(model.garantia.codigo)}</div>
            <img class="fallback-image" src="${escapeHtml(model.fallbackRings)}" alt="Rings">
          </td>
        </tr>
      </table>

      <table class="grid">
        <tr>
          <td class="cell" style="width:55%">
            <span class="label">Cliente</span>
            <div class="medium">${escapeHtml(String(model.garantia.cliente).toUpperCase())}</div>
          </td>
          <td class="cell" style="width:45%">
            <span class="label">Fecha</span>
            <div class="medium">
              Dia <span class="date-box">${escapeHtml(model.garantia.dia)}</span>
              Mes <span class="date-box">${escapeHtml(model.garantia.mes)}</span>
              Ano <span class="date-box">${escapeHtml(model.garantia.ano)}</span>
            </div>
          </td>
        </tr>
      </table>

      <div class="cell mt-6">
        <span class="label">Detalle de la pieza / trabajo</span>
        <div class="medium">${escapeHtml(model.garantia.detalle)}</div>
        <div class="small muted mt-6">
          <b>Tipo:</b> ${escapeHtml(model.garantia.tipo)}
          &nbsp;&nbsp;|&nbsp;&nbsp;
          <b>Periodo:</b> ${escapeHtml(model.garantia.periodo)}
        </div>
      </div>

      <div class="info-pills">
        <div class="item">Mantenimiento sin costo: ${escapeHtml(model.garantia.mantenimientoMeses)} meses</div>
        <div class="item">Sucursal: ${escapeHtml(model.company.sucursal)}</div>
      </div>

      <div class="cell mt-6">
        <span class="label">Condiciones de Garantia</span>
        <div class="small justify">
          La garantia cubre <b>defectos de fabricacion</b> del metal y soldaduras durante el periodo indicado.
          No cubre golpes, rayones, deformaciones por uso, exposicion a quimicos, humedad o temperaturas extremas,
          perdida de piedras por impacto ni intervenciones de terceros. Es indispensable presentar este documento
          para hacer valida la garantia.
        </div>
        <div class="center small mt-6">Gracias por su preferencia</div>
      </div>

      <div class="dot"></div>
      <table class="signature-table">
        <tr>
          <td>
            <div class="signature-line"></div>
            <div>Firma Cliente</div>
          </td>
          <td>
            <div class="signature-line"></div>
            <div>Firma y sello</div>
          </td>
        </tr>
      </table>
    </div>
  `
}

async function fetchOrder (axiosInstance, orderId) {
  const { data } = await axiosInstance.get(`ordenes/${orderId}`)
  return data
}

async function fetchGoldPrice (axiosInstance) {
  try {
    const { data } = await axiosInstance.get('cogs/2')
    return Number(data?.value || data?.valor || data || 0)
  } catch {
    return 0
  }
}

function waitForPrintAssets (iframe) {
  const images = Array.from(iframe?.contentDocument?.images || [])
  if (!images.length) return Promise.resolve()

  return Promise.all(images.map(img => {
    if (img.complete) return Promise.resolve()
    return new Promise(resolve => {
      img.onload = () => resolve()
      img.onerror = () => resolve()
    })
  }))
}

function printHtml (html) {
  const root = document.createElement('div')
  root.className = 'print-root'
  root.innerHTML = html
  const printer = new Printd()

  return new Promise((resolve) => {
    printer.print(root, [DIRECT_PRINT_STYLES], [], async ({ iframe, launchPrint }) => {
      await waitForPrintAssets(iframe)
      setTimeout(() => {
        launchPrint()
        resolve()
      }, 120)
    })
  })
}

export async function printOrdenTrabajoDirecto (axiosInstance, orderId, orderData = null) {
  const [orden, precioOro] = await Promise.all([
    orderData?.cliente?.cellphone ? Promise.resolve(orderData) : fetchOrder(axiosInstance, orderId),
    fetchGoldPrice(axiosInstance)
  ])

  const model = buildOrderPrintModel(orden, precioOro, axiosInstance)
  return printHtml(`
    <div class="order-double-sheet">
      ${renderOrderWorkSheet(model, 'top')}
      <div class="half-separator"></div>
      ${renderOrderWorkSheet(model, 'bottom')}
    </div>
  `)
}

export async function printGarantiaDirecta (axiosInstance, orderId, orderData = null) {
  const [orden, precioOro] = await Promise.all([
    orderData?.cliente?.cellphone ? Promise.resolve(orderData) : fetchOrder(axiosInstance, orderId),
    fetchGoldPrice(axiosInstance)
  ])

  const model = buildOrderPrintModel(orden, precioOro, axiosInstance)
  return printHtml(renderWarrantySheet(model))
}
