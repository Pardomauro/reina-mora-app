-- AlterTable
ALTER TABLE `items_pedido` ADD COLUMN `descuento` INTEGER NULL,
    ADD COLUMN `precio_lista` DECIMAL(10, 2) NULL;

-- AlterTable
ALTER TABLE `productos` ADD COLUMN `descuento` INTEGER NULL,
    ADD COLUMN `descuento_hasta` DATETIME(3) NULL;
