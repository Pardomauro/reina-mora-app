-- DropForeignKey
ALTER TABLE `items_carrito` DROP FOREIGN KEY `items_carrito_carrito_id_fkey`;

-- DropIndex
DROP INDEX `items_carrito_carrito_id_producto_id_key` ON `items_carrito`;

-- AlterTable
ALTER TABLE `items_carrito` ADD COLUMN `color_id` INTEGER NULL;

-- AlterTable
ALTER TABLE `items_pedido` ADD COLUMN `color_id` INTEGER NULL,
    ADD COLUMN `nombre_color` VARCHAR(50) NULL;

-- AlterTable
ALTER TABLE `perdidas` ADD COLUMN `color_id` INTEGER NULL;

-- CreateTable
CREATE TABLE `colores_producto` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `producto_id` INTEGER NOT NULL,
    `nombre` VARCHAR(50) NOT NULL,
    `hex` VARCHAR(7) NULL,
    `stock` INTEGER NOT NULL DEFAULT 0,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `orden` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `colores_producto_producto_id_nombre_key`(`producto_id`, `nombre`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `items_carrito_carrito_id_producto_id_idx` ON `items_carrito`(`carrito_id`, `producto_id`);

-- CreateIndex
CREATE INDEX `items_carrito_color_id_idx` ON `items_carrito`(`color_id`);

-- CreateIndex
CREATE INDEX `items_pedido_color_id_idx` ON `items_pedido`(`color_id`);

-- CreateIndex
CREATE INDEX `perdidas_color_id_idx` ON `perdidas`(`color_id`);

-- AddForeignKey
ALTER TABLE `colores_producto` ADD CONSTRAINT `colores_producto_producto_id_fkey` FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey (se recrea: MySQL exige quitarla para borrar el índice único que usaba)
ALTER TABLE `items_carrito` ADD CONSTRAINT `items_carrito_carrito_id_fkey` FOREIGN KEY (`carrito_id`) REFERENCES `carritos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `items_carrito` ADD CONSTRAINT `items_carrito_color_id_fkey` FOREIGN KEY (`color_id`) REFERENCES `colores_producto`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `items_pedido` ADD CONSTRAINT `items_pedido_color_id_fkey` FOREIGN KEY (`color_id`) REFERENCES `colores_producto`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `perdidas` ADD CONSTRAINT `perdidas_color_id_fkey` FOREIGN KEY (`color_id`) REFERENCES `colores_producto`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
