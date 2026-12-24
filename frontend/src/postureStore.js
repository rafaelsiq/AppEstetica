import { collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "./firebase";

const path = (uid, clientId, name) => collection(db, "users", uid, "anamneses", clientId, name);

// Inclui no lote a análise e suas fotos. Cada foto é um documento, pelo limite de 1 MB do Firestore.
export function addPostureToBatch(batch, { uid, clientId, draft, origin, checkpointId = "", existing = null }) {
  const assessments = path(uid, clientId, "posturalAssessments");
  const photos = path(uid, clientId, "posturalPhotos");
  const ref = existing ? doc(assessments, existing.id) : doc(assessments);
  const views = {};
  Object.entries(draft.views).forEach(([viewId, view]) => {
    let photoId = view.photoId || "";
    if (!photoId || view.changedPhoto) {
      const photoRef = photoId ? doc(photos, photoId) : doc(photos);
      photoId = photoRef.id;
      batch.set(photoRef, { assessmentId: ref.id, view: viewId, imageDataUrl: view.imageDataUrl });
    }
    views[viewId] = { photoId, aspect: view.aspect, points: view.points };
  });
  Object.entries(existing?.views || {}).forEach(([viewId, view]) => {
    if (!views[viewId]) {
      batch.delete(doc(photos, view.photoId));
    }
  });
  const data = {
    date: draft.date,
    origin: existing?.origin || origin,
    checkpointId: existing ? existing.checkpointId || "" : checkpointId,
    views,
    findings: draft.findings,
    observations: draft.observations.trim(),
    schemaVersion: 1,
    updatedAt: serverTimestamp()
  };
  if (existing) {
    batch.update(ref, data);
  } else {
    batch.set(ref, { ...data, createdAt: serverTimestamp() });
  }
}

export function removePostureFromBatch(batch, { uid, clientId, assessment }) {
  Object.values(assessment.views || {}).forEach((view) => {
    batch.delete(doc(path(uid, clientId, "posturalPhotos"), view.photoId));
  });
  batch.delete(doc(path(uid, clientId, "posturalAssessments"), assessment.id));
}

export async function savePosture(options) {
  const batch = writeBatch(db);
  addPostureToBatch(batch, options);
  await batch.commit();
}

export async function deletePosture(options) {
  const batch = writeBatch(db);
  removePostureFromBatch(batch, options);
  await batch.commit();
}
