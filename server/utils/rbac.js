export function hasProfessorBatchAccess(professor, batchId) {
  if (!professor || !batchId) return false;
  return (professor.batches || []).some((b) => String(b._id || b) === String(batchId));
}

export function requireProfessorBatchAccess(res, professor, batchId) {
  if (!batchId) return true;
  if (!hasProfessorBatchAccess(professor, batchId)) {
    res.status(403).json({ error: 'Access denied: you are not authorized to manage this class.' });
    return false;
  }
  return true;
}

export function requireRecordOwner(res, ownerId, professorId, label = 'record') {
  if (ownerId && String(ownerId) !== String(professorId)) {
    res.status(403).json({ error: `Access denied: you can only modify or delete your own ${label}.` });
    return false;
  }
  return true;
}
