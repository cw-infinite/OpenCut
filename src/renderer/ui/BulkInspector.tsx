import { changeSpeed } from '../engine/speed';
import { BulkVisualControls } from './BulkVisualControls';
import { BulkTextInspector } from './BulkTextInspector';
import { useEditor } from '../state/editor';
import { editable } from '../engine/timeline';
import { evaluate, setAnimatedValue } from '../engine/keyframes';
import type { Clip } from '../../shared/types';

export function BulkInspector({ clips }: { clips: Clip[] }): JSX.Element {
  const state = useEditor();
  const allMedia = clips.every(clip => clip.type === 'media'), allText = clips.every(clip => clip.type === 'text');
  const speeds = clips.map(clip => clip.type === 'media' && state.project!.media[clip.mediaId].kind !== 'image' ? clip.speed : undefined);
  const applySpeed = (speed: number) => state.edit(project => {
    const linked = new Set<string>();
    for (const clip of clips) {
      if (clip.linkId && linked.has(clip.linkId)) continue;
      if (clip.linkId) linked.add(clip.linkId);
      changeSpeed(project, clip.id, speed);
    }
  });
  const values = clips.map(clip => clip.type === 'media' ? evaluate(clip.volume, Math.max(0, Math.min(clip.duration, state.playhead - clip.start))) : 0);
  const same = values.every(value => value === values[0]);
  const change = (value: number) => state.edit(project => {
    for (const item of clips) {
      const { clip } = editable(project, item.id);
      if (clip.type === 'media') setAnimatedValue(clip.volume, Math.max(0, Math.min(clip.duration, state.playhead - clip.start)), value);
    }
  });
  return <aside className="inspector bulk-inspector"><div className="panel-heading"><h2>{clips.length} clips selected</h2></div><p className="subtle">Drag any selected clip to move the selection together. Shift-click a clip to toggle it.</p><div className="inspector-buttons"><button className="secondary" onClick={() => state.remove()}>Delete all selected</button><button className="secondary" onClick={() => state.select([])}>Deselect all</button></div>{speeds.every(speed => speed !== undefined) && <label className="inspector-number">Playback speed<input key={clips.map(clip => clip.id).join(',') + speeds.join(',')} aria-label="Selection playback speed" type="number" min={.1} max={100} step={.01} defaultValue={speeds.every(speed => speed === speeds[0]) ? speeds[0] : ''} placeholder="Mixed" onBlur={event => {
    const input = event.currentTarget;
    if (input.value && input.reportValidity() && speeds.some(speed => speed !== input.valueAsNumber)) applySpeed(input.valueAsNumber);
  }} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }}/></label>}{allMedia && <label className="inspector-number">Selection volume<input aria-label="Selection volume" type="number" min={0} max={4} step={.05} placeholder="Mixed" value={same ? values[0] : ''} onChange={event => { if (!event.target.value) return; const value = Number(event.target.value); if (Number.isFinite(value) && value >= 0 && value <= 4) change(value); }}/></label>}{allMedia && <label className="check-row"><input type="checkbox" aria-label="Mute selected clips" checked={clips.every(clip => clip.type === 'media' && clip.muted)} ref={element => { if (element) element.indeterminate = clips.some(clip => clip.type === 'media' && clip.muted) && !clips.every(clip => clip.type === 'media' && clip.muted); }} onChange={event => state.edit(project => { for (const item of clips) { const { clip } = editable(project, item.id); if (clip.type === 'media') clip.muted = event.target.checked; } })}/>Mute selected clips</label>}{clips.some(clip => clip.type === 'media' && state.project!.media[clip.mediaId].kind !== 'audio') && <BulkVisualControls clips={clips.filter((clip): clip is import('../../shared/types').MediaClip => clip.type === 'media' && state.project!.media[clip.mediaId].kind !== 'audio')}/>}{allText && <BulkTextInspector clips={clips.filter(clip => clip.type === 'text')}/>}</aside>;
}
