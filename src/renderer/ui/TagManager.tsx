import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Folder, Loader2, Pencil, Plus, Search, Tag, Tags, Trash2, X } from 'lucide-react';
import { useProjects } from '../state/projects';
import { normalizeProjectTags } from '../../shared/projectTags';
import '../app/tags.css';
export function TagManager({ onBack, onChanged }: { onBack(): void; onChanged(): Promise<void> }): JSX.Element {
  const projects = useProjects(state => state.list);
  const [tags, setTags] = useState<string[]>([]), [name, setName] = useState(''), [editing, setEditing] = useState<string | null>(null);
  const [search, setSearch] = useState(''), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null), pending = useRef(false);
  useEffect(() => {
    let active = true;
    void window.opencut.tagCatalog.list().then(tags => { if (active) setTags(tags); })
      .catch(error => { if (active) setError(String(error)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const usage = (tag: string) => projects.filter(project => project.tags?.some(value => value.toLowerCase() === tag.toLowerCase())).length;
  const visible = tags.filter(tag => tag.toLowerCase().includes(search.trim().toLowerCase()));
  const change = async (action: 'create' | 'rename' | 'delete', tag: string, replacement?: string) => {
    if (pending.current || loading) return;
    setError(''); setNotice('');
    try {
      if (action !== 'delete' && !normalizeProjectTags([replacement ?? tag]).length) throw new Error('Enter a name for your tag.');
    } catch (error) { setError(error instanceof Error ? error.message : String(error)); input.current?.focus(); return; }
    pending.current = true; setBusy(true);
    try {
      setTags(await window.opencut.tagCatalog.change(action, tag, replacement));
      await onChanged();
      setNotice(action === 'delete' ? `“${tag}” deleted.` : action === 'rename' ? `Tag renamed to “${replacement?.trim()}”.` : `“${tag.trim()}” is ready to use.`);
      setSearch('');
      if (action !== 'delete' || editing === tag) { setName(''); setEditing(null); }
    } catch (error) { setError(String(error)); }
    finally { pending.current = false; setBusy(false); }
  };
  return <main className="tag-workspace">
    <button className="tag-back" onClick={onBack} disabled={busy}><ArrowLeft size={16}/> Back to projects</button>
    <header className="tag-page-heading">
      <div><div className="tag-eyebrow"><Tags size={15}/> WORKSPACE ORGANIZATION</div><h1>A little order.<br/><span>A lot more clarity.</span></h1><p>Create tags for your projects, clients, and ideas.<br/>Find the right story, faster.</p></div>
      <div className="tag-total"><Tags size={26}/><strong>{loading ? '—' : tags.length}</strong><span>saved {tags.length === 1 ? 'tag' : 'tags'}</span></div>
    </header>
    <div className="tag-layout">
      <aside className="tag-composer">
        <div className="tag-composer-heading"><span className="tag-section-icon">{editing ? <Pencil size={19}/> : <Plus size={20}/>}</span><div><h2>{editing ? 'Rename tag' : 'Create a tag'}</h2><p>{editing ? 'A fresh name. Same projects.' : 'Start with a name that makes sense.'}</p></div></div>
        <form noValidate onSubmit={event => { event.preventDefault(); void change(editing ? 'rename' : 'create', editing ?? name, editing ? name : undefined); }}>
          <label htmlFor="tag-name">Tag name <span aria-hidden="true">{name.length}/40</span></label>
          <input ref={input} id="tag-name" aria-label="Tag name" placeholder="e.g. Client work" maxLength={40} value={name} disabled={busy} aria-describedby="tag-name-help" onChange={event => { setName(event.target.value); setError(''); setNotice(''); }}/>
          <p id="tag-name-help">Short and memorable. Spaces are welcome.</p>
          <div className="tag-preview"><span>PREVIEW</span><span className={'tag-chip' + (!name.trim() ? ' placeholder' : '')}><Tag size={13}/>{name.trim() || 'Your new tag'}</span></div>
          <button className="primary tag-submit" disabled={busy || loading} aria-busy={busy} type="submit">{busy ? <Loader2 size={16} className="tag-spinner"/> : editing ? <Check size={16}/> : <Plus size={16}/>}<span>{busy ? 'Saving changes…' : editing ? 'Save tag name' : 'Create tag'}</span>{!busy && <ArrowUpRight size={16}/>}</button>
          {editing && <button className="tag-cancel" type="button" disabled={busy} onClick={() => { setEditing(null); setName(''); setError(''); input.current?.focus(); }}>Cancel</button>}
        </form>
        <div className="tag-shared-note"><Folder size={16}/><p>One library, every project.<br/><span>Renames and deletions update tag assignments across your workspace.</span></p></div>
      </aside>
      <section className="tag-collection" aria-label="Saved tags" aria-busy={loading || busy}>
        <div className="tag-collection-heading"><h2>Your tags <span>{tags.length}</span></h2><p>A place for everything you’re working on.</p></div>
        <div className="tag-search"><Search size={17}/><input aria-label="Search tags" placeholder="Find a tag…" value={search} onChange={event => setSearch(event.target.value)}/>{search && <button aria-label="Clear tag search" onClick={() => setSearch('')}><X size={15}/></button>}</div>
        {loading ? <div className="tag-empty" role="status"><Loader2 className="tag-spinner" size={24}/><p>Loading your tags…</p></div> : !visible.length ? <div className="tag-empty"><span className="tag-empty-icon"><Tags size={30}/></span><h3>{search ? 'No tags found' : 'Your next project starts organized.'}</h3><p>{search ? 'Try another name, or clear your search.' : 'Create your first tag and give your projects a place to belong.'}</p><button className="tag-empty-action" onClick={() => search ? setSearch('') : input.current?.focus()}>{search ? 'Clear search' : 'Name your first tag'}<ArrowUpRight size={15}/></button></div> : <ul className="tag-grid">{visible.map(tag => {
          const count = usage(tag);
          return <li className={'tag-card' + (editing === tag ? ' is-editing' : '')} key={tag}>
            <div className="tag-card-top"><span className="tag-card-icon"><Tag size={18}/></span><div className="tag-card-actions"><button title={`Rename ${tag}`} aria-label={`Rename ${tag}`} disabled={busy} onClick={() => { setEditing(tag); setName(tag); setError(''); setNotice(''); input.current?.focus(); input.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }}><Pencil size={15}/></button><button className="tag-delete" title={`Delete ${tag}`} aria-label={`Delete ${tag}`} disabled={busy} onClick={() => { if (confirm(`Delete tag “${tag}” from all projects? Projects and media will be kept.`)) void change('delete', tag); }}><Trash2 size={15}/></button></div></div>
            <h3>{tag}</h3><p><Folder size={13}/>{count ? `${count} ${count === 1 ? 'project' : 'projects'}` : 'Ready for your next project'}</p>
          </li>;
        })}</ul>}
        <div className="tag-feedback">{error && <p className="tag-error" role="alert">{error}</p>}{notice && <p className="tag-notice" role="status"><Check size={15}/>{notice}</p>}</div>
      </section>
    </div>
  </main>;
}
