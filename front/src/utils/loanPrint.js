import moment from 'moment'
import Printd from 'printd'

const DIRECT_PRINT_STYLES = `
  @page { size: letter portrait; margin: 10mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 12px; }
  .sheet { border: 2px solid #991b1b; border-radius: 14px; padding: 10px 12px; }
  .box { border: 1.4px solid #991b1b; border-radius: 12px; padding: 8px 10px; }
  .grid { width: 100%; border-collapse: separate; border-spacing: 6px; }
  .center { text-align: center; }
  .right { text-align: right; }
  .title { font-size: 17px; font-weight: 800; letter-spacing: .2px; }
  .sm { font-size: 11px; }
  .xs { font-size: 10px; }
  .md { font-size: 12px; }
  .label { display: inline-block; font-size: 10px; color: #991b1b; font-weight: 700; margin-bottom: 3px; }
  .muted { color: #666; }
  .badge {
    display: inline-block;
    border: 1.5px solid #991b1b;
    border-radius: 12px;
    padding: 4px 10px;
    font-size: 11px;
    font-weight: 700;
  }
  .sign-line { border-top: 1px solid #111; width: 78%; margin: 20px auto 4px; }
  .sep { height: 6px; }
  .mono { font-family: Consolas, "Courier New", monospace; }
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

async function fetchPrestamo (axiosInstance, prestamoId) {
  const { data } = await axiosInstance.get(`prestamos/${prestamoId}`)
  return data
}

async function fetchPrestamoPagos (axiosInstance, prestamoId) {
  const { data } = await axiosInstance.get(`prestamos/${prestamoId}/pagos`)
  return Array.isArray(data) ? data : []
}

async function fetchTipoCambio (axiosInstance) {
  try {
    const { data } = await axiosInstance.get('cogs/4')
    return Number(data?.value || data?.valor || data || 6.96) || 6.96
  } catch {
    return 6.96
  }
}

function printHtml (html) {
  const root = document.createElement('div')
  root.innerHTML = html
  const printer = new Printd()

  return new Promise((resolve) => {
    printer.print(root, [DIRECT_PRINT_STYLES], [], ({ launchPrint }) => {
      setTimeout(() => {
        launchPrint()
        resolve()
      }, 80)
    })
  })
}

function buildPrestamoModel (prestamo, tipoCambio) {
  const capital = Number(prestamo?.valor_prestado || 0)
  const interes = Number(prestamo?.interes || 0)
  const almacen = Number(prestamo?.almacen || 0)
  const cargoMensual = capital * (interes + almacen) / 100
  const valorBienes = Number(prestamo?.valor_total || 0)
  const pesoTotal = Number(prestamo?.peso || 0)
  const merma = Number(prestamo?.merma || 0)
  const pesoOro = Number(prestamo?.peso_neto || (pesoTotal - merma))
  const precioCompraOro = Number(prestamo?.precio_compra_oro || 0)
  const valorVenta = precioCompraOro > 0 ? pesoOro * precioCompraOro : valorBienes
  const vencimientoBase = prestamo?.fecha_limite ? moment(prestamo.fecha_limite) : moment(prestamo?.fecha_creacion || new Date())

  return {
    numero: prestamo?.numero || '—',
    cliente: prestamo?.cliente?.name || '—',
    ci: prestamo?.cliente?.ci || '—',
    celular: prestamo?.celular || prestamo?.cliente?.cellphone || '—',
    lugar: 'Oruro',
    fechaCreacion: prestamo?.fecha_creacion ? moment(prestamo.fecha_creacion).format('DD/MM/YYYY') : '—',
    fechaCambio: prestamo?.fecha_creacion ? moment(prestamo.fecha_creacion).format('D [de] MMMM [de] YYYY') : moment().format('D [de] MMMM [de] YYYY'),
    vencimiento: vencimientoBase.add(1, 'month').format('DD/MM/YYYY'),
    monedaLarga: 'Bolivianos',
    monedaCorta: 'Bs',
    valorVentaBs: money(valorVenta),
    capitalBs: money(capital),
    valorBienesUsd: money(valorBienes / tipoCambio),
    capitalUsd: money(capital / tipoCambio),
    cargoMensualUsd: money(cargoMensual / tipoCambio),
    cargoMensualBs: money(cargoMensual),
    interesMensual: interes.toFixed(2).replace(/\.00$/, ''),
    almacenMensual: almacen.toFixed(2).replace(/\.00$/, ''),
    interesMonto30: money(capital * interes / 100),
    almacenMonto30: money(capital * almacen / 100),
    plazoDias: 30,
    detalle: prestamo?.detalle || '—',
    pesoTotal: money(pesoTotal),
    merma: money(merma),
    pesoOro: money(pesoOro),
    agencia: 'JOYERIA ROSARIO',
    direccion: 'Adolfo Mier entre Potosi y pagador (Lado palace Hotel)',
    usuario: String(prestamo?.user?.username || prestamo?.user?.name || 'USUARIO').toUpperCase(),
    tipoCambio: money(tipoCambio),
    montoPrestadoBs: money(capital),
    montoPrestadoUsd: money(capital / tipoCambio),
    referencia: prestamo?.numero || `PR-${prestamo?.id || ''}`,
    docSerie: 'PR',
    docNro: String(prestamo?.id || '').padStart(8, '0')
  }
}

function renderPrestamoContrato (model) {
  return `
    <div class="" style="padding-top:55px;">
      <table style="width:100%; border-collapse:collapse;">
        <tr>
          <td style="width:82px; vertical-align:top;"></td>
          <td class="center">
            <br><br>
            <div class="sm">Oruro - Bolivia</div>
            <div class="sm">Cel: 73800584</div>
            <div class="md" style="margin-top:6px; font-weight:700;">PRESTAMO POR 30 DIAS</div>
          </td>
          <td class="right" style="width:150px; vertical-align:top;">
            <br><br>
            <div class="badge">Nro: ${escapeHtml(model.numero)}</div>
          </td>
        </tr>
      </table>

      <table class="grid" style="margin-top:8px;">
        <tr>
          <td class="box" style="width:42%;">
            <div class="label">Cliente</div>
            <div class="md" style="font-weight:700;">${escapeHtml(model.cliente)}</div>
            <div class="sm">CI: ${escapeHtml(model.ci)}</div>
            <div class="sm">Cel: ${escapeHtml(model.celular)}</div>
          </td>
          <td class="box" style="width:18%;">
            <div class="label">Lugar</div>
            <div class="md">${escapeHtml(model.lugar)}</div>
          </td>
          <td class="box" style="width:20%;">
            <div class="label">Fecha</div>
            <div class="md">${escapeHtml(model.fechaCreacion)}</div>
          </td>
          <td class="box" style="width:20%;">
            <div class="label">Vencimiento</div>
            <div class="md">${escapeHtml(model.vencimiento)}</div>
          </td>
        </tr>
      </table>

      <table class="grid">
        <tr>
          <td class="box" style="width:25%;">
            <div class="label">Moneda</div>
            <div class="md">${escapeHtml(model.monedaLarga)}</div>
          </td>
          <td class="box" style="width:25%;">
            <div class="label">Valor de venta</div>
            <div class="md">${escapeHtml(model.valorVentaBs)} ${escapeHtml(model.monedaCorta)}</div>
          </td>
          <td class="box" style="width:25%;">
            <div class="label">Capital solicitado</div>
            <div class="md">${escapeHtml(model.capitalBs)} ${escapeHtml(model.monedaCorta)}</div>
          </td>
          <td class="box" style="width:25%;">
            <div class="label">Cargo mensual</div>
            <div class="md">${escapeHtml(model.cargoMensualBs)} ${escapeHtml(model.monedaCorta)}</div>
          </td>
        </tr>
      </table>

      <table class="grid">
        <tr>
          <td class="box" style="width:33%;">
            <div class="label">Interes</div>
            <div class="md">${escapeHtml(model.interesMensual)} %</div>
