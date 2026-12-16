// Tests the trusted WordPress bridge with synthetic identities, NOT Google's OAuth service.
import { randomBytes, createHmac } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const wp = (php, input) => {
  const result = spawnSync('docker', ['compose', '--project-name', 'kroma', '--project-directory', 'wordpress', '--env-file', 'wordpress/.env', '--file', 'wordpress/compose.yaml', 'exec', '-T', 'wpcli', 'wp', 'eval', php], { cwd: root, input, encoding: 'utf8', timeout: 120000 });
  if (result.status !== 0) throw new Error('WP-CLI no pudo preparar/verificar el puente.');
  return result.stdout.trim();
};
const envPath = resolve(root, 'apps/storefront/.env.local');
let env = await readFile(envPath, 'utf8');
let secret = /^KROMA_GOOGLE_BRIDGE_SECRET=([a-f0-9]{64})$/m.exec(env)?.[1];
if (!secret) { secret = randomBytes(32).toString('hex'); env += '\nKROMA_GOOGLE_BRIDGE_SECRET=' + secret + '\n'; await writeFile(envPath, env); }
wp('$s=trim(stream_get_contents(STDIN)); if(!preg_match("/^[a-f0-9]{64}$/",$s)){throw new Exception("invalid");} update_option("kroma_google_bridge_secret",$s,false); echo "ready";', secret);
const endpoint = 'http://localhost:8080/wp-json/kroma-auth/v1';
const signed = (data, nonce = randomBytes(32).toString('hex'), timestamp = String(Math.floor(Date.now() / 1000))) => {
  const body = JSON.stringify(data);
  return { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Kroma-Time': timestamp, 'X-Kroma-Nonce': nonce, 'X-Kroma-Proof': createHmac('sha256', secret).update(timestamp + '.' + nonce + '.' + body).digest('hex') }, body, signal: AbortSignal.timeout(120000) };
};
const subject = 'test_' + randomBytes(16).toString('hex');
const data = { iss: 'https://accounts.google.com', sub: subject, email: subject + '@example.invalid', name: 'SDD Google bridge test' };
let userId;
try {
  const unsigned = await fetch(endpoint + '/google', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); assert.equal(unsigned.status, 403);
  // Firma válida para otro cuerpo: el cuerpo modificado debe rechazarse por HMAC (antes del nonce).
  const tampered = signed(data); tampered.body = JSON.stringify({ ...data, email: 'otro_' + subject + '@example.invalid' }); assert.equal((await fetch(endpoint + '/google', tampered)).status, 403);
  const firstRequest = signed(data);
  const first = await fetch(endpoint + '/google', firstRequest); assert.equal(first.status, 200); const { token } = await first.json(); assert.match(token, /^[a-f0-9]{64}$/);
  const session = await fetch(endpoint + '/session', { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(120000) }); assert.equal(session.status, 200); const identity = await session.json(); userId = identity.id; assert.ok(Number.isSafeInteger(userId));
  // Solo lectura: el usuario creado tiene exactamente el rol customer y ninguna capacidad administrativa.
  assert.equal(wp('$u=get_user_by("id",(int)trim(stream_get_contents(STDIN))); echo ($u && $u->roles===["customer"] && !user_can($u,"edit_posts") && !user_can($u,"manage_woocommerce") && !user_can($u,"manage_options")) ? "customer_only=true" : "customer_only=false";', String(userId)), 'customer_only=true');
  const replay = await fetch(endpoint + '/google', { ...firstRequest, signal: AbortSignal.timeout(120000) }); assert.equal(replay.status, 409);
  const again = await fetch(endpoint + '/google', signed(data)); assert.equal(again.status, 200); const repeated = await again.json();
  const same = await fetch(endpoint + '/session', { headers: { Authorization: 'Bearer ' + repeated.token }, signal: AbortSignal.timeout(120000) }); assert.equal((await same.json()).id, userId);
  const collision = await fetch(endpoint + '/google', signed({ ...data, sub: subject + '_other' })); assert.equal(collision.status, 409);
  const admin = await fetch(endpoint + '/google', signed({ ...data, sub: subject + '_admin', email: 'sdd-admin@kroma.local' })); assert.equal(admin.status, 409);
  const stale = await fetch(endpoint + '/google', signed(data, randomBytes(32).toString('hex'), '1000000000')); assert.equal(stale.status, 403);
  await fetch(endpoint + '/session', { method: 'DELETE', headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(120000) });
  const revoked = await fetch(endpoint + '/session', { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(120000) }); assert.equal(revoked.status, 401);
  await mkdir(resolve(root, '.local/qa/google-bridge'), { recursive: true });
  await writeFile(resolve(root, '.local/qa/google-bridge/bridge-result.json'), JSON.stringify({ environment: 'local WordPress, synthetic trusted identities', checks: 11, result: 'passed', googleOAuthLive: 'pending credentials' }, null, 2));
  console.log('PASS: 11 comprobaciones de puente WP (sin firma, cuerpo manipulado, alta, rol, replay, sesión repetida, email ocupado, admin, timestamp vencido, logout). Google OAuth real pendiente.');
} finally {
  // Only delete our uniquely named test account, never a real customer.
  wp('$sub=trim(stream_get_contents(STDIN)); $hash=hash("sha256","https://accounts.google.com|".$sub); $u=get_user_by("login","google_".substr($hash,0,48)); if($u && get_user_meta($u->ID,"_kroma_google_subject",true)===$hash && str_starts_with($u->user_email,"test_")){require_once ABSPATH."wp-admin/includes/user.php";wp_delete_user($u->ID);} echo "clean";', subject);
}
