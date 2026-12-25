const categories = {
  microscope: ['Microscope scans', '#7762e7'],
  documents: ['Course documents', '#347de2'],
  studyAssets: ['Legacy study assets', '#21a893'],
  figures: ['Course figures', '#e97493'],
  recordings: ['Recordings', '#ec9d38'],
  biteVideos: ['Bite-sized videos', '#d9534a'],
  courseData: ['Booklets, exams & lesson data', '#57adc3'],
  models: ['3D models', '#a76ace'],
  unlistedCourse: ['Unlisted course files', '#8d98ad'],
  publisherMedia: ['Publisher media', '#7bb84c'],
  publisherPacks: ['App & course bundles', '#b09653'],
  uploads: ['Personal uploads', '#d166c5'],
  shared: ['Shared resources', '#56a367'],
  progress: ['Progress snapshots', '#236e83'],
  other: ['Other storage', '#a1a8b3'],
};

export function storageSize(bytes) {
  const units = ['B', 'kB', 'MB', 'GB', 'TB'];
  const scale = bytes > 0 ? Math.min(units.length - 1, Math.floor(Math.log10(bytes) / 3)) : 0;
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(bytes / 1000 ** scale) + ' ' + units[scale];
}

export function storageChart(storage, environment, doc = document) {
  const node = (tag, text, className) => {
    const el = doc.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const chart = node('section', undefined, 'acc-card acc-storage-chart');
  chart.append(node('h4', 'Cloud storage'));
  if (!storage || (!storage.complete && !storage.files)) {
    chart.append(node('p', 'Cloud storage could not be measured.'));
    return chart;
  }
  const heading = node('div', undefined, 'acc-storage-total');
  heading.append(node('strong', (storage.complete ? '' : 'At least ') + storageSize(storage.bytes)),
    node('span', environment === 'production' ? 'Production R2 bucket' : environment === 'staging' ? 'Staging R2 bucket' : 'This environment’s R2 bucket'));
  chart.append(heading);
  const rows = storage.categories.filter(row => row.bytes > 0);
  if (!rows.length) {
    chart.append(node('p', 'This bucket has no stored data.'));
    return chart;
  }
  const bar = node('div', undefined, 'acc-storage-bar');
  bar.setAttribute('aria-hidden', 'true');
  const legend = node('ul', undefined, 'acc-storage-legend');
  for (const row of rows) {
    const [label, color] = categories[row.category] || categories.other;
    const segment = node('span');
    segment.style.flexGrow = String(row.bytes);
    segment.style.backgroundColor = color;
    segment.title = label + ' · ' + storageSize(row.bytes);
    bar.append(segment);
    const item = node('li');
    const marker = node('i');
    marker.setAttribute('aria-hidden', 'true');
    marker.style.backgroundColor = color;
    item.append(marker, node('span', label), node('strong', storageSize(row.bytes)));
    legend.append(item);
  }
  chart.append(bar, legend);
  if (!storage.complete) chart.append(node('p', 'The listing ended early. Amounts shown are minimums.', 'acc-storage-note'));
  return chart;
}
