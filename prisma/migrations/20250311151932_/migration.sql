/*
  Warnings:

  - You are about to drop the `userroles` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `userroles` DROP FOREIGN KEY `UserRoles_roleId_fkey`;

-- DropForeignKey
ALTER TABLE `userroles` DROP FOREIGN KEY `UserRoles_userId_fkey`;

-- DropTable
DROP TABLE `userroles`;
