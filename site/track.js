// Where people come from. One count per browser per day, kept in our own database. No cookies, no outside trackers.
import { BACKEND_URL } from './config.js';
const home = () => BACKEND_URL ? location.origin + location.pathname : 'https://afterhours.amplify.app/';
const get = k => { try { return JSON.parse(localStorage.getItem('ah-' + k)); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem('ah-' + k, JSON.stringify(v)); } catch {} };
export function source() {
  const q = new URLSearchParams(location.search), utm = q.get('utm_source');
  let host = ''; try { host = new URL(document.referrer).hostname.replace(/^(www|l|m|lm|out)\./, ''); } catch {}
  if (host === location.hostname) host = '';
  const inIg = /Instagram/.test(navigator.userAgent) || q.has('igsh') || q.has('igshid') || host === 'instagram.com';
  let s = utm ? { source: utm, medium: q.get('utm_medium') || '', campaign: q.get('utm_campaign') || '' }
    : inIg ? { source: 'instagram', medium: 'no-tag', campaign: '' } : host ? { source: host, medium: 'referral', campaign: '' } : null;
  const old = get('src'), fresh = old && Date.now() - old.at < 30 * 864e5;
  if (s && (utm || !fresh)) put('src', { ...s, at: Date.now() }); else s = fresh ? old : { source: 'direct', medium: '', campaign: '' };
  if ([...q.keys()].some(k => /^utm_|^igsh|^fbclid$/.test(k))) { for (const k of [...q.keys()]) if (/^utm_|^igsh|^fbclid$/.test(k)) q.delete(k); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash); }
  const to = q.get('to'); if (['join', 'home'].includes(to)) { q.delete('to'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + '#' + to); }
  return s;
}
export function count(api, step, s) {
  if (navigator.globalPrivacyControl || navigator.webdriver) return;
  const day = new Date().toDateString(); if (get('t-' + step) === day) return; put('t-' + step, day);
  api.call('track', { p_step: step, p_source: s.source, p_medium: s.medium, p_campaign: s.campaign }).catch(() => {});
}
// Links to paste into Instagram, WhatsApp and so on
export const PLACES = [['ig-raahiclub', 'raahiclub Instagram'], ['ig-framesbyrajj', 'framesbyrajj Instagram'], ['whatsapp', 'WhatsApp'], ['poster', 'Poster or QR'], ['other', 'Somewhere else']];
export const SPOTS = [['bio', 'Bio link'], ['story', 'Story'], ['reel', 'Reel'], ['post', 'Post or caption'], ['dm', 'DM or group']];
export const link = (s, m, c) => { const u = new URL(home()); u.searchParams.set('utm_source', s); u.searchParams.set('utm_medium', m); const t = (c || '').toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9_.-]/g, ''); if (t) u.searchParams.set('utm_campaign', t); return u.href; };
