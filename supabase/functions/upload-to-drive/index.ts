import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok',{headers:cors});
  if (req.method !== 'POST') return json({error:'Metode permintaan tidak didukung.'},405);
  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return json({error:'Berkas wajib dipilih.'},400);
    if (file.size > 25 * 1024 * 1024) return json({error:'Ukuran berkas melebihi 25 MB.'},413);
    const allowed = ['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/jpeg','image/png'];
    if (!allowed.includes(file.type)) return json({error:'Jenis berkas tidak didukung.'},415);

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const authHeader = req.headers.get('Authorization') || '';
    const bearer = authHeader.replace(/^Bearer\s+/i,'');

    if (bearer && bearer !== Deno.env.get('SUPABASE_ANON_KEY')) {
      const {data:{user},error} = await supabase.auth.getUser(bearer);
      if (error || !user) return json({error:'Sesi tidak valid.'},401);
      const {data:profil} = await supabase.from('profiles').select('role').eq('id',user.id).single();
      if (!profil || !['admin','operator'].includes(profil.role)) return json({error:'Akses khusus tim toko diperlukan.'},403);
    }

    return json({ error: 'Konfigurasi Google Drive belum lengkap. Tetapkan rahasia Google Service Account terlebih dahulu.' }, 503);
  } catch (error) {
    return json({error:error instanceof Error?error.message:'Unggah berkas gagal.'},500);
  }
});
