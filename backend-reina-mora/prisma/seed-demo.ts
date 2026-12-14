/**
 * Datos de PRUEBA para desarrollar el frontend (categorías + productos con imágenes de muestra).
 *
 *   npm run db:demo           -> carga / actualiza los datos demo (se puede correr varias veces)
 *   npm run db:demo:limpiar   -> los borra (o desactiva los que ya tengan ventas o pérdidas)
 *
 * Las imágenes son placeholders de picsum.photos: no ocupan espacio en Cloudinary.
 * Se identifican por el slug, así que si renombrás un producto demo desde el panel,
 * la limpieza ya no lo reconoce.
 */
import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { slugify } from '../src/common/utils/slugify.js';
import { mysqlConfigFromUrl } from '../src/prisma/mysql-config.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Falta DATABASE_URL en .env');
const prisma = new PrismaClient({ adapter: new PrismaMariaDb(mysqlConfigFromUrl(url)) });

interface ProductoDemo {
  nombre: string;
  descripcion: string;
  precio: number;
  costo: number | null;
  stock: number;
  destacado?: boolean;
  imagenes: number; // cantidad de imágenes de muestra
}

const CATALOGO: { nombre: string; descripcion: string; productos: ProductoDemo[] }[] = [
  {
    nombre: 'Almohadones y textiles',
    descripcion: 'Almohadones, mantas y caminos de mesa para dar calidez a cada ambiente.',
    productos: [
      { nombre: 'Almohadón de lino natural', descripcion: 'Funda de lino 100% con relleno de vellón siliconado. Medida 45x45 cm.', precio: 18500, costo: 9000, stock: 12, destacado: true, imagenes: 3 },
      { nombre: 'Manta tejida chenille', descripcion: 'Manta tejida a mano en chenille color crudo, ideal para sillón o pie de cama. 130x170 cm.', precio: 42000, costo: 23000, stock: 5, imagenes: 2 },
      { nombre: 'Camino de mesa de yute', descripcion: 'Camino de mesa de yute natural con flecos. 35x180 cm.', precio: 14900, costo: 7200, stock: 2, imagenes: 1 }, // stock bajo
      { nombre: 'Almohadón bordado terracota', descripcion: 'Almohadón con bordado geométrico en tonos terracota. 50x50 cm.', precio: 21000, costo: null, stock: 8, imagenes: 2 }, // sin costo
    ],
  },
  {
    nombre: 'Velas y aromas',
    descripcion: 'Velas de soja y difusores artesanales para perfumar tu casa.',
    productos: [
      { nombre: 'Vela de soja en frasco ámbar', descripcion: 'Vela de cera de soja con mecha de algodón, aroma vainilla y coco. Duración aprox. 40 horas.', precio: 9800, costo: 3500, stock: 25, destacado: true, imagenes: 2 },
      { nombre: 'Difusor de varillas', descripcion: 'Difusor de 250 ml con varillas de ratán. Aroma flores blancas.', precio: 15500, costo: 6000, stock: 10, imagenes: 2 },
      { nombre: 'Set de 3 velas pilar', descripcion: 'Set de tres velas pilar de distintas alturas en color hueso.', precio: 12300, costo: 5100, stock: 0, imagenes: 1 }, // sin stock
    ],
  },
  {
    nombre: 'Cuadros y espejos',
    descripcion: 'Láminas, cuadros y espejos para vestir las paredes.',
    productos: [
      { nombre: 'Cuadro botánico con marco de madera', descripcion: 'Lámina botánica impresa en papel de algodón con marco de pino y vidrio. 40x50 cm.', precio: 27500, costo: 13000, stock: 6, destacado: true, imagenes: 2 },
      { nombre: 'Espejo redondo de ratán', descripcion: 'Espejo de 60 cm de diámetro con marco de ratán tejido a mano.', precio: 56000, costo: 31000, stock: 3, destacado: true, imagenes: 3 },
      { nombre: 'Lámina abstracta en tonos tierra', descripcion: 'Lámina abstracta impresa en alta calidad, sin marco. 30x40 cm.', precio: 8900, costo: 2500, stock: 15, imagenes: 1 },
    ],
  },
  {
    nombre: 'Cerámica y floreros',
    descripcion: 'Piezas de cerámica, floreros y bandejas hechas a mano.',
    productos: [
      { nombre: 'Florero de cerámica blanco', descripcion: 'Florero de cerámica esmaltada en blanco mate. Alto 25 cm.', precio: 16800, costo: 7500, stock: 9, destacado: true, imagenes: 2 },
      { nombre: 'Jarrón de terracota', descripcion: 'Jarrón de terracota natural con textura rústica. Alto 35 cm.', precio: 23400, costo: 11000, stock: 1, imagenes: 2 }, // stock bajo
      { nombre: 'Maceta de cemento con plato', descripcion: 'Maceta de cemento alisado con plato. Diámetro 18 cm.', precio: 11200, costo: 4800, stock: 14, imagenes: 1 },
      { nombre: 'Bandeja de madera y mármol', descripcion: 'Bandeja rectangular de madera de paraíso con detalle de mármol. 40x25 cm.', precio: 31500, costo: 16000, stock: 4, imagenes: 2 },
    ],
  },
];

