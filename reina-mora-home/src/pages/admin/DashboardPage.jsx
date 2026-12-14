import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ChartCard from '../../components/admin/ChartCard'
import DataTable from '../../components/admin/DataTable'
import Notice from '../../components/admin/Notice'
import PageHeader from '../../components/admin/PageHeader'
import PeriodFilter from '../../components/admin/PeriodFilter'
import StatCard from '../../components/admin/StatCard'
import EvolutionChart, { EvolutionLegend } from '../../components/admin/charts/EvolutionChart'
import RankingBars from '../../components/admin/charts/RankingBars'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Input from '../../components/ui/Input'
import TextLink from '../../components/ui/TextLink'
import { useDebounce } from '../../hooks/useDebounce'
import { useFetch } from '../../hooks/useFetch'
import { statsService } from '../../services/statsService'
import {
  PERIOD_PRESETS,
  SERIES,
  autoGrouping,
  daysBetween,
  formatPeriodLabel,
  formatRangeDate,
} from '../../utils/charts'
import { LOSS_TYPES, STATS_GROUPING } from '../../utils/constants'
import { cn } from '../../utils/cn'
import { formatCurrency } from '../../utils/format'

// Límite de períodos por agrupación en /evolucion (README 8)
const MAX_DAYS = { dia: 366, semana: 260 * 7, mes: 120 * 31 }

export default function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const defaults = PERIOD_PRESETS[0].range()
  const desde = searchParams.get('desde') ?? defaults.desde
  const hasta = searchParams.get('hasta') ?? defaults.hasta
  const days = daysBetween(desde, hasta)
  const requestedGrouping = searchParams.get('agrupacion')
  const agrupacion =
    requestedGrouping && days <= (MAX_DAYS[requestedGrouping] ?? 0) ? requestedGrouping : autoGrouping(desde, hasta)
  const range = { desde, hasta }

  const summary = useFetch(({ signal }) => statsService.summary(range, { signal }), [desde, hasta])
  const evolution = useFetch(({ signal }) => statsService.evolution({ ...range, agrupacion }, { signal }), [desde, hasta, agrupacion])
  const top = useFetch(({ signal }) => statsService.topProducts({ ...range, limit: 8 }, { signal }), [desde, hasta])
  const byCategory = useFetch(({ signal }) => statsService.salesByCategory(range, { signal }), [desde, hasta])
  const lossesByType = useFetch(({ signal }) => statsService.lossesByType(range, { signal }), [desde, hasta])

  const setRange = (next) => setSearchParams({ desde: next.desde, hasta: next.hasta })
  const setGrouping = (value) => setSearchParams({ desde, hasta, agrupacion: value })

  const stats = summary.data

  return (
    <>
      <PageHeader
        title="Resumen"
        description={`${formatRangeDate(desde)} – ${formatRangeDate(hasta)}${
          stats?.periodoAnterior
            ? ` · comparado con ${formatRangeDate(stats.periodoAnterior.desde)} – ${formatRangeDate(stats.periodoAnterior.hasta)}`
            : ''
        }`}
      />

      <PeriodFilter desde={desde} hasta={hasta} onChange={setRange} />

      <div className="mt-s30 flex flex-col gap-s12">
        {stats?.pedidosPendientes > 0 && (
          <Notice>
            Tenés {stats.pedidosPendientes} {stats.pedidosPendientes === 1 ? 'pedido pendiente' : 'pedidos pendientes'} de
            confirmar. <TextLink to="/admin/pedidos">Ver pedidos</TextLink>
          </Notice>
        )}
        {stats?.unidadesSinCosto > 0 && (
          <Notice>
            {stats.unidadesSinCosto} {stats.unidadesSinCosto === 1 ? 'unidad vendida no tiene' : 'unidades vendidas no tienen'} costo
            cargado: la ganancia está sobreestimada. <TextLink to="/admin/productos">Cargar costos</TextLink>
          </Notice>
        )}
      </div>

      {/* KPIs */}
      <section className={cn('mt-s36 transition-opacity', summary.loading && stats && 'opacity-50')}>
        {summary.error ? (
          <ErrorMessage error={summary.error} onRetry={summary.reload} />
        ) : !stats ? (
          <div className="h-40 animate-pulse rounded-[var(--radius-card)] bg-bone" aria-label="Cargando" />
        ) : (
          <div className="grid gap-s12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <StatCard
              hero
              label="Resultado neto"
              value={formatCurrency(stats.resultadoNeto)}
              delta={stats.variacion.resultadoNeto}
              hint="Ganancia bruta − pérdidas"
            />
            <div className="grid grid-cols-2 gap-s12">
              <StatCard label="Ventas" value={formatCurrency(stats.ventas)} delta={stats.variacion.ventas} />
              <StatCard label="Cantidad de ventas" value={stats.cantidadVentas} delta={stats.variacion.cantidadVentas} />
              <StatCard
                label="Ganancia bruta"
                value={formatCurrency(stats.gananciaBruta)}
                delta={stats.variacion.gananciaBruta}
                hint={`Costo de lo vendido: ${formatCurrency(stats.costoVendido)}`}
              />
              <StatCard label="Pérdidas" value={formatCurrency(stats.perdidas)} delta={stats.variacion.perdidas} />
            </div>
          </div>
        )}
      </section>

      {/* Evolución */}
      <EvolutionSection evolution={evolution} agrupacion={agrupacion} days={days} onGroupingChange={setGrouping} />

      <div className="mt-s24 grid gap-s24 lg:grid-cols-2">
        <TopProductsCard top={top} />
        <CategoryCard byCategory={byCategory} />
        <LossesCard lossesByType={lossesByType} />
        <LowStockCard />
      </div>
    </>
  )
}

