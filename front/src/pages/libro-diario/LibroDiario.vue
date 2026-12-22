<template>
  <q-page class="q-pa-sm bg-grey-2">
    <q-card flat bordered>
      <q-card-section class="row items-center q-col-gutter-sm">
        <div class="col-12 col-md-2">
          <q-input type="date" v-model="fecha" label="Fecha" dense outlined />
        </div>

        <div class="col-12 col-md-2">
          <q-select
            v-model="usuario"
            :options="usuarios.map(u => u.username)"
            label="Usuario"
            dense
            outlined
            clearable
            v-if="isAdmin"
          />
        </div>

        <div class="col-12 col-md-2">
          <q-select
            v-model="metodo"
            :options="['EFECTIVO', 'QR']"
            label="Metodo pago"
            dense
            outlined
            clearable
          />
        </div>

        <div class="col-12 col-md-6 flex items-center justify-end q-gutter-sm">
          <q-toggle v-model="ocultarAnulados" label="Ocultar anulados" dense color="negative" />

          <q-btn style="width: 150px" size="12px" dense color="grey" icon="refresh" label="Actualizar" no-caps :loading="loading" @click="fetchDiario" />
          <q-btn style="width: 170px" size="12px" dense color="positive" icon="add_circle" label="Registrar ingreso" no-caps @click="openIngresoDialog" />
          <q-btn style="width: 170px" size="12px" dense color="negative" icon="remove_circle" label="Registrar egreso" no-caps @click="openEgresoDialog" />
        </div>
      </q-card-section>

      <q-separator />

      <q-card-section class="row q-col-gutter-sm">
        <div v-if="isAdmin" class="col-12 col-md-3">
          <div class="text-caption text-grey-7">{{ isUserFiltered ? 'NETO DEL USUARIO' : 'TOTAL CAJA (neto)' }}</div>
          <div class="text-h6">{{ currency(totalCaja) }}</div>
        </div>

        <div v-if="isAdmin" class="col-12 col-md-3 bg-green text-white">
          <div class="text-caption text-white">{{ isUserFiltered ? 'TOTAL INGRESOS DEL USUARIO' : 'TOTAL INGRESOS (incluye caja)' }}</div>
          <div class="text-h6">{{ currency(totalIngresos) }}</div>
        </div>

        <div v-if="isAdmin" class="col-12 col-md-3 bg-red text-white">
          <div class="text-caption text-white">TOTAL EGRESOS</div>
          <div class="text-h6">{{ currency(totalEgresos) }}</div>
        </div>

        <div class="col-12 flex items-center justify-end" :class="{ 'col-md-3': isAdmin }">
          <q-btn dense outline no-caps icon="visibility" label="Ver detalle" @click="openDetalle('ingresos', 'EFECTIVO')" />
        </div>
      </q-card-section>

      <q-separator />

      <q-card-section>
        <div class="row q-col-gutter-md">
          <div class="col-12 col-md-6">
            <div class="row items-center q-mb-xs">
              <div class="col text-subtitle1 text-weight-bold">Ingresos</div>
              <div v-if="isAdmin" class="col-auto text-weight-medium">{{ currency(totalIngresos) }}</div>
            </div>

            <q-markup-table flat bordered dense class="diario-table">
              <thead>
              <tr class="bg-green-2">
                <th class="text-left diario-col-hora">Hora</th>
                <th class="text-left diario-col-descripcion">Descripcion</th>
                <th class="text-right diario-col-monto">Monto (Bs.)</th>
                <th class="text-left diario-col-metodo">Metodo</th>
                <th class="text-left diario-col-fuente">Fuente</th>
                <th class="text-left diario-col-estado">Estado</th>
                <th class="text-right" v-if="isAdmin">Acciones</th>
              </tr>
              </thead>

              <tbody>
              <tr v-if="isAdmin && !isUserFiltered">
                <td class="text-left">-</td>
                <td class="text-left">
                  <div>Caja inicial del dia</div>
                  <div class="text-caption text-grey-7">Usuario: -</div>
                </td>
                <td class="text-right">{{ openingAmount > 0 ? currency(openingAmount) : '-' }}</td>
                <td class="text-left">EFECTIVO</td>
                <td class="text-left">CAJA</td>
                <td class="text-left">
                  <q-chip dense color="blue-6" text-color="white">Fijo</q-chip>
                </td>
                <td v-if="isAdmin"></td>
              </tr>

              <tr v-for="it in ingresosActivos" :key="`in-${it.key}`">
                <td class="text-left">{{ it.hora }}</td>
                <td class="text-left diario-col-descripcion">
                  <div class="diario-descripcion diario-descripcion--main">
                    {{ splitDescripcion(it.descripcion).titulo }}
                  </div>
                  <div
                    v-if="splitDescripcion(it.descripcion).cliente"
                    class="text-caption text-grey-8 diario-descripcion diario-descripcion--cliente"
                  >
                    {{ splitDescripcion(it.descripcion).cliente }}
                  </div>
                  <div class="text-caption text-grey-7 diario-meta">Usuario: {{ it.usuario || 'N/A' }}</div>
                </td>
                <td class="text-right diario-col-monto">
                  <span class="diario-monto">{{ currency(it.monto) }}</span>
                </td>
                <td class="text-left diario-col-metodo">{{ it.metodo || '-' }}</td>
                <td class="text-left diario-col-fuente">{{ it.fuente }}</td>
                <td class="text-left diario-col-estado">
                  <q-chip v-if="it.anulado" dense color="red-6" text-color="white">Anulado</q-chip>
                  <q-chip v-else dense :color="it.estado === 'Activo' ? 'green-6' : 'grey-6'" text-color="white">
                    {{ it.estado }}
                  </q-chip>
                </td>

                <td class="text-right" v-if="isAdmin">
                  <q-btn
                    v-if="canToggleIngresoMetodo(it)"
                    dense flat color="primary" icon="swap_horiz"
                    :label="it.metodo === 'QR' ? 'Cambiar a EFECTIVO' : 'Cambiar a QR'"
                    no-caps size="10px"
                    @click="toggleMetodoItemIngreso(it)"
                  />
                  <q-btn
                    v-if="it.fuente === 'INGRESO' && it.estado === 'Activo'"
                    dense flat color="negative" icon="block" label="Anular"
                    no-caps size="10px"
                    @click="anularIngreso(it.id)"
                  />
                </td>
              </tr>

              <tr v-if="!ingresosActivos.length">
                <td :colspan="isAdmin ? 7 : 6" class="text-center text-grey">
                  {{ isUserFiltered ? 'Sin ingresos' : 'Sin ingresos (solo caja inicial)' }}
                </td>
              </tr>
              </tbody>
            </q-markup-table>
          </div>

          <div class="col-12 col-md-6">
            <div class="row items-center q-mb-xs">
              <div class="col text-subtitle1 text-weight-bold">Egresos</div>
              <div v-if="isAdmin" class="col-auto text-weight-medium">{{ currency(totalEgresos) }}</div>
            </div>

            <q-markup-table flat bordered dense class="diario-table">
              <thead>
              <tr class="bg-red-2">
                <th class="text-left diario-col-hora">Hora</th>
                <th class="text-left diario-col-descripcion">Descripcion</th>
                <th class="text-right diario-col-monto">Monto (Bs.)</th>
                <th class="text-left diario-col-metodo">Metodo</th>
                <th class="text-left diario-col-fuente">Fuente</th>
                <th class="text-left diario-col-estado">Estado</th>
                <th class="text-right" v-if="isAdmin">Acciones</th>
              </tr>
              </thead>

              <tbody>
              <tr v-for="it in egresosActivos" :key="`eg-${it.key}`">
                <td class="text-left">{{ it.hora }}</td>
                <td class="text-left diario-col-descripcion">
                  <div class="diario-descripcion diario-descripcion--main">{{ splitDescripcion(it.descripcion).titulo }}</div>
                  <div
                    v-if="splitDescripcion(it.descripcion).cliente"
                    class="text-caption text-grey-8 diario-descripcion diario-descripcion--cliente"
                  >
                    {{ splitDescripcion(it.descripcion).cliente }}
                  </div>
                  <div class="text-caption text-grey-7 diario-meta">Usuario: {{ it.usuario || 'N/A' }}</div>
                </td>
                <td class="text-right diario-col-monto">
                  <span class="diario-monto">{{ currency(it.monto) }}</span>
                </td>
                <td class="text-left diario-col-metodo">{{ it.metodo || 'EFECTIVO' }}</td>
                <td class="text-left diario-col-fuente">{{ it.fuente }}</td>
                <td class="text-left diario-col-estado">
                  <q-chip v-if="it.anulado" dense color="red-6" text-color="white">Anulado</q-chip>
                  <q-chip v-else dense :color="it.estado === 'Activo' ? 'green-6' : 'grey-6'" text-color="white">
                    {{ it.estado }}
                  </q-chip>
                </td>

                <td class="text-right" v-if="isAdmin">
                  <template v-if="it.fuente === 'PRESTAMO OTORGADO'">
                    <q-btn
                      v-if="!it.mixto"
                      dense flat color="primary" icon="swap_horiz"
                      :label="it.metodo === 'QR' ? 'Cambiar a EFECTIVO' : 'Cambiar a QR'"
                      no-caps size="10px"
                      @click="toggleMetodoPrestamoOtorgado(it)"
                    />
                    <q-btn
                      dense flat color="secondary" icon="tune" label="Ajustar"
                      no-caps size="10px"
                      @click="openAjustePrestamo(it)"
                    />
                  </template>
                  <q-btn
                    v-if="it.fuente === 'ADICIONAR CAPITAL' && it.estado === 'Activo'"
                    dense flat color="primary" icon="swap_horiz"
                    :label="it.metodo === 'QR' ? 'Cambiar a EFECTIVO' : 'Cambiar a QR'"
                    no-caps size="10px"
                    @click="toggleMetodoPagoPrestamo(it)"
                  />
                  <q-btn
                    v-if="it.fuente === 'EGRESO' && it.estado === 'Activo'"
                    dense flat color="primary" icon="swap_horiz"
                    :label="it.metodo === 'QR' ? 'Cambiar a EFECTIVO' : 'Cambiar a QR'"
                    no-caps size="10px"
                    @click="toggleMetodoEgreso(it)"
                  />
                  <q-btn
                    v-if="it.fuente === 'EGRESO' && it.estado === 'Activo'"
                    dense flat color="negative" icon="block" label="Anular"
                    no-caps size="10px"
                    @click="anularEgreso(it.id)"
                  />
                </td>
              </tr>

              <tr v-if="!egresosActivos.length">
                <td :colspan="isAdmin ? 7 : 6" class="text-center text-grey">
                  Sin egresos
                </td>
              </tr>
              </tbody>
            </q-markup-table>
          </div>
        </div>
      </q-card-section>

      <q-inner-loading :showing="loading">
        <q-spinner size="32px" />
      </q-inner-loading>
    </q-card>

    <q-dialog v-model="dlgIngreso" persistent>
      <q-card style="min-width: 420px;">
        <q-card-section class="text-h6">Registrar ingreso</q-card-section>
        <q-separator />
        <q-card-section class="q-gutter-sm">
          <q-input v-model.number="ingresoForm.monto" type="number" min="0" step="0.01" label="Monto (Bs.)" dense outlined />
          <q-input v-model="ingresoForm.descripcion" label="Descripcion" dense outlined />
          <div class="row q-col-gutter-sm">
            <div class="col"><q-radio v-model="ingresoForm.metodo" val="EFECTIVO" label="EFECTIVO" /></div>
            <div class="col"><q-radio v-model="ingresoForm.metodo" val="QR" label="QR" /></div>
          </div>
        </q-card-section>
        <q-separator />
        <q-card-actions align="right">
          <q-btn flat label="Cancelar" color="grey" v-close-popup />
          <q-btn color="positive" icon="save" label="Guardar" :loading="loadingSave" @click="guardarIngreso" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-dialog v-model="dlgEgreso" persistent>
      <q-card style="min-width: 420px;">
        <q-card-section class="text-h6">Registrar egreso</q-card-section>
        <q-separator />
        <q-card-section class="q-gutter-sm">
          <q-input v-model.number="egresoForm.monto" type="number" min="0" step="0.01" label="Monto (Bs.)" dense outlined />
          <q-input v-model="egresoForm.descripcion" label="Descripcion" dense outlined />
          <div class="row q-col-gutter-sm">
            <div class="col"><q-radio v-model="egresoForm.metodo" val="EFECTIVO" label="EFECTIVO" /></div>
            <div class="col"><q-radio v-model="egresoForm.metodo" val="QR" label="QR" /></div>
          </div>
        </q-card-section>
        <q-separator />
        <q-card-actions align="right">
          <q-btn flat label="Cancelar" color="grey" v-close-popup />
          <q-btn color="negative" icon="save" label="Guardar" :loading="loadingSave" @click="guardarEgreso" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-dialog v-model="dlgAjustePrestamo" persistent>
      <q-card style="width: 420px; max-width: 95vw;">
        <q-card-section>
          <div class="text-h6">Ajustar metodo de entrega</div>
          <div class="text-caption text-grey-7">{{ ajustePrestamo.descripcion }}</div>
        </q-card-section>
        <q-separator />
        <q-card-section class="q-gutter-sm">
          <div class="text-body2">
            Monto entregado: <b>{{ currency(ajustePrestamo.total) }}</b>
          </div>
          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <q-input
                v-model.number="ajustePrestamo.efectivo"
                type="number" min="0" step="0.01"
                label="EFECTIVO (Bs.)" dense outlined
                @update:model-value="onAjusteEfectivo"
              />
            </div>
            <div class="col-6">
              <q-input
                v-model.number="ajustePrestamo.qr"
                type="number" min="0" step="0.01"
                label="QR (Bs.)" dense outlined
                @update:model-value="onAjusteQr"
              />
            </div>
          </div>
          <div class="row q-gutter-xs">
            <q-btn dense outline no-caps size="sm" label="Todo EFECTIVO" @click="setAjuste(ajustePrestamo.total, 0)" />
            <q-btn dense outline no-caps size="sm" label="Todo QR" @click="setAjuste(0, ajustePrestamo.total)" />
          </div>
          <div v-if="!ajusteCuadra" class="text-negative text-caption">
            La suma ({{ currency(ajusteSuma) }}) debe ser igual a {{ currency(ajustePrestamo.total) }}
          </div>
        </q-card-section>
        <q-separator />
        <q-card-actions align="right">
          <q-btn flat label="Cancelar" color="grey" v-close-popup />
          <q-btn color="primary" icon="save" label="Guardar" :disable="!ajusteCuadra" :loading="loadingSave" @click="guardarAjustePrestamo" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-dialog v-model="dlgDetalle">
      <q-card style="min-width: 720px; max-width: 90vw">
        <q-card-section class="row items-center q-col-gutter-sm">
          <div class="col-12 col-md-6">
            <q-btn-toggle
              v-model="detalleContext.tipo"
              spread no-caps toggle-color="primary"
              :options="[
                { label: 'Ingresos', value: 'ingresos' },
                { label: 'Egresos', value: 'egresos' }
              ]"
            />
          </div>
          <div class="col-12 col-md-4">
            <q-btn-toggle
              v-model="detalleContext.metodo"
              spread no-caps toggle-color="primary"
              :options="[
                { label: 'EFECTIVO', value: 'EFECTIVO' },
                { label: 'QR', value: 'QR' }
              ]"
            />
          </div>
          <div class="col-12 col-md-2 flex justify-end">
            <q-btn flat dense icon="close" v-close-popup />
          </div>
        </q-card-section>

        <q-separator />

        <q-card-section>
          <q-markup-table flat bordered dense class="diario-table">
            <thead>
            <tr>
              <th class="text-left">Hora</th>
              <th class="text-right">Monto (Bs.)</th>
              <th class="text-left">Descripcion</th>
              <th class="text-left">Fuente</th>
            </tr>
            </thead>
            <tbody>
            <tr v-for="it in detalleFiltrado" :key="`dt-${it.key}`">
              <td class="text-left">{{ it.hora }}</td>
              <td class="text-right">{{ currency(it.monto) }}</td>
              <td class="text-left">
                <div class="diario-descripcion diario-descripcion--main">{{ splitDescripcion(it.descripcion).titulo }}</div>
                <div
                  v-if="splitDescripcion(it.descripcion).cliente"
                  class="text-caption text-grey-8 diario-descripcion diario-descripcion--cliente"
                >
                  {{ splitDescripcion(it.descripcion).cliente }}
                </div>
                <div class="text-caption text-grey-7">Usuario: {{ it.usuario || 'N/A' }}</div>
              </td>
              <td class="text-left">{{ it.fuente }}</td>
            </tr>
            <tr v-if="!detalleFiltrado.length">
              <td colspan="4" class="text-center text-grey">Sin movimientos</td>
            </tr>
            </tbody>
          </q-markup-table>
        </q-card-section>

        <q-separator v-if="isAdmin" />

        <q-card-section v-if="isAdmin" class="text-right text-weight-medium">
          Total: {{ currency(detalleFiltrado.reduce((s, x) => s + Number(x.monto || 0), 0)) }}
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script>
import moment from 'moment'