<!--            <div class="xs muted">30 dias: ${escapeHtml(model.interesMonto30)} ${escapeHtml(model.monedaCorta)}</div>-->
          </td>
          <td class="box" style="width:33%;">
            <div class="label">Almacen</div>
            <div class="md">${escapeHtml(model.almacenMensual)} %</div>
<!--            <div class="xs muted">30 dias: ${escapeHtml(model.almacenMonto30)} ${escapeHtml(model.monedaCorta)}</div>-->
          </td>
          <td class="box" style="width:34%;">
            <div class="label">Plazo</div>
            <div class="md">${escapeHtml(model.plazoDias)} dias</div>
          </td>
        </tr>
      </table>

      <div class="box" style="margin-top:6px;">
        <div class="label">Detalle de joyas</div>
        <div class="md">${escapeHtml(model.detalle)}</div>
      </div>

      <table class="grid" style="margin-top:6px;">
        <tr>
          <td class="box" style="width:33%;">
            <div class="label">Peso total</div>
            <div class="md">${escapeHtml(model.pesoTotal)} gr</div>
          </td>
          <td class="box" style="width:33%;">
            <div class="label">Peso merma/piedras</div>
            <div class="md">${escapeHtml(model.merma)} gr</div>
          </td>
          <td class="box" style="width:34%;">
            <div class="label">Peso en oro</div>
            <div class="md">${escapeHtml(model.pesoOro)} gr</div>
          </td>
        </tr>
      </table>

      <div class="xs muted" style="margin-top:8px;">
        El cliente declara la veracidad de la informacion proporcionada y el origen licito de los bienes dejados en prenda.
        P.B.: peso bruto.
      </div>

      <table style="width:100%; margin-top:45px;">
        <tr>
          <td style="width:50%;">
            <div class="sign-line"></div>
            <div class="xs center">Firma del cliente</div>
            <div class="xs " style="padding-left: 250px;">
            Nombre: <br>
            CI: <br>
