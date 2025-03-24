/*
  Warnings:

  - You are about to drop the column `uptimeId` on the `DailyIndicators` table. All the data in the column will be lost.
  - You are about to drop the `Uptime` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `machineId` to the `DailyIndicators` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `DailyIndicators` DROP FOREIGN KEY `DailyIndicators_uptimeId_fkey`;

-- DropForeignKey
ALTER TABLE `Uptime` DROP FOREIGN KEY `Uptime_endedBy_fkey`;

-- DropForeignKey
ALTER TABLE `Uptime` DROP FOREIGN KEY `Uptime_machineId_fkey`;

-- DropForeignKey
ALTER TABLE `Uptime` DROP FOREIGN KEY `Uptime_startedBy_fkey`;

-- DropIndex
DROP INDEX `DailyIndicators_uptimeId_fkey` ON `DailyIndicators`;

-- AlterTable
ALTER TABLE `DailyIndicators` DROP COLUMN `uptimeId`,
    ADD COLUMN `machineId` INTEGER NOT NULL;

-- DropTable
DROP TABLE `Uptime`;

-- AddForeignKey
ALTER TABLE `DailyIndicators` ADD CONSTRAINT `DailyIndicators_machineId_fkey` FOREIGN KEY (`machineId`) REFERENCES `Machine`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
