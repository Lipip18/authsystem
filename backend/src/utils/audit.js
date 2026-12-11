
export const createAuditLog = async (
    tx,
    { userId, action, entity, entityId, details = null }
) => {
    return tx.auditLog.create({
        data: {
            userId,
            action,
            entity,
            entityId,
            details,
        },
    });
};
