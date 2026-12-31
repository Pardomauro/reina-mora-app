import { BadRequestException, Injectable } from '@nestjs/common';
import {
  formatDia,
  formatMes,
  inicioDeSemana,
  inicioDelDia,
  sumarDias,
} from '../common/utils/fechas.js';
import { EstadoPedido, Prisma, TipoPerdida } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  Agrupacion,
  EvolucionQueryDto,
  RangoFechasDto,
  StockBajoQueryDto,
  TopProductosQueryDto,
} from './dto/estadisticas-query.dto.js';

/** Solo estos estados cuentan como venta realizada. */
const ESTADOS_VENTA: EstadoPedido[] = [EstadoPedido.CONFIRMADO, EstadoPedido.ENTREGADO];

/** Máximo de puntos por gráfico, para no devolver series gigantes. */
const MAX_PERIODOS: Record<Agrupacion, number> = { dia: 366, semana: 260, mes: 120 };

const MS_DIA = 86_400_000;
const Decimal = Prisma.Decimal;
const cero = () => new Decimal(0);
const num = (d: Prisma.Decimal | null | undefined) => (d ? d.toDecimalPlaces(2).toNumber() : 0);

interface Rango {
  desde: string;
  hasta: string;
  inicio: Date; // inclusivo
  fin: Date; // exclusivo
}

interface ItemCosto {
  costoUnitario: Prisma.Decimal | null;
  cantidad: number;
}

/** Costo de lo vendido (solo items con costo conocido) y unidades vendidas sin costo cargado. */
function costoDeItems(items: ItemCosto[]) {
  let costo = cero();
  let unidadesSinCosto = 0;
  for (const i of items) {
    if (i.costoUnitario) costo = costo.add(i.costoUnitario.mul(i.cantidad));
    else unidadesSinCosto += i.cantidad;
  }
  return { costo, unidadesSinCosto };
}

/** Variación porcentual con 1 decimal; null si el período anterior fue 0. */
function variacion(actual: number, anterior: number): number | null {
  if (anterior === 0) return null;
  return Math.round(((actual - anterior) / Math.abs(anterior)) * 1000) / 10;
}

const porcentaje = (parte: number, total: number) =>
  total === 0 ? 0 : Math.round((parte / total) * 1000) / 10;

@Injectable()
export class EstadisticasService {
  constructor(private readonly prisma: PrismaService) {}

  // ───────────────────────────── Resumen (tarjetas) ─────────────────────────────

  async resumen(query: RangoFechasDto) {
    const rango = this.resolverRango(query);
    const dias = Math.round((rango.fin.getTime() - rango.inicio.getTime()) / MS_DIA);
    const anterior: Rango = {
      inicio: sumarDias(rango.inicio, -dias),
      fin: rango.inicio,
      desde: formatDia(sumarDias(rango.inicio, -dias)),
      hasta: formatDia(sumarDias(rango.inicio, -1)),
    };

    const [actual, previo, pedidosPendientes] = await Promise.all([
      this.totales(rango),
      this.totales(anterior),
      this.prisma.pedido.count({ where: { estado: EstadoPedido.PENDIENTE } }),
    ]);

    return {
      periodo: { desde: rango.desde, hasta: rango.hasta },
      periodoAnterior: { desde: anterior.desde, hasta: anterior.hasta },
      ...actual,
      pedidosPendientes,
      variacion: {
        ventas: variacion(actual.ventas, previo.ventas),
        cantidadVentas: variacion(actual.cantidadVentas, previo.cantidadVentas),
        gananciaBruta: variacion(actual.gananciaBruta, previo.gananciaBruta),
        perdidas: variacion(actual.perdidas, previo.perdidas),
        resultadoNeto: variacion(actual.resultadoNeto, previo.resultadoNeto),
      },
    };
  }

  private async totales(rango: Rango) {
    const whereVentas = this.whereVentas(rango);
    const [ventasAgg, items, perdidasAgg] = await Promise.all([
      this.prisma.pedido.aggregate({ where: whereVentas, _sum: { total: true, costoEnvio: true }, _count: { _all: true } }),
      this.prisma.itemPedido.findMany({
        where: { pedido: whereVentas },
        select: { costoUnitario: true, cantidad: true },
      }),
      this.prisma.perdida.aggregate({
        where: { fecha: { gte: rango.inicio, lt: rango.fin } },
        _sum: { monto: true },
      }),
    ]);

    // El envío se cobra pero no es venta de productos: se excluye de ventas y ganancia.
    const ventas = (ventasAgg._sum.total ?? cero()).sub(ventasAgg._sum.costoEnvio ?? cero());
    const cantidadVentas = ventasAgg._count._all;
    const { costo, unidadesSinCosto } = costoDeItems(items);
    const perdidas = perdidasAgg._sum.monto ?? cero();
    const gananciaBruta = ventas.sub(costo);

    return {
      ventas: num(ventas),
      cantidadVentas,
      ticketPromedio: cantidadVentas ? num(ventas.div(cantidadVentas)) : 0,
      costoVendido: num(costo),
      /** Si es > 0, la ganancia está sobreestimada: hay productos vendidos sin costo cargado. */
      unidadesSinCosto,
      gananciaBruta: num(gananciaBruta),
      perdidas: num(perdidas),
      resultadoNeto: num(gananciaBruta.sub(perdidas)),
    };
  }