const imagenUrl = (slug: string, n: number) => `https://picsum.photos/seed/rm-${slug}-${n}/800/800`;
const PREFIJO_PUBLIC_ID = 'demo/'; // marca de imagen demo (no existe en Cloudinary)

async function cargar() {
  let cantidad = 0;
  for (const cat of CATALOGO) {
    const catSlug = slugify(cat.nombre);
    const categoria = await prisma.categoria.upsert({
      where: { slug: catSlug },
      create: { nombre: cat.nombre, slug: catSlug, descripcion: cat.descripcion, imagenUrl: imagenUrl(catSlug, 0), imagenPublicId: `${PREFIJO_PUBLIC_ID}${catSlug}` },
      update: { nombre: cat.nombre, descripcion: cat.descripcion, activa: true },
    });

    for (const p of cat.productos) {
      const slug = slugify(p.nombre);
      const datos = {
        nombre: p.nombre,
        descripcion: p.descripcion,
        precio: p.precio,
        costo: p.costo,
        stock: p.stock,
        destacado: p.destacado ?? false,
        activo: true,
        categoriaId: categoria.id,
      };
      const producto = await prisma.producto.upsert({ where: { slug }, create: { ...datos, slug }, update: datos });

      // Reemplaza solo las imágenes demo; si ya subiste fotos reales a ese producto, no se tocan.
      const reales = await prisma.imagenProducto.count({
        where: { productoId: producto.id, NOT: { publicId: { startsWith: PREFIJO_PUBLIC_ID } } },
      });
      if (reales === 0) {
        await prisma.imagenProducto.deleteMany({ where: { productoId: producto.id } });
        await prisma.imagenProducto.createMany({
          data: Array.from({ length: p.imagenes }, (_, i) => ({
            productoId: producto.id,
            url: imagenUrl(slug, i + 1),
            publicId: `${PREFIJO_PUBLIC_ID}${slug}-${i + 1}`,
            orden: i,
          })),
        });
      }
      cantidad++;
    }
  }
  console.log(`Datos demo cargados: ${CATALOGO.length} categorías y ${cantidad} productos.`);
}

async function limpiar() {
  let borrados = 0;
  let desactivados = 0;
  for (const cat of CATALOGO) {
    for (const p of cat.productos) {
      const producto = await prisma.producto.findUnique({
        where: { slug: slugify(p.nombre) },
        include: { _count: { select: { itemsPedido: true, perdidas: true } } },
      });
      if (!producto) continue;
      if (producto._count.itemsPedido > 0 || producto._count.perdidas > 0) {
        // Tiene ventas o pérdidas: borrarlo rompería el historial, así que se oculta.
        await prisma.producto.update({ where: { id: producto.id }, data: { activo: false } });
        desactivados++;
      } else {
        await prisma.producto.delete({ where: { id: producto.id } }); // imágenes, carritos e historial en cascada
        borrados++;
      }
    }

    const categoria = await prisma.categoria.findUnique({
      where: { slug: slugify(cat.nombre) },
      include: { _count: { select: { productos: true } } },
    });
    if (!categoria) continue;
    if (categoria._count.productos === 0) await prisma.categoria.delete({ where: { id: categoria.id } });
    else await prisma.categoria.update({ where: { id: categoria.id }, data: { activa: false } });
  }
  console.log(`Datos demo eliminados: ${borrados} productos borrados, ${desactivados} desactivados (tenían ventas o pérdidas).`);
}

(process.argv.includes('--limpiar') ? limpiar() : cargar())
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
