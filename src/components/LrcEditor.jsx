import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Download, FileText, Pause, Play, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { exportLrc, exportText, formatStamp, inspectRows, parseEditorLyrics, parseStamp, previewIndex, sortRows } from '../utils/lrcEditor';

const secondary = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#202633] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed';
const primary = 'inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed';
const field = 'rounded-lg border border-slate-700 bg-[#10141b] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none';
const rowId = () => crypto.randomUUID();
const withIds = rows => rows.map(row => ({...row, id: rowId()}));

function downloadText(content, title, ext) {
  const href = URL.createObjectURL(new Blob([content + '\n'], {type:'text/plain;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = href;
  a.download = (title.replace(/[\\/:*?"<>|]/g, '_').trim() || 'lyrics') + '.' + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export default function LrcEditor({ initialRaw, title, playing, position, duration, speed, getPosition, onToggle, onSeek, onSave, onClose }) {
  const [initialRows] = useState(() => withIds(parseEditorLyrics(initialRaw)));
  const [rows, setRows] = useState(initialRows);
  const [currentId, setCurrentId] = useState(initialRows.find(row=>!row.stamp)?.id || initialRows[0]?.id || null);
  const [raw, setRaw] = useState('');
  const [pasteOpen, setPasteOpen] = useState(!initialRows.length);
  const [notice, setNotice] = useState('');
  const [saving,setSaving] = useState(false);
  const dialog = useRef(null), inputFile = useRef(null), selectedElement = useRef(null), previewElement = useRef(null);
  const status = useMemo(()=>inspectRows(rows,duration),[rows,duration]);
  const active = previewIndex(rows,position);
  const selected = rows.findIndex(row=>row.id===currentId);
  const dirty = JSON.stringify(rows.map(({id,...row})=>row)) !== JSON.stringify(initialRows.map(({id,...row})=>row));
  useEffect(()=>{
    const el=dialog.current;
    el.showModal();
    return ()=>{if(el.open)el.close();};
  },[]);
  useEffect(()=>{selectedElement.current?.scrollIntoView({block:'nearest',behavior:'smooth'});},[currentId]);
  useEffect(()=>{previewElement.current?.scrollIntoView({block:'nearest',behavior:'smooth'});},[active]);

  function close() {
    if(saving)return;
    if(!dirty || window.confirm('Tutup editor tanpa menyimpan perubahan?'))onClose();
  }
  function change(id, name, value) {
    setRows(list=>list.map(row=>row.id===id?{...row,[name]:value}:row));
    setNotice('');
  }
  function load(rawText) {
    const imported = withIds(parseEditorLyrics(rawText));
    if (!imported.length) { setNotice('Tidak ada baris lirik yang dapat dimuat.'); return; }
    if(rows.length && !window.confirm('Ganti seluruh baris di editor dengan lirik baru?'))return;
    setRows(imported);setCurrentId(imported.find(row=>!row.stamp)?.id||imported[0].id);
    setPasteOpen(false);setRaw('');setNotice(`${imported.length} baris dimuat.`);
  }
  function stamp(id=currentId) {
    if(!id)return;
    const row = rows.find(r=>r.id===id);
    if(!row?.text.trim()){setNotice('Isi teks baris terlebih dahulu.');return;}
    const index = rows.findIndex(r=>r.id===id);
    const next = rows.slice(index+1).find(r=>r.text.trim()&&!r.stamp) || rows.slice(index+1).find(r=>r.text.trim());
    change(id,'stamp',formatStamp(getPosition()));
    if(next)setCurrentId(next.id);
    else setCurrentId(id);
  }
  function add() {
    const row={id:rowId(),text:'',stamp:''};
    setRows(list=>[...list,row]);setCurrentId(row.id);
  }
  function remove(id) {
    const index=rows.findIndex(row=>row.id===id);
    const next=rows.filter(row=>row.id!==id);
    setRows(next);
    if(currentId===id)setCurrentId(next[Math.min(index,next.length-1)]?.id || null);
  }
  async function save(asText=false) {
    if(saving)return;
    if(asText && status.timed && !window.confirm('Simpan sebagai TXT tanpa timestamp?'))return;
    setSaving(true);
    try { await onSave(asText ? exportText(rows) : exportLrc(rows,duration)); }
    catch (err) { setNotice(err?.message || 'Gagal menyimpan lirik.'); setSaving(false); }
  }
  return <dialog ref={dialog} onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>{
    if(e.code==='F8' && !e.repeat){e.preventDefault();stamp();}
  }} className="m-auto w-[min(96vw,1050px)] max-w-none max-h-[94dvh] rounded-2xl border border-slate-700 bg-[#11151c] p-0 text-slate-100 shadow-2xl backdrop:bg-black/75">
    <div className="flex h-[min(820px,90dvh)] flex-col">
      <header className="flex items-start justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-6">
        <div className="min-w-0"><h2 className="text-lg font-bold">Editor LRC</h2><p className="truncate text-xs text-slate-400">{title}</p></div>
        <button aria-label="Tutup editor" onClick={close} className={secondary}><X size={17}/></button>
      </header>
      <div className="shrink-0 space-y-2 border-b border-slate-800 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button className={primary+' rounded-full p-2.5'} onClick={onToggle} aria-label={playing?'Jeda di editor':'Putar di editor'}>{playing?<Pause size={19}/>:<Play size={19}/>}</button>
          <span className="text-xs font-mono text-emerald-300 tabular-nums">{formatStamp(position)||'00:00.00'}</span>
          <input type="range" aria-label="Posisi musik editor" className="min-w-0 flex-1 accent-emerald-500" min="0" max={Number.isFinite(duration)?duration:0} step=".01" value={Math.min(position,Number.isFinite(duration)?duration:0)} disabled={!duration} onChange={e=>onSeek(Number(e.target.value))}/>
          <span className="text-xs font-mono text-slate-400">{formatStamp(duration)||'00:00.00'}</span><span className="text-xs text-slate-400">{speed}x</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className={primary} disabled={selected<0||!rows[selected]?.text.trim()} onClick={()=>stamp()}><Clock size={15}/>Tandai waktu sekarang (F8)</button>
          <button className={secondary} onClick={()=>setPasteOpen(v=>!v)}><FileText size={15}/>Tempel lirik</button>
          <button className={secondary} onClick={()=>inputFile.current.click()}><Upload size={15}/>Impor LRC/TXT</button>
          <input type="file" ref={inputFile} accept=".lrc,.txt,text/plain" hidden onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(f)try{load(await f.text());}catch{setNotice('File lirik tidak dapat dibaca.');}}}/>
          <button className={secondary} onClick={add}><Plus size={15}/>Baris</button>
          <button className={secondary} disabled={!rows.length} onClick={()=>{setRows(sortRows(rows));setNotice('Baris diurutkan sesuai timestamp.');}}>Urutkan</button>
        </div>
        <p className="text-xs text-slate-400">Putar musik, pilih baris, lalu tandai waktu ketika lirik mulai. Editor berpindah ke baris berikutnya otomatis.</p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto md:overflow-hidden md:grid md:grid-cols-[1.25fr_0.75fr]">
        <section className="min-h-0 p-4 sm:p-6 md:overflow-y-auto">
          {pasteOpen&&<div className="mb-4 space-y-2"><label htmlFor="lrc-paste" className="text-sm font-semibold">Teks lirik (satu baris per lirik)</label><textarea id="lrc-paste" className={field+' min-h-28 w-full'} value={raw} onChange={e=>setRaw(e.target.value)} placeholder="Tempel lirik yang Anda miliki di sini"/><button className={primary} disabled={!raw.trim()} onClick={()=>load(raw)}>Muat baris lirik</button></div>}
          <div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">Baris lirik</h3><span className="text-xs text-slate-400">{status.timed}/{status.count} tersinkron</span></div>
          {!rows.length&&<p className="rounded-lg border border-dashed border-slate-700 p-4 text-sm text-slate-400">Masukkan lirik sendiri atau impor file teks untuk mulai sinkronisasi.</p>}
          <div className="space-y-2">
            {rows.map((row,i)=><div key={row.id} ref={row.id===currentId?selectedElement:null} className={`rounded-xl border p-2.5 space-y-2 ${row.id===currentId?'border-emerald-500 bg-emerald-500/10':i===active?'border-slate-500 bg-slate-800/50':'border-slate-800 bg-[#151a23]'}`}>
              <div className="flex items-center gap-2">
                <button className="w-7 shrink-0 text-xs font-bold text-slate-400 hover:text-emerald-300" aria-label={`Pilih baris ${i+1}`} onClick={()=>setCurrentId(row.id)}>{i+1}</button>
                <input aria-label={`Timestamp baris ${i+1}`} placeholder="mm:ss.xx" value={row.stamp} onFocus={()=>setCurrentId(row.id)} onChange={e=>change(row.id,'stamp',e.target.value)} className={field+' w-28 font-mono text-xs'}/>
                <button title="Tandai waktu sekarang" aria-label={`Tandai baris ${i+1}`} onClick={()=>stamp(row.id)} className={secondary}><Clock size={14}/></button>
                <button title="Putar dari timestamp" aria-label={`Ke waktu baris ${i+1}`} disabled={parseStamp(row.stamp)===null} onClick={()=>onSeek(parseStamp(row.stamp))} className={secondary}><Play size={14}/></button>
                <button className="ml-auto rounded-lg p-2 text-slate-400 hover:text-rose-300" aria-label={`Hapus baris ${i+1}`} onClick={()=>remove(row.id)}><Trash2 size={15}/></button>
              </div>
              <input aria-label={`Lirik baris ${i+1}`} className={field+' w-full'} value={row.text} onFocus={()=>setCurrentId(row.id)} onChange={e=>change(row.id,'text',e.target.value)} placeholder="Teks lirik"/>
            </div>)}
          </div>
        </section>
        <section className="min-h-0 border-t border-slate-800 bg-[#0c1016] p-4 sm:p-6 md:border-l md:border-t-0 md:overflow-y-auto">
          <h3 className="mb-2 text-sm font-semibold">Preview karaoke</h3>
          <div className="space-y-2">{rows.filter(row=>row.text.trim()).length?rows.map((row,i)=>row.text.trim()&&<p key={row.id} ref={i===active?previewElement:null} className={`rounded-lg px-3 py-2 text-sm ${i===active?'bg-emerald-500/20 text-emerald-200 font-bold':'text-slate-400'}`}>{row.text}</p>):<p className="text-sm text-slate-500">Lirik akan muncul di sini.</p>}</div>
        </section>
      </div>
      <footer className="shrink-0 space-y-2 border-t border-slate-800 px-4 py-3 sm:px-6">
        {(status.error||notice)&&<p role="status" className="text-xs text-amber-300">{status.error||notice}</p>}
        {!status.error&&status.count>0&&!status.canLrc&&<p className="text-xs text-slate-400">Lengkapi semua timestamp untuk menyimpan atau mengunduh LRC.</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button disabled={!status.canText} className={secondary} onClick={()=>downloadText(exportText(rows),title,'txt')}><Download size={14}/>TXT</button>
          <button disabled={!status.canLrc} className={secondary} onClick={()=>downloadText(exportLrc(rows,duration),title,'lrc')}><Download size={14}/>LRC</button>
          <button disabled={!status.canText||saving} className={secondary} onClick={()=>save(true)}>Simpan TXT</button>
          <button disabled={!status.canLrc||saving} className={primary} onClick={()=>save()}><Save size={15}/>Simpan LRC ke playlist</button>
        </div>
      </footer>
    </div>
  </dialog>;
}
