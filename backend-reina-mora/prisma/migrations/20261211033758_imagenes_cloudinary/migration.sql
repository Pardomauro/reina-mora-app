/*
  Warnings:

  - Added the required column `public_id` to the `imagenes_producto` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `categorias` ADD COLUMN `imagen_public_id` VARCHAR(255) NULL;

-- AlterTable
ALTER TABLE `imagenes_producto` ADD COLUMN `public_id` VARCHAR(255) NOT NULL;
