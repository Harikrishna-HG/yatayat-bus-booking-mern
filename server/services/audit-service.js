const AuditLog = require('../models/audit-log-model');

// Records a change made by staff. `details` must not hold passwords or passenger data.
const audit = (req, action, entity, entityId, details = {}) =>
  AuditLog.create({
    actor: req.user._id,
    action,
    entity,
    entityId: String(entityId ?? ''),
    details,
    requestId: req.id,
  });

module.exports = audit;
