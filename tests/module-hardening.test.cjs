'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const catalog = JSON.parse(fs.readFileSync('app/src/main/assets/apps.json', 'utf8'));
const byId = Object.fromEntries(catalog.map(a => [a.id, a]));
const html = fs.readFileSync('app/src/main/assets/dashboard.html', 'utf8');
const script = html.split('<script>')[1].split('</script>')[0];

const valkeys = () => catalog.flatMap(a => (a.services || []).filter(s => /valkey|redis/.test(s.name))
  .map(s => ({app: a, svc: s, script: (s.run || []).join('\n')})));

test('every valkey/redis service in the catalog requires the generated password', () => {
  const found = valkeys();
  assert.ok(found.length >= 2);
  for (const {app, svc, script: sh} of found) {
    assert.equal(svc.env?.VALKEY_PASSWORD, '{{secret}}', `${app.id} valkey gets the app secret`);
    assert.match(sh, /requirepass %s/, `${app.id} writes requirepass to a config file`);
    assert.match(sh, /umask 077/);
    assert.doesNotMatch(sh, /--requirepass/, 'the password must not be on the command line');
    for (const line of sh.split('\n').filter(l => /exec valkey-server/.test(l))) {
      assert.match(line, /exec valkey-server \S+\.conf /, `${app.id}: every launch passes the config`);
      assert.match(line, /--bind 127\.0\.0\.1/);
    }
  }
});

test('every Alpine valkey service installs and loads the Lua module (Valkey 9 split it out)', () => {
  // Immich's job queue runs EVAL; Alpine 3.25's valkey 9 answers "Could not find scripting engine 'lua'"
  // unless valkey-lua is installed and loaded (#253).
  for (const {app, svc, script: sh} of valkeys().filter(v => !v.svc.image)) {
    assert.match(app.install, /\bapk add\b.*\bvalkey-lua\b/, `${app.id} installs valkey-lua`);
    const conf = sh.match(/requirepass %s\\n' "\$VALKEY_PASSWORD" > (\S+)/)[1];
    assert.ok(sh.includes(`printf 'loadmodule %s\\n' "$m" >> ${conf}`), `${app.id} ${svc.name} loads lua.so into its config`);
    assert.match(sh, /if \[ -f "\$m" \]/, `${app.id}: a rootfs without valkey-lua still starts`);
  }
});

test('Romm and Immich pass the Valkey password to their clients', () => {
  for (const svc of byId.romm.services.filter(s => s.name === 'api' || s.name === 'worker')) {
    assert.equal(svc.env.REDIS_PASSWORD, '{{secret}}', `romm ${svc.name}`);
  }
  assert.match(byId.romm.services.find(s => s.name === 'worker').run.join('\n'), /RQ_REDIS_URL="redis:\/\/:\$\{REDIS_PASSWORD\}@127\.0\.0\.1:6380/);
  assert.equal(byId.immich.services.find(s => s.name === 'server').env.REDIS_PASSWORD, '{{secret}}');
});

test('Immich Postgres refuses password-less loopback, for new and existing data folders', () => {
  const pg = byId.immich.services.find(s => s.name === 'postgres');
  assert.match(pg.env.POSTGRES_INITDB_ARGS, /--auth-host=scram-sha-256/);
  assert.notEqual(pg.env.POSTGRES_HOST_AUTH_METHOD, 'trust');
  const sh = pg.run.join('\n');
  assert.match(sh, /sed -E/);
  assert.match(sh, /scram-sha-256/);
  assert.match(sh, /exec \/usr\/local\/bin\/immich-docker-entrypoint\.sh "\$@"/, "the image's own entrypoint");
  // The image's default command, including Immich's tuned postgresql.conf (checked against the image config).
  assert.deepEqual(pg.run.slice(-4), ['sh', 'postgres', '-c', 'config_file=/etc/postgresql/postgresql.conf']);
  // The sed rule rewrites loopback trust lines only, and is idempotent.
  const rule = /sed -E '([^']+)'/.exec(sh)[1];
  const [, from, to] = /^s,(.*),(.*),$/.exec(rule);
  const re = new RegExp(from.replace(/\[\[:space:\]\]/g, '\\s').replace(/^\^/, '^'));
  const fix = l => l.replace(re, to.replace('\\1', '$1'));
  assert.equal(fix('host    all             all             127.0.0.1/32            trust'), 'host    all             all             127.0.0.1/32            md5');
  assert.equal(fix('host    all             all             ::1/128                 trust'), 'host    all             all             ::1/128                 md5');
  assert.equal(fix('local   all             all                                     trust'), 'local   all             all                                     trust');
  assert.equal(fix('host all all all scram-sha-256'), 'host all all all scram-sha-256');
});

