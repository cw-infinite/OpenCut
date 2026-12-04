import { useEffect, useState } from 'react';
import { useSortedMedia } from './mediaSort';
import { Film, Plus, Search, UploadCloud } from 'lucide-react';
import { useEditor } from '../state/editor';
import { useProjects } from '../state/projects';
import { fileName, Waveform } from './MediaBrowser';

export function EditorMediaPanel({ onSpeech }: { onSpeech(): void }): JSX.Element {
  const source = useProjects();
  const [search, setSearch] = useState('');
  const { views, control } = useSortedMedia(source.views, search);
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    const clear = () => setDragging(false);
    window.addEventListener('dragend', clear); window.addEventListener('drop', clear);
    return () => { window.removeEventListener('dragend', clear); window.removeEventListener('drop', clear); };
  }, []);
  const importMedia = async (files?: File[]) => {
    const before = useProjects.getState();
    const projectId = useEditor.getState().project?.id;
    if (!projectId || before.project?.id !== projectId || before.busy || (files && !files.length)) return;
    await before.import(files);
    const imported = useProjects.getState().project;
    // Keep the live edit and its undo history, including edits made during import.
    useEditor.setState(current => current.project?.id === projectId && imported?.id === projectId && imported !== before.project
      ? { project: { ...current.project, media: { ...current.project.media, ...imported.media } } }
      : {});
  };
  return <section className={'editor-library' + (dragging ? ' file-drop-active' : '')} aria-label="Timeline media panel"
    onDragOver={event => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault(); event.stopPropagation();
      event.dataTransfer.dropEffect = source.busy ? 'none' : 'copy';
      setDragging(!source.busy);
    }}
    onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
    onDrop={event => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault(); event.stopPropagation(); setDragging(false);
      void importMedia(Array.from(event.dataTransfer.files));
    }}>
    <div className="panel-heading"><h2>Media</h2><Film size={15}/></div>
    <button className="import-button" disabled={source.busy} onClick={() => void importMedia()}><UploadCloud size={17}/>{source.busy ? 'Preparing media…' : 'Import media'}</button>
    <p className="editor-import-help">{dragging ? 'Drop files to import into this project' : 'Drop video, audio or image files here to import.'}</p>
    {source.busy && source.progress && <div className="editor-import-progress" role="status"><span>{source.progress.name} · {source.progress.stage} · {source.progress.percent}%</span><progress max={100} value={source.progress.percent}/></div>}
    <button className="speech-library-button" onClick={onSpeech}>Text to speech</button>
    <div className="search"><Search size={13}/><input placeholder="Search media" aria-label="Search timeline media" value={search} onChange={event => setSearch(event.target.value)}/></div>
    {control}
    <p className="subtle">Drag media or text into a track, or between tracks to create one.</p>
    <button className="library-text-tile" draggable onDragStart={event => { event.dataTransfer.setData('application/opencut-text', 'text'); useEditor.setState({ dragItem: { kind: 'text' } }); }} onDragEnd={() => useEditor.setState({ dragItem: null })} onDoubleClick={() => useEditor.getState().addText()}><span>T</span><strong>Text</strong><small>Drag to timeline</small></button>
    <div className="media-grid">{views.map(view => <button className="editor-asset media-card" key={view.asset.id} disabled={view.asset.status !== 'ready'} draggable={view.asset.status === 'ready'} onDragStart={event => { event.dataTransfer.setData('application/opencut-media', view.asset.id); useEditor.setState({ dragItem: { kind: 'media', id: view.asset.id } }); }} onDragEnd={() => useEditor.setState({ dragItem: null })} onClick={() => useEditor.setState({ sourcePreview: view.asset.id, playing: false })} onDoubleClick={() => useEditor.getState().addMedia(view.asset.id)}><div className="media-thumb">{view.thumbnail ? <img src={view.thumbnail} alt=""/> : <Waveform peaks={view.peaks}/>}</div><strong>{fileName(view.asset.path)}</strong><small>{view.asset.kind} <Plus size={10}/></small></button>)}</div>
  </section>;
}
