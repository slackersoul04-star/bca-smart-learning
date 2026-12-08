export interface TopicNotebookPhoto {
  id: string;
  topicId: string;
  subjectCode: string;
  unitNumber: number;
  caption: string;
  order: number;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
  blob: Blob;
  createdAt: number;
}

const DB_NAME = 'fwu_bca_notebook_photos_v1';
const DB_VERSION = 1;
const STORE_NAME = 'topic_photos';
const TOPIC_INDEX = 'by_topic';

const MAX_COMPRESSED_WIDTH = 1400;
const JPEG_QUALITY = 0.82;

export function isPhotoNotebookSubjectCode(subjectCode: string): boolean {
  const normalized = subjectCode.toUpperCase().replace(/\s+/g, '');
  return normalized === 'BCAM112' || normalized === 'BCAC114';
}

export function formatPhotoBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function generatePhotoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `photo_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function openPhotoDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Offline photo storage (IndexedDB) is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      let store: IDBObjectStore;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      } else {
        store = request.transaction!.objectStore(STORE_NAME);
      }

      if (!store.indexNames.contains(TOPIC_INDEX)) {
        store.createIndex(TOPIC_INDEX, 'topicId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Unable to open offline photo storage.'));
  });
}

function sortPhotos(photos: TopicNotebookPhoto[]): TopicNotebookPhoto[] {
  return [...photos].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return a.createdAt - b.createdAt;
  });
}

function isSupportedImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(file.name);
}

interface DecodedSource {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, targetWidth: number, targetHeight: number) => void;
  cleanup: () => void;
}

async function decodeImageFile(file: File): Promise<DecodedSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => {
          if (typeof bitmap.close === 'function') bitmap.close();
        },
      };
    } catch {
      // Fallback to HTMLImageElement below for formats where createImageBitmap rejects
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not read image "${file.name}".`));
    };
    img.src = url;
  });
}

export async function compressImageForNotebook(
  file: File,
  maxWidth = MAX_COMPRESSED_WIDTH,
  quality = JPEG_QUALITY
): Promise<{ blob: Blob; width: number; height: number; mimeType: string }> {
  if (!isSupportedImageFile(file)) {
    throw new Error(`"${file.name}" is not a supported image file.`);
  }

  const decoded = await decodeImageFile(file);
  try {
    const srcWidth = Math.max(1, decoded.width);
    const srcHeight = Math.max(1, decoded.height);

    const scale = srcWidth > maxWidth ? maxWidth / srcWidth : 1;
    const targetWidth = Math.max(1, Math.round(srcWidth * scale));
    const targetHeight = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to initialize image compression canvas.');
    }

    // White paper backdrop prevents transparent PNG ink from turning dark in dark mode
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    decoded.draw(ctx, targetWidth, targetHeight);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error(`Failed to compress "${file.name}".`));
        },
        'image/jpeg',
        quality
      );
    });

    return {
      blob,
      width: targetWidth,
      height: targetHeight,
      mimeType: 'image/jpeg',
    };
  } finally {
    decoded.cleanup();
  }
}

export async function getTopicPhotos(topicId: string): Promise<TopicNotebookPhoto[]> {
  const db = await openPhotoDatabase();
  try {
    return await new Promise<TopicNotebookPhoto[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index(TOPIC_INDEX);
      const request = index.getAll(IDBKeyRange.only(topicId));

      request.onsuccess = () => {
        const items = (request.result as TopicNotebookPhoto[]) || [];
        resolve(sortPhotos(items));
      };
      request.onerror = () =>
        reject(request.error ?? new Error('Failed to load saved notebook photos.'));
    });
  } finally {
    db.close();
  }
}

async function putPhotoRecord(record: TopicNotebookPhoto): Promise<void> {
  const db = await openPhotoDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.put(record);
      request.onerror = () =>
        reject(request.error ?? new Error('Failed to save notebook photo offline.'));
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Offline photo save transaction failed.'));
    });
  } finally {
    db.close();
  }
}