export default {
  name: 'LibroDiarioSimple',

  data () {
    return {
      fecha: moment().format('YYYY-MM-DD'),
      usuario: null,
      metodo: 'EFECTIVO',
      usuarios: [],

      openingAmount: 0,
      items_ingresos: [],
      items_egresos: [],

      totalIngresos: 0,
      totalEgresos: 0,
      totalCaja: 0,
      isUserFiltered: false,
      ocultarAnulados: localStorage.getItem('libro_diario_ocultar_anulados') === '1',

      loading: false,
      loadingSave: false,

      dlgIngreso: false,
      ingresoForm: { fecha: '', descripcion: '', metodo: 'EFECTIVO', monto: null },

      dlgEgreso: false,
      egresoForm: { fecha: '', descripcion: '', metodo: 'EFECTIVO', monto: null },

      dlgDetalle: false,
      detalleContext: { tipo: 'ingresos', metodo: 'EFECTIVO' },

      dlgAjustePrestamo: false,
      ajustePrestamo: { id: null, descripcion: '', total: 0, efectivo: 0, qr: 0 }
    }
  },

  computed: {
    isAdmin () {
      return this.$store.user?.role === 'Administrador'
    },

    queryParams () {
      return {
        date: this.fecha,
        usuario: this.usuario || null,
        metodo_pago: this.metodo || null
      }
    },

    ingresosActivos () {
      return (this.items_ingresos || []).filter(x => (x.estado || 'Activo') === 'Activo' && this.pasaFiltroAnulados(x))
    },

    egresosActivos () {
      return (this.items_egresos || []).filter(x => (x.estado || 'Activo') === 'Activo' && this.pasaFiltroAnulados(x))
    },

    ajusteSuma () {
      return this.round2(Number(this.ajustePrestamo.efectivo || 0) + Number(this.ajustePrestamo.qr || 0))
    },

    ajusteCuadra () {
      return Math.abs(this.ajusteSuma - Number(this.ajustePrestamo.total || 0)) <= 0.01 &&
        Number(this.ajustePrestamo.efectivo || 0) >= 0 &&
        Number(this.ajustePrestamo.qr || 0) >= 0
    },

    detalleFiltrado () {
      const base = this.detalleContext.tipo === 'ingresos' ? this.items_ingresos : this.items_egresos
      return (base || []).filter(x =>
        (x.estado || 'Activo') === 'Activo' &&
        this.pasaFiltroAnulados(x) &&
        (x.metodo || 'EFECTIVO') === this.detalleContext.metodo
      )
    }
  },

  watch: {
    fecha () { this.fetchDiario() },
    usuario () { this.fetchDiario() },
    metodo () { this.fetchDiario() },
    ocultarAnulados (val) { localStorage.setItem('libro_diario_ocultar_anulados', val ? '1' : '0') }
  },

  mounted () {
    this.ingresoForm.fecha = this.fecha
    this.egresoForm.fecha = this.fecha
    this.fetchUsuarios()
    this.fetchDiario()
  },

  methods: {
    pasaFiltroAnulados (item) {
      return !(this.ocultarAnulados && item?.anulado)
    },
    currency (n) { return `${Number(n || 0).toFixed(2)} Bs.` },
    splitDescripcion (descripcion) {
      const text = String(descripcion || '').trim()
      const separator = ' - '
      const separatorIndex = text.indexOf(separator)

      if (separatorIndex === -1) {
        return { titulo: text, cliente: '' }
      }

      return {
        titulo: text.slice(0, separatorIndex).trim(),
        cliente: text.slice(separatorIndex + separator.length).trim()
      }
    },

    fetchUsuarios () {
      this.$axios.get('users')
        .then(({ data }) => { this.usuarios = data || [] })
        .catch(() => { this.usuarios = [] })
    },

    fetchDiario () {
      this.loading = true

      this.$axios.get('daily-cash', { params: this.queryParams })
        .then(({ data }) => {
          const opening = Number(data.daily_cash?.opening_amount || 0)
          const suggested = Number(data.suggested_opening_amount || 0)
          const filteredOpening = Number(
            data.filtered_opening_amount ?? (opening > 0 ? opening : suggested)
          )
          this.openingAmount = filteredOpening > 0 ? filteredOpening : 0
          this.isUserFiltered = Boolean(data.is_user_filtered)

          this.items_ingresos = data.items_ingresos || []
          this.items_egresos = data.items_egresos || []

          this.totalIngresos = Number(data.total_ingresos || 0)
          this.totalEgresos = Number(data.total_egresos || 0)
          this.totalCaja = Number(data.total_caja || 0)

          this.ingresoForm.fecha = this.fecha
          this.egresoForm.fecha = this.fecha
        })
        .catch((e) => {
          this.$alert?.error?.(e.response?.data?.message || 'Error al cargar el libro diario')
        })
        .finally(() => {
          this.loading = false
        })
    },

    openIngresoDialog () {
      this.ingresoForm = { fecha: this.fecha, descripcion: '', metodo: 'EFECTIVO', monto: null }
      this.dlgIngreso = true
    },

    guardarIngreso () {
      this.loadingSave = true
      this.$axios.post('ingresos', this.ingresoForm)
        .then(() => {
          this.$alert?.success?.('Ingreso registrado')
          this.dlgIngreso = false
          this.fetchDiario()
        })
        .catch((e) => {
          this.$alert?.error?.(e.response?.data?.message || 'Error al registrar ingreso')
        })
        .finally(() => { this.loadingSave = false })
    },

    openEgresoDialog () {
      this.egresoForm = { fecha: this.fecha, descripcion: '', metodo: 'EFECTIVO', monto: null }
      this.dlgEgreso = true
    },

    guardarEgreso () {
      this.loadingSave = true
      this.$axios.post('egresos', this.egresoForm)
        .then(() => {
          this.$alert?.success?.('Egreso registrado')
          this.dlgEgreso = false
          this.fetchDiario()
        })
        .catch((e) => {
          this.$alert?.error?.(e.response?.data?.message || 'Error al registrar egreso')
        })
        .finally(() => { this.loadingSave = false })
    },

    anularIngreso (id) {
      this.$q.dialog({
        title: 'Confirmar',
        message: 'Seguro que deseas anular este ingreso?',
        cancel: true,
        persistent: true
      }).onOk(() => {
        this.loading = true
        this.$axios.post(`ingresos/${id}/anular`)
          .then(() => {
            this.$alert?.success?.('Ingreso anulado')
            this.fetchDiario()
          })
          .catch((e) => {
            this.$alert?.error?.(e.response?.data?.message || 'No se pudo anular')
          })
          .finally(() => { this.loading = false })
      })
    },

    toggleMetodoIngreso (item) {
      this.loading = true
      this.$axios.post(`ingresos/${item.id}/toggle-metodo`)
        .then(() => {
          this.$alert?.success?.('Metodo actualizado')
          this.fetchDiario()
        })
        .catch((e) => {
          this.$alert?.error?.(e.response?.data?.message || 'No se pudo cambiar el metodo')
        })
        .finally(() => { this.loading = false })
    },

    toggleMetodoPagoOrden (item) {
      this.loading = true
      this.$axios.post(`ordenes/pagos/${item.id}/toggle-metodo`)
        .then(() => {
          this.$alert?.success?.('Metodo actualizado')
          this.fetchDiario()
        })
        .catch((e) => {
          this.$alert?.error?.(e.response?.data?.message || 'No se pudo cambiar el metodo')
        })
        .finally(() => { this.loading = false })
    },

    toggleMetodoPagoPrestamo (item) {
      this.loading = true
      this.$axios.post(`prestamos/pagos/${item.id}/toggle-metodo`)
        .then(() => {
          this.$alert?.success?.('Metodo actualizado')
          this.fetchDiario()
        })
        .catch((e) => {
          this.$alert?.error?.(e.response?.data?.message || 'No se pudo cambiar el metodo')
        })
        .finally(() => { this.loading = false })
    },

    canToggleIngresoMetodo (item) {
      if ((item?.estado || 'Activo') !== 'Activo') return false
      // Adelanto mixto (efectivo + QR): se corrige editando la venta
      if (item?.fuente === 'ORDEN' && item?.mixto) return false
      return item?.fuente === 'INGRESO' ||
        item?.fuente === 'ORDEN' ||
        String(item?.key || '').startsWith('po-') ||
        String(item?.key || '').startsWith('pp-')
    },

    toggleMetodoItemIngreso (item) {
      if (item?.fuente === 'ORDEN') {
        this.toggleMetodoOrden(item)
        return
      }
      if (item?.fuente === 'INGRESO') {
        this.toggleMetodoIngreso(item)
        return
      }
      if (String(item?.key || '').startsWith('po-')) {
        this.toggleMetodoPagoOrden(item)
        return
      }
      if (String(item?.key || '').startsWith('pp-')) {
        this.toggleMetodoPagoPrestamo(item)
      }
    },

    toggleMetodoOrden (item) {
      this.loading = true
      this.$axios.post(`ordenes/${item.id}/toggle-metodo`)
        .then(() => {
          this.$alert?.success?.('Metodo actualizado')
          this.fetchDiario()
        })
        .catch((e) => {
          this.$alert?.error?.(e.response?.data?.message || 'No se pudo cambiar el metodo')
        })
        .finally(() => { this.loading = false })
    },

    round2 (n) { return Math.round(Number(n || 0) * 100) / 100 },

    // Prestamo otorgado: todo a un solo metodo (el contrario al actual)
    toggleMetodoPrestamoOtorgado (item) {
      const total = Number(item.monto_total ?? item.monto ?? 0)
      const aQr = item.metodo !== 'QR'
      this.enviarAjustePrestamo(item.id, aQr ? 0 : total, aQr ? total : 0)
    },

    openAjustePrestamo (item) {
      this.ajustePrestamo = {
        id: item.id,
        descripcion: item.descripcion,
        total: Number(item.monto_total ?? item.monto ?? 0),
        efectivo: Number(item.entrega_efectivo ?? 0),
        qr: Number(item.entrega_qr ?? 0)
      }
      this.dlgAjustePrestamo = true
    },

    // Al escribir en un campo, el otro se completa con el resto
    onAjusteEfectivo (val) {
      const total = Number(this.ajustePrestamo.total || 0)
      this.ajustePrestamo.qr = this.round2(Math.max(0, total - Number(val || 0)))
    },

    onAjusteQr (val) {
      const total = Number(this.ajustePrestamo.total || 0)
      this.ajustePrestamo.efectivo = this.round2(Math.max(0, total - Number(val || 0)))
    },

    setAjuste (efectivo, qr) {
      this.ajustePrestamo.efectivo = this.round2(efectivo)
      this.ajustePrestamo.qr = this.round2(qr)
    },

    guardarAjustePrestamo () {
      if (!this.ajusteCuadra) return
      this.enviarAjustePrestamo(this.ajustePrestamo.id, this.ajustePrestamo.efectivo, this.ajustePrestamo.qr)
    },

    enviarAjustePrestamo (id, efectivo, qr) {
      this.loadingSave = true
      this.loading = true
      this.$axios.post(`prestamos/${id}/metodo-entrega`, {
        entrega_efectivo: this.round2(efectivo),
        entrega_qr: this.round2(qr)
      })
        .then(() => {
          this.$alert?.success?.('Metodo actualizado')
          this.dlgAjustePrestamo = false
          this.fetchDiario()
        })
        .catch((e) => {
          this.$alert?.error?.(e.response?.data?.message || 'No se pudo cambiar el metodo')
        })
        .finally(() => {
          this.loadingSave = false
          this.loading = false
        })
    },

    toggleMetodoEgreso (item) {
      this.loading = true
      this.$axios.post(`egresos/${item.id}/toggle-metodo`)
        .then(() => {
          this.$alert?.success?.('Metodo actualizado')
          this.fetchDiario()
        })
        .catch((e) => {
          this.$alert?.error?.(e.response?.data?.message || 'No se pudo cambiar el metodo')
        })
        .finally(() => { this.loading = false })
    },

    anularEgreso (id) {
      this.$q.dialog({
        title: 'Confirmar',
        message: 'Seguro que deseas anular este egreso?',
        cancel: true,
        persistent: true
      }).onOk(() => {
        this.loading = true
        this.$axios.post(`egresos/${id}/anular`)
          .then(() => {
            this.$alert?.success?.('Egreso anulado')
            this.fetchDiario()
          })
          .catch((e) => {
            this.$alert?.error?.(e.response?.data?.message || 'No se pudo anular')
          })
          .finally(() => { this.loading = false })
      })
    },

    openDetalle (tipo, metodo) {
      this.detalleContext = { tipo, metodo }
      this.dlgDetalle = true
    }
  }
}
</script>