test('no catalog default sets ratelimit to 0', () => {
  for (const a of catalog) assert.doesNotMatch(JSON.stringify(a.install || ''), /ratelimit:\s*0\b/, a.id);
  assert.match(byId.adguard.install, /ratelimit: \d{2,3}\\?n|ratelimit: \d{2,3}\n/);
  // Only written for a new config.
  assert.match(byId.adguard.install, /if \[ ! -e \/var\/lib\/adguardhome\/AdGuardHome\.yaml \]/);
});

test('Vaultwarden starts with open sign-up off on new installs only, invitations on', () => {
  const sh = byId.vaultwarden.install;
  const first = sh.slice(sh.indexOf('if [ ! -e /var/lib/vaultwarden/.env ]'));
  assert.match(first, /SIGNUPS_ALLOWED=false/);
  assert.match(first, /INVITATIONS_ALLOWED=true/);
  assert.equal((sh.match(/SIGNUPS_ALLOWED/g) || []).length, 1);
  assert.equal(byId.vaultwarden.env.SIGNUPS_ALLOWED, undefined, 'the env block would override the user\'s .env choice');
  assert.match(byId.vaultwarden.notice.text, /invite/i);
});

test('first-visitor wizards declare a setup notice and nothing else does', () => {
  const flagged = catalog.filter(a => a.setupNotice).map(a => a.id).sort();
  assert.deepEqual(flagged, ['homeassistant', 'immich', 'jellyfin', 'romm', 'seerr', 'ytptube']);
  for (const a of catalog) assert.ok(a.setupNotice === undefined || a.setupNotice === true, a.id);
});

test('Home Assistant keeps the pypi driver and the musllinux index', () => {
  assert.equal(byId.homeassistant.update.kind, 'pypi');
  assert.match(byId.homeassistant.install, /wheels\.home-assistant\.io\/musllinux-index/);
});

test('setup notice copy: same placeholder and locales, dismiss posts to the module', () => {
  const start = script.indexOf('const setupNoticeCopy');
  const end = script.indexOf('function moduleConnectionLocale()');
  const ctx = vm.createContext({esc: s => String(s ?? ''), icon: n => `<i-${n}/>`});
  vm.runInContext(script.slice(start, end) + '\nthis.copy = setupNoticeCopy; this.html = setupNoticeHtml;', ctx);
  assert.deepEqual(Object.keys(ctx.copy).sort(), ['ar', 'en', 'pt-BR', 'ru']);
  for (const c of Object.values(ctx.copy)) { assert.match(c.text, /%1/); assert.ok(c.dismiss); }
  assert.equal(ctx.html({setupNotice: false, id: 'immich', name: 'Immich'}, 'en'), '');
  const en = ctx.html({setupNotice: true, id: 'immich', name: 'Immich'}, 'en');
  assert.match(en, /first person to open Immich becomes its administrator/);
  assert.match(en, /data-act="dismissSetupNotice" data-id="immich"/);
  assert.match(ctx.html({setupNotice: true, id: 'immich', name: 'Immich'}, 'ar'), /dir="rtl"/);
  assert.match(ctx.html({setupNotice: true, id: 'immich', name: 'Immich'}, 'fr'), /lang="en"/);

  const a = script.indexOf('  dismissSetupNotice:');
  const action = script.slice(a, script.indexOf('\n', a));
  const calls = [];
  const c2 = vm.createContext({api: async (p, o) => { calls.push([p, o.method]); return {}; }, run: async p => p});
  vm.runInContext(`const ACT = {${action}}; ACT.dismissSetupNotice({dataset: {id: 'romm'}})`, c2);
  assert.deepEqual(calls, [['modules/romm/dismiss-setup-notice', 'POST']]);
});

test('the Android catalogues carry the setup notice in every locale with the same placeholder', () => {
  for (const d of ['values', 'values-pt-rBR', 'values-ar', 'values-es', 'values-zh-rTW']) {
    const xml = fs.readFileSync(`app/src/main/res/${d}/strings.xml`, 'utf8');
    assert.match(xml, /name="apps_setup_notice">[^<]*%1\$s/, d);
    assert.match(xml, /name="apps_setup_notice_dismiss">[^<]+</, d);
  }
});

test('THIRD_PARTY lists llama.cpp and the n8n license note', () => {
  const t = fs.readFileSync('THIRD_PARTY.md', 'utf8');
  assert.match(t, /llama\.cpp[^\n]*MIT/);
  assert.match(t, /n8n is not open source[\s\S]*Sustainable\s+Use License/);
});

test('the Node-RED logo is attributed and its Apache-2.0 license is bundled', () => {
  assert.ok(fs.existsSync('app/src/main/assets/module-icons/node-red.png'));
  assert.match(fs.readFileSync('THIRD_PARTY.md', 'utf8'), /\| node-red\.png \|[^\n]*\| Apache-2\.0 \|/);
  assert.match(fs.readFileSync('app/src/main/assets/module-icons/LICENSES.txt', 'utf8'), /Home Assistant, Node-RED\n=+\n[\s\S]*?Apache License/);
  assert.match(fs.readFileSync('app/src/main/assets/dashboard.html', 'utf8'), /'node-red', 'opencode'/);
});

