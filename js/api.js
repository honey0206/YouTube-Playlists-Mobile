import *as D from './db.js';
const B = 'https://www.googleapis.com/youtube/v3/';
export const pid = u => { try { return new URL(u).searchParams.get('list') } catch (e) { return /^[\w-]{12,}$/.test(u.trim()) ? u.trim() : null } };
export const vid = u => (u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || u.match(/^([\w-]{11})$/) || [])[1];
export const mk = (p, v, pos, o = {}) => ({ k: p + '|' + v.vid, pid: p, vid: v.vid, title: v.title, thumb: v.thumb, pos, status: o.status || 'todo', updated: o.updated || 0, added: o.added || Date.now() });
async function j(u) {
    let r; try { r = await fetch(u) } catch (e) { throw Object.assign(new Error('No internet connection'), { t: 'net' }) }
    const d = await r.json(); if (!r.ok) { const q = d.error?.errors?.[0]?.reason === 'quotaExceeded'; throw Object.assign(new Error(q ? 'YouTube API quota exceeded' : d.error?.message || 'API error'), { t: q ? 'quota' : 'api' }) } return d
}
const th = (i, s) => s.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${i}/mqdefault.jpg`;
export async function fetchPlaylist(id, key) {
    const m = await j(`${B}playlists?part=snippet&id=${id}&key=${key}`); if (!m.items?.length) throw new Error('Playlist not found or private');
    const vids = [], seen = new Set(); let tok = ''; do {
        const d = await j(`${B}playlistItems?part=snippet&maxResults=50&playlistId=${id}&key=${key}${tok ? '&pageToken=' + tok : ''}`);
        for (const i of d.items) { const s = i.snippet, v = s.resourceId?.videoId; if (!v || seen.has(v) || /^(Private|Deleted) video$/.test(s.title)) continue; seen.add(v); vids.push({ vid: v, title: s.title, thumb: th(v, s) }) } tok = d.nextPageToken || ''
    } while (tok);
    return { title: m.items[0].snippet.title, vids }
}
export async function fetchVideo(id, key) { if (!key) return { vid: id, title: 'Video ' + id, thumb: th(id, {}) }; const d = await j(`${B}videos?part=snippet&id=${id}&key=${key}`); if (!d.items?.length) throw new Error('Video not found'); return { vid: id, title: d.items[0].snippet.title, thumb: th(id, d.items[0].snippet) } }
let busy = false;
export async function sync(p, key) {
    if (busy || p.type !== 'imported') return; busy = true; try {
        const r = await fetchPlaylist(p.src, key); // any failed page throws before anything is changed
        const cur = new Map((await D.all('items', 'p', p.id)).map(i => [i.vid, i])), arc = new Map((await D.all('archive', 'p', p.id)).map(i => [i.vid, i]));
        await D.putMany('items', r.vids.map((v, n) => mk(p.id, v, n, cur.get(v.vid) || arc.get(v.vid))));
        const ids = new Set(r.vids.map(v => v.vid));
        for (const [v, o] of cur) if (!ids.has(v)) { await D.put('archive', { ...o, removed: Date.now() }); await D.del('items', o.k) }
        for (const [v, o] of arc) if (ids.has(v)) await D.del('archive', o.k);
        p.synced = Date.now(); p.err = null; p.title = r.title
    } catch (e) { p.err = e.message } finally { await D.put('playlists', p); busy = false }
}
