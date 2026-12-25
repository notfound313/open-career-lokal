import { NextResponse } from 'next/server';
import { getProfile, getPortals, getMaxAgeDays, getScoreThreshold, getFollowupDays, saveProfile, savePortals, saveMaxAgeDays, saveScoreThreshold, saveFollowupDays, type Profile, type Portal } from '@/lib/store';

function isLocal(request: Request) {
  const host = request.headers.get('host') || '';
  return host.startsWith('127.0.0.1') || host.startsWith('localhost');
}

export async function GET(request: Request) {
  if (!isLocal(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  return NextResponse.json({ profile: getProfile(), portals: getPortals(), max_age_days: getMaxAgeDays(), score_threshold: getScoreThreshold(), followup_days: getFollowupDays() });
}

export async function PUT(request: Request) {
  if (!isLocal(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json();
    if (body.profile) {
      const profile = body.profile as Profile;
      if (profile.identitas?.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.identitas.email)) {
        return NextResponse.json({ error: 'Format email tidak valid' }, { status: 400 });
      }
      saveProfile(profile);
    }
    if (body.portals) {
      const portals = body.portals as Portal[];
      if (!Array.isArray(portals)) {
        return NextResponse.json({ error: 'Portals harus berupa array' }, { status: 400 });
      }
      for (const p of portals) {
        if (!p.nama || !p.nama.trim()) {
          return NextResponse.json({ error: 'Nama situs wajib diisi' }, { status: 400 });
        }
        if (p.url && !/^https?:\/\//.test(p.url)) {
          return NextResponse.json({ error: `URL ${p.nama} harus dimulai http:// atau https://` }, { status: 400 });
        }
      }
      savePortals(portals);
    }
    if (typeof body.max_age_days === 'number') {
      saveMaxAgeDays(body.max_age_days);
    }
    if (typeof body.score_threshold === 'number') {
      saveScoreThreshold(body.score_threshold);
    }
    if (typeof body.followup_days === 'number') {
      saveFollowupDays(body.followup_days);
    }
    return NextResponse.json({ success: true, profile: getProfile(), portals: getPortals(), max_age_days: getMaxAgeDays(), score_threshold: getScoreThreshold(), followup_days: getFollowupDays() });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal menyimpan profil' }, { status: 400 });
  }
}