<style scoped>
.diario-table :deep(th),
.diario-table :deep(td) {
  font-size: 12px;
  padding: 4px 6px;
  line-height: 1.15;
}

.diario-col-hora {
  width: 68px;
}

.diario-col-descripcion {
  width: 34%;
  max-width: 260px;
}

.diario-col-monto {
  width: 132px;
  min-width: 132px;
  white-space: nowrap;
}

.diario-col-metodo {
  width: 88px;
}

.diario-col-fuente {
  width: 92px;
}

.diario-col-estado {
  width: 90px;
}

.diario-descripcion {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  word-break: break-word;
  max-width: 100%;
}

.diario-descripcion--main {
  font-size: 12px;
  line-height: 1.28;
}

.diario-descripcion--cliente {
  margin-top: 2px;
  font-size: 11px;
  line-height: 1.3;
}

.diario-meta {
  margin-top: 3px;
  font-size: 10px;
  line-height: 1.25;
}

.diario-monto {
  font-weight: 700;
  color: #0f172a;
}

@media (max-width: 1023px) {
  .diario-col-descripcion {
    width: 28%;
    max-width: 180px;
  }

  .diario-table :deep(th),
  .diario-table :deep(td) {
    font-size: 11px;
    padding: 4px;
  }
}

@media (max-width: 767px) {
  .diario-col-hora {
    width: 56px;
  }

  .diario-col-descripcion {
    width: 24%;
    max-width: 120px;
  }

  .diario-col-monto {
    width: 116px;
    min-width: 116px;
  }

  .diario-col-fuente,
  .diario-col-estado {
    width: 78px;
  }

  .diario-descripcion {
    -webkit-line-clamp: 3;
    line-height: 1.28;
  }

  .diario-monto {
    display: inline-block;
    font-size: 12px;
    font-weight: 800;
  }

  .diario-meta {
    font-size: 10px;
  }

  .diario-descripcion--main {
    font-size: 11px;
  }

  .diario-descripcion--cliente {
    font-size: 10px;
  }
}
</style>