  // ───────────────────────────── Evolución (líneas/barras) ─────────────────────────────

  async evolucion(query: EvolucionQueryDto) {
    const rango = this.resolverRango(query);
    const { agrupacion } = query;
    const claves = this.periodos(rango, agrupacion);
    const claveDe = (d: Date) =>
      agrupacion === 'mes' ? formatMes(d) : agrupacion === 'semana' ? formatDia(inicioDeSemana(d)) : formatDia(d);

    const [pedidos, perdidas] = await Promise.all([
      this.prisma.pedido.findMany({
        where: this.whereVentas(rango),
        select: {
          fechaConfirmacion: true,
          total: true,
          costoEnvio: true,
          items: { select: { costoUnitario: true, cantidad: true } },
        },
      }),
      this.prisma.perdida.findMany({
        where: { fecha: { gte: rango.inicio, lt: rango.fin } },
        select: { fecha: true, monto: true },
      }),
    ]);

    const buckets = new Map(
      claves.map((k) => [k, { ventas: cero(), cantidadVentas: 0, costo: cero(), perdidas: cero() }]),
    );

    for (const p of pedidos) {
      const b = buckets.get(claveDe(p.fechaConfirmacion!));
      if (!b) continue;
      b.ventas = b.ventas.add(p.total.sub(p.costoEnvio)); // sin el envío
      b.cantidadVentas++;
      b.costo = b.costo.add(costoDeItems(p.items).costo);
    }
    for (const p of perdidas) {
      const b = buckets.get(claveDe(p.fecha));
      if (b) b.perdidas = b.perdidas.add(p.monto);
    }

    return {
      periodo: { desde: rango.desde, hasta: rango.hasta },
      agrupacion,
      serie: [...buckets].map(([periodo, b]) => {
        const ganancia = b.ventas.sub(b.costo);
        return {
          periodo,
          ventas: num(b.ventas),
          cantidadVentas: b.cantidadVentas,
          costo: num(b.costo),
          ganancia: num(ganancia),
          perdidas: num(b.perdidas),
          resultadoNeto: num(ganancia.sub(b.perdidas)),
        };
      }),
    };
  }

  /** Todas las claves del rango (incluidas las vacías) para que el gráfico no tenga huecos. */
  private periodos(rango: Rango, agrupacion: Agrupacion): string[] {
    const claves: string[] = [];
    let cursor =
      agrupacion === 'mes'
        ? new Date(rango.inicio.getFullYear(), rango.inicio.getMonth(), 1)
        : agrupacion === 'semana'
          ? inicioDeSemana(rango.inicio)
          : new Date(rango.inicio);

    while (cursor < rango.fin) {
      if (claves.length >= MAX_PERIODOS[agrupacion]) {
        throw new BadRequestException(
          `Rango demasiado amplio para agrupar por ${agrupacion} (máximo ${MAX_PERIODOS[agrupacion]} períodos)`,
        );
      }
      claves.push(agrupacion === 'mes' ? formatMes(cursor) : formatDia(cursor));
      cursor =
        agrupacion === 'mes'
          ? new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
          : sumarDias(cursor, agrupacion === 'semana' ? 7 : 1);
    }
    return claves;
  }

  // ───────────────────────────── Rankings y tortas ─────────────────────────────

  async productosMasVendidos(query: TopProductosQueryDto) {
    const rango = this.resolverRango(query);
    const grupos = await this.prisma.itemPedido.groupBy({
      by: ['productoId'],
      where: { pedido: this.whereVentas(rango) },
      _sum: { cantidad: true, subtotal: true },
      orderBy: [{ _sum: { cantidad: 'desc' } }, { _sum: { subtotal: 'desc' } }],
      take: query.limit,
    });

    const productos = await this.prisma.producto.findMany({
      where: { id: { in: grupos.map((g) => g.productoId) } },
      select: { id: true, nombre: true, slug: true, activo: true },
    });
    const porId = new Map(productos.map((p) => [p.id, p]));

    return {
      periodo: { desde: rango.desde, hasta: rango.hasta },
      productos: grupos.map((g, i) => ({
        posicion: i + 1,
        productoId: g.productoId,
        nombre: porId.get(g.productoId)?.nombre ?? `Producto #${g.productoId}`,
        slug: porId.get(g.productoId)?.slug ?? null,
        activo: porId.get(g.productoId)?.activo ?? false,
        unidades: g._sum.cantidad ?? 0,
        facturacion: num(g._sum.subtotal),
      })),
    };
  }

