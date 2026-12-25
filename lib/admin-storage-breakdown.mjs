const siteData = 'site-assets/data/';

export function storageCategory(key, coursePaths, studyTypes) {
  if (key.startsWith(siteData)) {
    const path = coursePaths.get(key.slice(siteData.length));
    if (!path) return 'unlistedCourse';
    if (/\/microscope\//i.test(path)) return 'microscope';
    if (/\.(?:glb|gltf|obj|stl)(?:\.gz)?$/i.test(path)) return 'models';
    if (/\.(?:png|jpe?g|webp|gif|avif|svg)$/i.test(path)) return 'figures';
    if (/\.(?:mp3|m4a|wav|ogg|mp4|webm)$/i.test(path)) return 'recordings';
    if (/\.(?:pdf|pptx?|docx?|txt)$/i.test(path)) return 'documents';
    return 'courseData';
  }
  if (key.startsWith('study-assets-v1/')) {
    const type = studyTypes.get(key.slice('study-assets-v1/'.length)) || '';
    if (type.startsWith('model/')) return 'models';
    if (type.startsWith('image/')) return 'figures';
    if (/^application\/(?:pdf$|vnd\.ms-powerpoint$|vnd\.openxmlformats-officedocument\.)/.test(type)) return 'documents';
    return 'studyAssets';
  }
  if (key.startsWith('publisher-media-v1/')) return 'publisherMedia';
  if (key.startsWith('publisher-packs/')) return 'publisherPacks';
  if (key.startsWith('bite-videos/')) return 'biteVideos';
  if (key.startsWith('materials/')) return 'uploads';
  if (key.startsWith('admin/shared/') || key.startsWith('shared-anki/')) return 'shared';
  if (key.startsWith('progress/')) return 'progress';
  return 'other';
}

export function summarizeStorage(objects, assets = [], studyAssets = []) {
  const paths = new Map(assets.map(asset => [asset.sha, asset.path]));
  const studyTypes = new Map(studyAssets.map(asset => [asset.sha, asset.type]));
  const groups = new Map();
  let bytes = 0, files = 0;
  for (const object of objects) {
    const category = storageCategory(object.key, paths, studyTypes);
    if (!groups.has(category)) groups.set(category, { category, bytes: 0, files: 0 });
    const group = groups.get(category);
    group.bytes += object.size;
    group.files++;
    bytes += object.size;
    files++;
  }
  return { bytes, files, categories: [...groups.values()].sort((a, b) => b.bytes - a.bytes || a.category.localeCompare(b.category)) };
}

export async function listStorage(bucket, prefix = '') {
  const objects = [];
  let cursor;
  try {
    for (let pageNumber = 0; pageNumber < 20; pageNumber++) {
      const page = await bucket.list({ ...(prefix ? { prefix } : {}), limit: 1000, ...(cursor ? { cursor } : {}) });
      for (const { key, size } of page.objects || []) objects.push({ key, size });
      if (!page.truncated) return { objects, complete: true };
      if (!page.cursor || page.cursor === cursor) break;
      cursor = page.cursor;
    }
  } catch { return { objects, complete: false }; }
  return { objects, complete: false };
}