export interface AddTopicPhotosParams {
  topicId: string;
  subjectCode: string;
  unitNumber: number;
  files: FileList | File[];
  onProgress?: (completed: number, total: number) => void;
}

export interface AddTopicPhotosResult {
  added: TopicNotebookPhoto[];
  failedFiles: string[];
}

export async function addTopicPhotos({
  topicId,
  subjectCode,
  unitNumber,
  files,
  onProgress,
}: AddTopicPhotosParams): Promise<AddTopicPhotosResult> {
  const fileArray = Array.from(files);
  if (fileArray.length === 0) {
    return { added: [], failedFiles: [] };
  }

  const existing = await getTopicPhotos(topicId);
  let nextOrder =
    existing.length > 0
      ? Math.max(...existing.map((item) => item.order)) + 1
      : 0;

  const added: TopicNotebookPhoto[] = [];
  const failedFiles: string[] = [];

  for (let i = 0; i < fileArray.length; i++) {
    const file = fileArray[i];
    try {
      const compressed = await compressImageForNotebook(file);
      const record: TopicNotebookPhoto = {
        id: generatePhotoId(),
        topicId,
        subjectCode: subjectCode.toUpperCase().replace(/\s+/g, ''),
        unitNumber,
        caption: '',
        order: nextOrder,
        width: compressed.width,
        height: compressed.height,
        sizeBytes: compressed.blob.size,
        mimeType: compressed.mimeType,
        blob: compressed.blob,
        createdAt: Date.now() + i,
      };
      await putPhotoRecord(record);
      added.push(record);
      nextOrder += 1;
    } catch {
      failedFiles.push(file.name);
    } finally {
      onProgress?.(i + 1, fileArray.length);
    }
  }

  return { added, failedFiles };
}

export async function updateTopicPhotoCaption(
  photoId: string,
  caption: string
): Promise<void> {
  const db = await openPhotoDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(photoId);

      getReq.onsuccess = () => {
        const record = getReq.result as TopicNotebookPhoto | undefined;
        if (!record) {
          resolve();
          return;
        }
        record.caption = caption.trim();
        store.put(record);
      };
      getReq.onerror = () =>
        reject(getReq.error ?? new Error('Failed to update photo caption.'));
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Caption update transaction failed.'));
    });
  } finally {
    db.close();
  }
}

export async function reorderTopicPhotos(
  topicId: string,
  orderedPhotoIds: string[]
): Promise<TopicNotebookPhoto[]> {
  const db = await openPhotoDatabase();
  try {
    const updated = await new Promise<TopicNotebookPhoto[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index(TOPIC_INDEX);
      const request = index.getAll(IDBKeyRange.only(topicId));

      const orderLookup = new Map<string, number>();
      orderedPhotoIds.forEach((id, idx) => orderLookup.set(id, idx));

      let resultList: TopicNotebookPhoto[] = [];

      request.onsuccess = () => {
        const items = (request.result as TopicNotebookPhoto[]) || [];
        let fallbackOrder = orderedPhotoIds.length;
        resultList = items.map((item) => {
          const nextOrd = orderLookup.has(item.id)
            ? orderLookup.get(item.id)!
            : fallbackOrder++;
          const nextItem: TopicNotebookPhoto = { ...item, order: nextOrd };
          store.put(nextItem);
          return nextItem;
        });
      };

      request.onerror = () =>
        reject(request.error ?? new Error('Failed to reorder notebook photos.'));
      tx.oncomplete = () => resolve(sortPhotos(resultList));
      tx.onerror = () =>
        reject(tx.error ?? new Error('Photo reorder transaction failed.'));
    });

    return updated;
  } finally {
    db.close();
  }
}

export async function deleteTopicPhoto(photoId: string): Promise<void> {
  const db = await openPhotoDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.delete(photoId);
      request.onerror = () =>
        reject(request.error ?? new Error('Failed to delete notebook photo.'));
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Delete photo transaction failed.'));
    });
  } finally {
    db.close();
  }
}
