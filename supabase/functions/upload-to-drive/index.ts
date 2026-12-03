import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');

async function driveToken() {
  const email = Deno.env.get('GOOGLE_SERVICE_ACCOUNT_EMAIL');
  const privateKey = Deno.env.get('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY')?.replace(/\\n/g,'\n');
  if (!email || !privateKey) throw new Error('Google Drive is not configured.');
  const now = Math.floor(Date.now()/1000);
  const header = b64url(new TextEncoder().encode(JSON.stringify({alg:'RS256',typ:'JWT'})));
  const claim = b64url(new TextEncoder().encode(JSON.stringify({iss:email,scope:'https://www.googleapis.com/auth/drive.file',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600})));
  const unsigned = `${header}.${claim}`;
  const pem = privateKey.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,'');
  const binary = Uint8Array.from(atob(pem),c=>c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8',binary,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(unsigned)));
  const response = await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:`${unsigned}.${b64url(signature)}`})});
  const result = await response.json();
  if(!response.ok) throw new Error(result.error_description||'Google authentication failed.');
  return result.access_token as string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok',{headers:cors});
  if (req.method !== 'POST') return json({error:'Method not allowed'},405);
  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return json({error:'A file is required.'},400);
    if (file.size > 25 * 1024 * 1024) return json({error:'File exceeds 25 MB.'},413);
    const allowed = ['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/jpeg','image/png'];
    if (!allowed.includes(file.type)) return json({error:'File type is not supported.'},415);
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!,serviceKey);
    const authHeader = req.headers.get('Authorization') || '';
    const bearer = authHeader.replace(/^Bearer\s+/i,'');
    if (bearer && bearer !== Deno.env.get('SUPABASE_ANON_KEY')) {
      const {data:{user},error} = await supabase.auth.getUser(bearer);
      if (error || !user) return json({error:'Invalid session.'},401);
      const {data:profile} = await supabase.from('profiles').select('role').eq('id',user.id).single();
      if (!profile || !['admin','operator'].includes(profile.role)) return json({error:'Staff access required.'},403);
    }
    const accessToken = await driveToken();
    const metadata = {name:`Takaoka-${Date.now()}-${file.name}`,...(Deno.env.get('GOOGLE_DRIVE_FOLDER_ID')?{parents:[Deno.env.get('GOOGLE_DRIVE_FOLDER_ID')]}:{})};
    const body = new FormData();
    body.append('metadata',new Blob([JSON.stringify(metadata)],{type:'application/json'}));
    body.append('file',file,file.name);
    const upload = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',{method:'POST',headers:{Authorization:`Bearer ${accessToken}`},body});
    const result = await upload.json();
    if (!upload.ok) return json({error:result.error?.message||'Drive upload failed.'},502);
    return json(result);
  } catch (error) { return json({error:error instanceof Error?error.message:'Upload failed.'},500); }
});