  async ventasPorCategoria(query: RangoFechasDto) {
    const rango = this.resolverRango(query);
    const grupos = await this.prisma.itemPedido.groupBy({
      by: ['productoId'],
      where: { pedido: this.whereVentas(rango) },
      _sum: { cantidad: true, subtotal: true },
    });

    const productos = await this.prisma.producto.findMany({
      where: { id: { in: grupos.map((g) => g.productoId) } },
      select: { id: true, categoria: { select: { id: true, nombre: true } } },
    });
    const categoriaDe = new Map(productos.map((p) => [p.id, p.categoria]));

    const porCategoria = new Map<number, { nombre: string; unidades: number; facturacion: Prisma.Decimal }>();
    for (const g of grupos) {
      const cat = categoriaDe.get(g.productoId);
      if (!cat) continue;
      const acc = porCategoria.get(cat.id) ?? { nombre: cat.nombre, unidades: 0, facturacion: cero() };
      acc.unidades += g._sum.cantidad ?? 0;
      acc.facturacion = acc.facturacion.add(g._sum.subtotal ?? 0);
      porCategoria.set(cat.id, acc);
    }

    const total = [...porCategoria.values()].reduce((s, c) => s.add(c.facturacion), cero());
    const categorias = [...porCategoria]
      .map(([categoriaId, c]) => ({
        categoriaId,
        nombre: c.nombre,
        unidades: c.unidades,
        facturacion: num(c.facturacion),
        porcentaje: porcentaje(num(c.facturacion), num(total)),
      }))
      .sort((a, b) => b.facturacion - a.facturacion);

    return { periodo: { desde: rango.desde, hasta: rango.hasta }, total: num(total), categorias };
  }

  async perdidasPorTipo(query: RangoFechasDto) {
    const rango = this.resolverRango(query);
    const grupos = await this.prisma.perdida.groupBy({
      by: ['tipo'],
      where: { fecha: { gte: rango.inicio, lt: rango.fin } },
      _sum: { monto: true },
      _count: { _all: true },
    });
    const porTipo = new Map(grupos.map((g) => [g.tipo, g]));
    const total = grupos.reduce((s, g) => s.add(g._sum.monto ?? 0), cero());

    // Siempre los 5 tipos (en 0 si no hubo), para que el gráfico tenga leyenda estable.
    const tipos = Object.values(TipoPerdida)
      .map((tipo) => {
        const monto = num(porTipo.get(tipo)?._sum.monto);
        return {
          tipo,
          cantidad: porTipo.get(tipo)?._count._all ?? 0,
          monto,
          porcentaje: porcentaje(monto, num(total)),
        };
      })
      .sort((a, b) => b.monto - a.monto);

    return { periodo: { desde: rango.desde, hasta: rango.hasta }, total: num(total), tipos };
  }

  /** Productos activos con stock en o por debajo del umbral (alerta de reposición). */
  async stockBajo({ umbral }: StockBajoQueryDto) {
    const productos = await this.prisma.producto.findMany({
      where: { activo: true, stock: { lte: umbral } },
      select: { id: true, nombre: true, slug: true, stock: true, categoria: { select: { nombre: true } } },
      orderBy: [{ stock: 'asc' }, { nombre: 'asc' }],
      take: 100,
    });
    return {
      umbral,
      productos: productos.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        slug: p.slug,
        stock: p.stock,
        categoria: p.categoria.nombre,
      })),
    };
  }

  // ───────────────────────────── Helpers ─────────────────────────────

  private whereVentas(rango: Rango): Prisma.PedidoWhereInput {
    return {
      estado: { in: ESTADOS_VENTA },
      fechaConfirmacion: { gte: rango.inicio, lt: rango.fin },
    };
  }

  /** Por defecto: mes en curso (del 1° hasta hoy), en hora local. */
  private resolverRango({ desde, hasta }: RangoFechasDto): Rango {
    const hoy = new Date();
    const d = desde ?? formatDia(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
    const h = hasta ?? formatDia(hoy);
    const inicio = inicioDelDia(d);
    const fin = sumarDias(inicioDelDia(h), 1);

    if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) {
      throw new BadRequestException('Fecha inválida');
    }
    if (inicio >= fin) throw new BadRequestException('desde no puede ser posterior a hasta');
    return { desde: d, hasta: h, inicio, fin };
  }
}