function EvolutionSection({ evolution, agrupacion, days, onGroupingChange }) {
  const serie = evolution.data?.serie ?? []
  const isEmpty = serie.every((point) => !point.ventas && !point.perdidas)
  const shownGrouping = evolution.data?.agrupacion ?? agrupacion

  const columns = [
    { key: 'periodo', header: 'Período', render: (row) => formatPeriodLabel(row.periodo, shownGrouping, { long: true }) },
    { key: 'cantidadVentas', header: 'Ventas (cant.)', align: 'right' },
    { key: 'ventas', header: 'Ventas', align: 'right', render: (row) => formatCurrency(row.ventas) },
    { key: 'costo', header: 'Costo', align: 'right', render: (row) => formatCurrency(row.costo) },
    { key: 'ganancia', header: 'Ganancia', align: 'right', render: (row) => formatCurrency(row.ganancia) },
    { key: 'perdidas', header: 'Pérdidas', align: 'right', render: (row) => formatCurrency(row.perdidas) },
    { key: 'resultadoNeto', header: 'Neto', align: 'right', render: (row) => formatCurrency(row.resultadoNeto) },
  ]

  return (
    <ChartCard
      className="mt-s24"
      title="Evolución"
      subtitle="Ventas, ganancia y pérdidas del período"
      loading={evolution.loading}
      error={evolution.error}
      onRetry={evolution.reload}
      isEmpty={serie.length === 0 || isEmpty}
      emptyText="Sin ventas ni pérdidas en este período."
      legend={<EvolutionLegend />}
      actions={
        <span className="flex gap-s12">
          {STATS_GROUPING.map((option) => {
            const allowed = days <= MAX_DAYS[option.value]
            return (
              <button
                key={option.value}
                type="button"
                disabled={!allowed}
                aria-pressed={agrupacion === option.value}
                onClick={() => onGroupingChange(option.value)}
                className={cn(
                  'cursor-pointer hover:text-mist disabled:cursor-not-allowed disabled:opacity-30',
                  agrupacion === option.value ? 'underline underline-offset-4' : 'text-muted',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </span>
      }
      table={<DataTable columns={columns} rows={serie} rowKey="periodo" minWidth={640} />}
    >
      <EvolutionChart serie={serie} agrupacion={shownGrouping} />
    </ChartCard>
  )
}

function TopProductsCard({ top }) {
  const products = top.data?.productos ?? []
  const rows = products.map((product) => ({
    key: product.productoId,
    label: `${product.nombre}${product.activo ? '' : ' (inactivo)'}`,
    value: product.unidades,
    valueLabel: `${product.unidades} u.`,
    tooltip: `${product.nombre}: ${product.unidades} unidades · ${formatCurrency(product.facturacion)}`,
  }))

  const columns = [
    { key: 'posicion', header: '#', align: 'right' },
    { key: 'nombre', header: 'Producto', render: (row) => <TextLink to={`/admin/productos/${row.productoId}`}>{row.nombre}</TextLink> },
    { key: 'unidades', header: 'Unidades', align: 'right' },
    { key: 'facturacion', header: 'Facturación', align: 'right', render: (row) => formatCurrency(row.facturacion) },
  ]

  return (
    <ChartCard
      title="Más vendidos"
      subtitle="Por unidades vendidas"
      loading={top.loading}
      error={top.error}
      onRetry={top.reload}
      isEmpty={rows.length === 0}
      emptyText="Sin ventas en este período."
      table={<DataTable columns={columns} rows={products} rowKey="productoId" minWidth={420} />}
    >
      <RankingBars rows={rows} color={SERIES.ventas.color} label="Productos más vendidos" />
    </ChartCard>
  )
}

function CategoryCard({ byCategory }) {
  const categories = byCategory.data?.categorias ?? []
  const rows = categories.map((category) => ({
    key: category.categoriaId,
    label: category.nombre,
    value: category.facturacion,
    valueLabel: `${category.porcentaje} %`,
    tooltip: `${category.nombre}: ${formatCurrency(category.facturacion)} · ${category.unidades} unidades`,
  }))

  const columns = [
    { key: 'nombre', header: 'Categoría' },
    { key: 'unidades', header: 'Unidades', align: 'right' },
    { key: 'facturacion', header: 'Facturación', align: 'right', render: (row) => formatCurrency(row.facturacion) },
    { key: 'porcentaje', header: '%', align: 'right', render: (row) => `${row.porcentaje} %` },
  ]

  return (
    <ChartCard
      title="Ventas por categoría"
      subtitle={byCategory.data ? `Total ${formatCurrency(byCategory.data.total)}` : undefined}
      loading={byCategory.loading}
      error={byCategory.error}
      onRetry={byCategory.reload}
      isEmpty={rows.length === 0}
      emptyText="Sin ventas en este período."
      table={<DataTable columns={columns} rows={categories} rowKey="categoriaId" minWidth={420} />}
    >
      <RankingBars rows={rows} color={SERIES.ventas.color} label="Ventas por categoría" />
    </ChartCard>
  )
}

function LossesCard({ lossesByType }) {
  const types = lossesByType.data?.tipos ?? []
  const total = lossesByType.data?.total ?? 0
  const rows = types.map((type) => ({
    key: type.tipo,
    label: LOSS_TYPES[type.tipo]?.label ?? type.tipo,
    value: type.monto,
    valueLabel: formatCurrency(type.monto),
    tooltip: `${LOSS_TYPES[type.tipo]?.label}: ${type.cantidad} ${type.cantidad === 1 ? 'registro' : 'registros'} · ${type.porcentaje} %`,
  }))

  const columns = [
    { key: 'tipo', header: 'Tipo', render: (row) => LOSS_TYPES[row.tipo]?.label ?? row.tipo },
    { key: 'cantidad', header: 'Registros', align: 'right' },
    { key: 'monto', header: 'Monto', align: 'right', render: (row) => formatCurrency(row.monto) },
    { key: 'porcentaje', header: '%', align: 'right', render: (row) => `${row.porcentaje} %` },
  ]

  return (
    <ChartCard
      title="Pérdidas por tipo"
      subtitle={lossesByType.data ? `Total ${formatCurrency(total)}` : undefined}
      loading={lossesByType.loading}
      error={lossesByType.error}
      onRetry={lossesByType.reload}
      isEmpty={total === 0}
      emptyText="Sin pérdidas en este período."
      actions={<TextLink to="/admin/perdidas">Ver pérdidas</TextLink>}
      table={<DataTable columns={columns} rows={types} rowKey="tipo" minWidth={420} />}
    >
      <RankingBars rows={rows} color={SERIES.perdidas.color} label="Pérdidas por tipo" />
    </ChartCard>
  )
}

/** Productos activos con poco stock. No depende del período. */
function LowStockCard() {
  const [threshold, setThreshold] = useState('3')
  const debounced = useDebounce(threshold, 400)
  const valid = /^\d+$/.test(debounced) && Number(debounced) <= 1000
  const umbral = valid ? Number(debounced) : 3

  const lowStock = useFetch(({ signal }) => statsService.lowStock({ umbral }, { signal }), [umbral])
  const products = lowStock.data?.productos ?? []

  const columns = [
    { key: 'nombre', header: 'Producto', render: (row) => <TextLink to={`/admin/productos/${row.id}`}>{row.nombre}</TextLink> },
    { key: 'categoria', header: 'Categoría', render: (row) => <span className="text-muted">{row.categoria}</span> },
    { key: 'stock', header: 'Stock', align: 'right', render: (row) => (row.stock === 0 ? <span className="underline underline-offset-4">0</span> : row.stock) },
  ]

  return (
    <section className="card flex min-w-0 flex-col gap-s18 p-s24">
      <header className="flex flex-wrap items-end justify-between gap-s12">
        <div>
          <h2 className="text-heading-sm">Stock bajo</h2>
          <p className="text-small text-muted">Productos activos para reponer (no depende del período)</p>
        </div>
        <Input
          label="Hasta"
          inputMode="numeric"
          value={threshold}
          onChange={(event) => setThreshold(event.target.value)}
          error={threshold && !/^\d+$/.test(threshold) ? 'Número entero' : undefined}
          className="w-20"
        />
      </header>
      {lowStock.error ? (
        <ErrorMessage error={lowStock.error} onRetry={lowStock.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={products}
          loading={lowStock.loading}
          minWidth={360}
          empty={`Ningún producto activo con ${umbral} unidades o menos.`}
        />
      )}
    </section>
  )
}