</div>
          </td>
<!--          <td style="width:50%;">-->
<!--            <div class="sign-line"></div>-->
<!--            <div class="xs center">Firma joyeria</div>-->
<!--          </td>-->
        </tr>
      </table>
    </div>
  `
}

function renderCambioMoneda (model) {
  return `
    <div class="sheet" style="border-color:#333;">
      <div class="title center" style="margin-bottom:8px;">COMPROBANTE DE CAMBIO DE MONEDA</div>
      <table class="grid">
        <tr>
          <td class="box">
            <div class="label">Agencia</div>
            <div>${escapeHtml(model.agencia)}</div>
          </td>
          <td class="box" style="width:35%">
            <div class="label">Fecha</div>
            <div>${escapeHtml(model.fechaCambio)}</div>
          </td>
        </tr>
        <tr>
          <td class="box">
            <div class="label">Direccion</div>
            <div>${escapeHtml(model.direccion)}</div>
          </td>
          <td class="box">
            <div class="label">Usuario</div>
            <div style="font-weight:700;">${escapeHtml(model.usuario)}</div>
          </td>
        </tr>
        <tr>
          <td class="box" colspan="2">
            <div class="label">Cliente</div>
            <div style="font-weight:700;">${escapeHtml(model.cliente)}</div>
          </td>
        </tr>
      </table>

      <div class="sep"></div>

      <div class="box">
        <div class="label">TIPO CAMBIO OFICIAL</div>
        <div class="muted">Tipo de cambio aplicado: <span class="mono">${escapeHtml(model.tipoCambio)} Bs/$us</span></div>
      </div>

      <table class="grid">
        <tr>
          <td class="box">
            <div class="label">Peso Total (g)</div>
            <div style="font-weight:700;">${escapeHtml(model.pesoTotal)} g</div>
          </td>
          <td class="box">
            <div class="label">Merma (g)</div>
            <div style="font-weight:700;">${escapeHtml(model.merma)} g</div>
          </td>
          <td class="box">
            <div class="label">Peso en Oro (g)</div>
            <div style="font-weight:700;">${escapeHtml(model.pesoOro)} g</div>
          </td>
        </tr>
        <tr>
          <td class="box">
            <div class="label">Monto Prestado ($us)</div>
            <div style="font-weight:700;">${escapeHtml(model.montoPrestadoUsd)} $us</div>
          </td>
          <td class="box" colspan="2">
            <div class="label">Monto Bolivianos (Bs)</div>
            <div style="font-weight:700;">${escapeHtml(model.montoPrestadoBs)} Bs</div>
          </td>
        </tr>
        <tr>
          <td class="box">
            <div class="label">Interes</div>
            <div style="font-weight:700;">${escapeHtml(model.cargoMensualUsd)} $us</div>
          </td>
          <td class="box" colspan="2">
            <div class="label">Interes</div>
            <div style="font-weight:700;">${escapeHtml(model.cargoMensualBs)} Bs</div>
          </td>
        </tr>
      </table>

      <table class="grid">
        <tr>
          <td class="box" style="width:60%">
            <div class="label">Concepto</div>
            <div>Cambio Dolares</div>
            <div class="muted">Cambio Dolares (asociado a prestamo ${escapeHtml(model.referencia)})</div>
          </td>
          <td class="box" style="width:40%">
            <div class="label">Doc. Nro.</div>
            <div class="mono">${escapeHtml(model.docSerie)} ${escapeHtml(model.docNro)}</div>
          </td>
        </tr>
      </table>

      <div class="box">
        <div class="label">Referencia de Prestamo</div>
        <div class="mono" style="font-weight:700;">${escapeHtml(model.referencia)}</div>
      </div>

      <table style="width:100%; margin-top:24px;">
        <tr>
          <td style="text-align:center; width:100%;" colspan="2">
            <br><br><br>
            <div style="border-top:1px solid #333; width:75%; margin:0 auto 4px;"></div>
            <div class="muted">Firma del Cliente</div>
          </td>
        </tr>
      </table>
    </div>
  `
}

function buildPagoModel (prestamo, pago) {
  const clienteNombre = String(prestamo?.cliente?.name || '—').toUpperCase()
  const peso = Number(prestamo?.peso || 0).toFixed(0)
  const monto = Number(pago?.monto || 0).toFixed(0)
  const fechaCancelado = prestamo?.fecha_limite
    ? moment(prestamo.fecha_limite).format('D/M/YYYY')
    : '—'
  const fechaVencimiento = prestamo?.fecha_cancelacion
    ? moment(prestamo.fecha_cancelacion).format('D/M/YYYY')
    : '—'
  const emitido = moment().format('DD/MM/YYYY HH:mm')

  return {
    empresa: 'Joyeria Rosario',
    direccion: 'Adolfo Mier entre Potosi y Pagador',
    ciudadPais: 'Oruro - Bolivia',
    celular: '73800584',
    pagoId: pago?.id || '',
    clienteNombre,
    peso,
    monto,
    fechaCancelado,
    fechaVencimiento,
    usuario: pago?.user?.name || '',
    emitido
  }
}

function buildPrestamoPagosModel (prestamo, pagos) {
  const pagosNormalizados = (pagos || []).map((pago) => ({
    id: pago?.id || '',
    fecha: pago?.fecha ? moment(pago.fecha).format('DD/MM/YYYY') : '—',
    tipo: pago?.tipo_pago || '—',
    monto: Number(pago?.monto || 0),
    metodo: pago?.metodo || '—',
    usuario: pago?.user?.name || '—',
    estado: pago?.estado || '—'
  }))

  return {
    empresa: 'Joyeria Rosario',
    direccion: 'Adolfo Mier entre Potosi y Pagador',
    ciudadPais: 'Oruro - Bolivia',
    celular: '73800584',
    numero: prestamo?.numero || `PR-${prestamo?.id || ''}`,
    cliente: prestamo?.cliente?.name || '—',
    fechaCreacion: prestamo?.fecha_creacion ? moment(prestamo.fecha_creacion).format('DD/MM/YYYY') : '—',
    mesCancelado: prestamo?.fecha_limite ? moment(prestamo.fecha_limite).format('DD/MM/YYYY') : '—',
    mesVencimiento: prestamo?.fecha_cancelacion ? moment(prestamo.fecha_cancelacion).format('DD/MM/YYYY') : '—',
    capital: Number(prestamo?.total_deuda || 0),
    // Interes mensual actual sobre el capital vigente (no el interes acumulado que debe)
    interes: Number(prestamo?.total_deuda || 0) * (Number(prestamo?.interes || 0) + Number(prestamo?.almacen || 0)) / 100,
    pagos: pagosNormalizados
  }
}

export async function printPagoPrestamoDirecto (prestamo, pago) {
  const model = buildPagoModel(prestamo, pago)
  const emitidoPor = model.usuario ? ` por ${escapeHtml(model.usuario)}` : ''

  return printHtml(`
    <div class="sheet">
      <table style="width:100%; border-collapse:collapse;">
        <tr>
          <td style="width:72px; vertical-align:top;"></td>
          <td class="center">
            <div class="title" style="color:#991b1b;">${escapeHtml(model.empresa)}</div>
            <div class="sm">${escapeHtml(model.direccion)}</div>
            <div class="sm">${escapeHtml(model.ciudadPais)}</div>
            <div class="sm">Cel: ${escapeHtml(model.celular)}</div>
            <div class="md" style="margin-top:4px; font-weight:700;">COMPROBANTE DE PAGO</div>
          </td>
          <td class="right" style="width:120px; vertical-align:top;">
            <div class="badge">Pago #${escapeHtml(model.pagoId)}</div>
          </td>
        </tr>
      </table>

      <div style="border:1.5px solid #6aa84f; border-radius:10px; padding:10px 12px; margin-top:8px;">
        <div class="label center" style="display:block; margin-bottom:8px;">DETALLE DEL PAGO</div>
        <table style="width:100%; border-collapse:collapse;">
          <tr>
            <td style="width:42%; padding:5px 0; font-size:12px; font-weight:700; color:#444;">Nombre:</td>
            <td style="padding:5px 0; font-size:13px; font-weight:700; color:#111;">${escapeHtml(model.clienteNombre)}</td>
          </tr>
          <tr>
            <td style="padding:5px 0; font-size:12px; font-weight:700; color:#444;">Peso:</td>
            <td style="padding:5px 0; font-size:13px; font-weight:700; color:#111;">${escapeHtml(model.peso)} GR</td>
          </tr>
          <tr>
            <td style="padding:5px 0; font-size:12px; font-weight:700; color:#444;">Monto:</td>
            <td style="padding:5px 0; font-size:13px; font-weight:700; color:#111;">${escapeHtml(model.monto)} Bs</td>
          </tr>
        </table>

        <div style="border-top:1px dashed #d9d9d9; margin:8px 0;"></div>

        <table style="width:100%; border-collapse:collapse;">
          <tr>
            <td style="width:42%; padding:5px 0; font-size:12px; font-weight:700; color:#444;">Mes cancelado:</td>
            <td style="padding:5px 0; font-size:13px; font-weight:700; color:#111;">${escapeHtml(model.fechaCancelado)}</td>
          </tr>
          <tr>
            <td style="padding:5px 0; font-size:12px; font-weight:700; color:#444;">Mes vencimiento:</td>
            <td style="padding:5px 0; font-size:13px; font-weight:700; color:#111;">${escapeHtml(model.fechaVencimiento)}</td>
          </tr>
        </table>
      </div>

      <div class="xs muted center" style="margin-top:8px;">
        Comprobante emitido el ${escapeHtml(model.emitido)}${emitidoPor}
      </div>
    </div>
  `)
}

export async function printDetallePagosPrestamoDirecto (axiosInstance, prestamoId, prestamoData = null) {
  const [prestamo, pagos] = await Promise.all([
    prestamoData?.cliente ? Promise.resolve(prestamoData) : fetchPrestamo(axiosInstance, prestamoId),
    fetchPrestamoPagos(axiosInstance, prestamoId)
  ])

  const model = buildPrestamoPagosModel(prestamo, pagos)
  const rows = model.pagos.map(pago => `
    <tr>
      <td style="padding:7px 8px; border-bottom:1px solid #ddd;">${escapeHtml(String(pago.id))}</td>
      <td style="padding:7px 8px; border-bottom:1px solid #ddd;">${escapeHtml(pago.fecha)}</td>
      <td style="padding:7px 8px; border-bottom:1px solid #ddd;">${escapeHtml(pago.tipo)}</td>
      <td style="padding:7px 8px; border-bottom:1px solid #ddd;" class="right">${escapeHtml(money(pago.monto))} Bs</td>
      <td style="padding:7px 8px; border-bottom:1px solid #ddd;">${escapeHtml(pago.metodo)}</td>
      <td style="padding:7px 8px; border-bottom:1px solid #ddd;">${escapeHtml(pago.usuario)}</td>
      <td style="padding:7px 8px; border-bottom:1px solid #ddd;">${escapeHtml(pago.estado)}</td>
    </tr>
  `).join('')

  return printHtml(`
    <div class="sheet" style="border-color:#1f2937;">
      <div class="center">
        <div class="title" style="color:#111827;">DETALLE DE PAGOS DEL PRESTAMO</div>
        <div class="sm">${escapeHtml(model.empresa)} · ${escapeHtml(model.direccion)}</div>
        <div class="sm">${escapeHtml(model.ciudadPais)} · Cel: ${escapeHtml(model.celular)}</div>
      </div>

      <table class="grid" style="margin-top:8px;">
        <tr>
          <td class="box" style="width:34%;">
            <div class="label">Prestamo</div>
            <div class="md" style="font-weight:700;">${escapeHtml(model.numero)}</div>
          </td>
          <td class="box" style="width:33%;">
            <div class="label">Cliente</div>
            <div class="md" style="font-weight:700;">${escapeHtml(model.cliente)}</div>
          </td>
          <td class="box" style="width:33%;">
            <div class="label">Fecha de creacion</div>
            <div class="md">${escapeHtml(model.fechaCreacion)}</div>
          </td>
        </tr>
      </table>

      <table class="grid" style="margin-top:8px;">
        <tr>
          <td class="box center" style="width:50%; border-width:2px;">
            <div class="label">Capital</div>
            <div style="font-size:18px; font-weight:800;">${escapeHtml(money(model.capital))} Bs</div>
          </td>
          <td class="box center" style="width:50%; border-width:2px;">
            <div class="label">Interes</div>
            <div style="font-size:18px; font-weight:800;">${escapeHtml(money(model.interes))} Bs</div>
          </td>
        </tr>
      </table>

      <div class="box" style="margin-top:8px;">
        <table style="width:100%; border-collapse:collapse;">
          <thead>
            <tr style="background:#f3f4f6;">
              <th style="text-align:left; padding:8px;">#</th>
              <th style="text-align:left; padding:8px;">Fecha</th>
              <th style="text-align:left; padding:8px;">Tipo</th>
              <th style="text-align:right; padding:8px;">Monto</th>
              <th style="text-align:left; padding:8px;">Metodo</th>
              <th style="text-align:left; padding:8px;">Usuario</th>
              <th style="text-align:left; padding:8px;">Estado</th>
            </tr>
          </thead>
          <tbody>
            ${rows || `
              <tr>
                <td colspan="7" style="padding:12px; text-align:center; color:#666;">Sin pagos registrados</td>
              </tr>
            `}
          </tbody>
        </table>
      </div>

      <table class="grid" style="margin-top:8px;">
        <tr>
          <td class="box" style="width:50%;">
            <div class="label">Mes cancelado</div>
            <div class="md" style="font-weight:700;">${escapeHtml(model.mesCancelado)}</div>
          </td>
          <td class="box" style="width:50%;">
            <div class="label">Mes vencimiento</div>
            <div class="md" style="font-weight:700;">${escapeHtml(model.mesVencimiento)}</div>
          </td>
        </tr>
      </table>
    </div>
  `)
}

export async function printPrestamoDirecto (axiosInstance, prestamoId, prestamoData = null) {
  const prestamo = prestamoData?.cliente ? prestamoData : await fetchPrestamo(axiosInstance, prestamoId)
  const tipoCambio = Number(prestamo?.cambio_dolar) || await fetchTipoCambio(axiosInstance)
  const model = buildPrestamoModel(prestamo, tipoCambio)
  return printHtml(renderPrestamoContrato(model))
}

export async function printCambioMonedaDirecto (axiosInstance, prestamoId, prestamoData = null) {
  const prestamo = prestamoData?.cliente ? prestamoData : await fetchPrestamo(axiosInstance, prestamoId)
  const tipoCambio = Number(prestamo?.cambio_dolar) || await fetchTipoCambio(axiosInstance)
  const model = buildPrestamoModel(prestamo, tipoCambio)
  return printHtml(renderCambioMoneda(model))
}