test('HomeDroid SMB creates every Samba runtime directory before apk triggers run', () => {
  const sh = byId['samba-nas'].install;
  const prepare = sh.indexOf('mkdir -p "$data/private" "$data/lock" "$data/state" "$data/cache" "$data/pid" /var/log/samba');
  const apk = sh.indexOf('apk add --no-cache samba');
  assert.ok(prepare >= 0 && apk > prepare, 'runtime directories exist before apk add invokes Samba triggers');
  for (const dir of ['private', 'lock', 'state', 'cache', 'pid']) assert.ok(sh.includes(`"$data/${dir}"`), dir);
  const start = sh.slice(sh.indexOf("cat > /usr/local/bin/homedroid-smbd"));
  assert.match(start, /mkdir -p \/var\/lib\/samba-nas\/private \/var\/lib\/samba-nas\/lock \/var\/lib\/samba-nas\/state \/var\/lib\/samba-nas\/cache \/var\/lib\/samba-nas\/pid/);
  assert.match(start, /testparm -s "\$conf"/);
});

test('virtual Chromium Lite is 64-bit and uses a stricter low-memory profile with a 64 MB V8 heap cap', () => {
  const a = byId.chromium;
  assert.deepEqual(a.arches, ['arm64', 'amd64']);
  assert.match(a.description, /inferior a 200 MB/);
  assert.match(a.description, /no es un límite RSS garantizado/);
  const cli = a.services.find(s => s.name === 'server').env.CHROME_CLI;
  assert.match(cli, /--renderer-process-limit=1/);
  assert.match(cli, /--max-old-space-size=64/);
  assert.match(cli, /--enable-low-end-device-mode/);
  assert.match(cli, /--disable-extensions/);
  assert.match(cli, /--disable-gpu-compositing/);
  assert.match(cli, /--process-per-site/);
  assert.match(cli, /--disable-breakpad/);
  assert.doesNotMatch(cli, /--max-old-space-size=384/);
});

test('NAS Lite exposes only the lightweight web and read-only rsync services on unprivileged ports', () => {
  const source = fs.readFileSync('app/src/main/java/dev/homedroid/Apps.kt', 'utf8');
  assert.match(source, /"lighttpd", "rsync"/, 'both evaluated low-footprint services are included in the Lite catalog');
  const web = byId.lighttpd;
  assert.equal(web.port, 8088);
  assert.match(web.install, /server\.port = 8088/);
  assert.match(web.install, /dir-listing\.activate = "enable"/);
  assert.ok(web.size.includes('8 MB'));
  const sync = byId.rsync;
  assert.equal(sync.port, 8873, '873 is privileged on Android and must not be used without root');
  assert.match(sync.install, /^apk add --no-cache rsync/m);
  assert.match(sync.install, /^port = 8873$/m);
  assert.match(sync.install, /^read only = true$/m);
  assert.match(sync.description, /TCP 8873/);
  assert.doesNotMatch(sync.install, /^port = 873$/m);
  assert.ok(sync.size.includes('3 MB'));
});


test('SMB reapplies and verifies exact 0755 runtime directory permissions on every start', () => {
  const sh = byId['samba-nas'].install;
  const start = sh.slice(sh.indexOf("cat > /usr/local/bin/homedroid-smbd"));
  assert.match(start, /chmod 0755 \/var\/lib\/samba-nas\/lock \/var\/lib\/samba-nas\/state \/var\/lib\/samba-nas\/cache \/var\/lib\/samba-nas\/pid/);
  assert.match(start, /stat -c %a/);
  assert.match(start, /\[ "$mode" = 755 \]/);
});

test('Video Player Lite uses browser-native playback without server transcoding', () => {
  const v = byId.lighttpd;
  assert.equal(v.port, 8088);
  assert.match(v.name, /Video Player Lite/);
  assert.match(v.install, /<video id="v" controls playsinline preload="metadata"><\/video>/);
  assert.match(v.description, /no server-side transcoding/i);
  assert.doesNotMatch(v.install, /ffmpeg|transcod/i);
});

test('Video Player Lite exposes only the shared Videos folder through an alias', () => {
  const sh = byId.lighttpd.install;
  assert.match(sh, /mod_alias/);
  assert.match(sh, /alias.url =/);
  assert.match(sh, /HOMEDROID_NAS\/Shared\/Videos/);
  assert.match(sh, /Choose a file under \/videos\//);
  assert.doesNotMatch(sh, /server.document-root = "\/media"/);
});
