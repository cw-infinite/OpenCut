import { useState } from 'react';
import type { MediaView } from '../../shared/api';

export const fileName = (path: string) => path.split(/[\\/]/).pop() ?? path;

export function useSortedMedia(source: MediaView[], search: string) {
  const [sort, setSort] = useState('import');
  const views = source.filter(view => fileName(view.asset.path).toLowerCase().includes(search.toLowerCase()));
  if (sort !== 'import') views.sort((a, b) => {
    const name = fileName(a.asset.path).localeCompare(fileName(b.asset.path), undefined, { numeric: true, sensitivity: 'base' });
    if (sort === 'name') return name;
    if (sort === 'name-desc') return -name;
    if (!a.createdAt || !b.createdAt) return Number(Boolean(b.createdAt)) - Number(Boolean(a.createdAt)) || name;
    return (sort === 'newest' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt) || name;
  });
  const control = <select aria-label="Sort media sources" value={sort} onChange={event => setSort(event.target.value)}>
    <option value="import">Import order</option><option value="name">Name (A–Z)</option><option value="name-desc">Name (Z–A)</option>
    <option value="newest">Created (newest first)</option><option value="oldest">Created (oldest first)</option>
  </select>;
  return { views, control };
}
