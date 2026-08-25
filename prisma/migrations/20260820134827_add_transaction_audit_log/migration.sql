-- CreateTable
CREATE TABLE `TransactionAuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `transactionId` VARCHAR(191) NOT NULL,
    `actorId` VARCHAR(191) NOT NULL,
    `action` ENUM('created', 'approved', 'rejected') NOT NULL,
    `previousStatus` ENUM('pending', 'approved', 'rejected') NULL,
    `newStatus` ENUM('pending', 'approved', 'rejected') NULL,
    `reason` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `TransactionAuditLog_transactionId_idx`(`transactionId`),
    INDEX `TransactionAuditLog_actorId_idx`(`actorId`),
    INDEX `TransactionAuditLog_action_idx`(`action`),
    INDEX `TransactionAuditLog_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `TransactionAuditLog` ADD CONSTRAINT `TransactionAuditLog_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `Transaction`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TransactionAuditLog` ADD CONSTRAINT `TransactionAuditLog_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
