# Discord SoundCloud Widget

Widget web Discord-inspired pour afficher un profil SoundCloud dans une carte proche de l'identite SoundCloud : orange, blanc, noir, mini player et waveform. Le frontend React ne recoit jamais la cle SoundCloud : toutes les requetes passent par le proxy Fastify `GET /api/soundcloud/profile`.

## Installation locale

```bash
npm install
cp .env.example .env
```

Remplis ensuite `.env` avec tes identifiants SoundCloud.

## Configuration SoundCloud API

1. Cree ou ouvre ton app SoundCloud depuis le portail developpeur SoundCloud.
2. Recupere `client_id` et `client_secret`.
3. Mets ces valeurs uniquement dans `.env` :

```bash
SOUNDCLOUD_CLIENT_ID=...
SOUNDCLOUD_CLIENT_SECRET=...
SOUNDCLOUD_PROFILE_URL=https://soundcloud.com/monpseudo
```

Le backend utilise le flux officiel `client_credentials` et garde le token en memoire. Le frontend utilise seulement `/api/soundcloud/profile`.

Docs utiles :
- SoundCloud API key : https://developers.soundcloud.com/docs/api/register-app
- SoundCloud API guide : https://developers.soundcloud.com/docs/api/guide

## Lancement local

```bash
npm run dev
```

- Frontend : `http://localhost:5173`
- Backend : `http://localhost:3001`
- API proxy : `http://localhost:3001/api/soundcloud/profile`

Le serveur Vite proxifie `/api` vers Fastify en local.

## Scripts

```bash
npm run check
npm run test
npm run build
```

`npm run check` lance le typecheck backend, les tests Vitest backend, puis le typecheck et build frontend.

## Deploiement VPS avec Docker Compose

Cette option sert le frontend et le backend sur le meme domaine, derriere le Caddy deja installe sur ton VPS :

- `https://widget.example.com/` sert le widget React.
- `https://widget.example.com/api/soundcloud/profile` proxifie vers Fastify.
- Le backend n'est pas expose directement sur Internet.
- Ton Caddy host gere HTTPS automatiquement.

### 1. Preparer le DNS

Chez ton registrar ou fournisseur DNS, cree un record :

```text
Type: A
Name: widget
Value: IP_DE_TON_VPS
```

Attends que `widget.ton-domaine.com` pointe bien vers ton VPS.

### 2. Installer Docker sur le VPS

Sur Ubuntu/Debian :

```bash
apt update
apt install -y ca-certificates curl git
curl -fsSL https://get.docker.com | sh
```

Ces commandes supposent que tu es connecte en `root`.

### 3. Copier le projet

Depuis ton PC :

```bash
git clone <ton-repo> discord-soundcloud-widget
cd discord-soundcloud-widget
```

Ou copie le dossier par `scp`/SFTP si tu ne l'as pas dans Git.

### 4. Configurer `.env`

Sur le VPS :

```bash
cp .env.example .env
nano .env
```

Exemple :

```env
SOUNDCLOUD_CLIENT_ID=ton_client_id
SOUNDCLOUD_CLIENT_SECRET=ton_client_secret
SOUNDCLOUD_PROFILE_URL=https://soundcloud.com/tonpseudo
SOUNDCLOUD_CACHE_TTL_SECONDS=600
SOUNDCLOUD_TRACKS_SAMPLE_LIMIT=50
PORT=3001
FRONTEND_ORIGIN=https://widget.ton-domaine.com
SITE_DOMAIN=widget.ton-domaine.com
PUBLIC_WIDGET_ORIGIN=https://widget.ton-domaine.com
DISCORD_PROFILE_SYNC_ENABLED=false
DISCORD_PROFILE_SYNC_INTERVAL_SECONDS=60
DISCORD_APPLICATION_ID=
DISCORD_USER_ID=
DISCORD_BOT_TOKEN=
```

Ne mets jamais `SOUNDCLOUD_CLIENT_SECRET` dans le frontend ou dans Discord.

### 5. Ajouter le reverse proxy dans Caddy host

Comme ton site principal utilise deja les ports `80` et `443`, le conteneur web ecoute seulement en local sur `127.0.0.1:8081`.

Ajoute ce bloc dans ton Caddyfile host, souvent dans `/etc/caddy/Caddyfile` :

```caddyfile
widget.twilightdiaries.com {
	reverse_proxy 127.0.0.1:8081
}
```

Puis recharge Caddy :

```bash
caddy validate --config /etc/caddy/Caddyfile
systemctl reload caddy
```

### 6. Lancer en production

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f
```

Teste ensuite :

```bash
curl https://widget.ton-domaine.com/health
curl https://widget.ton-domaine.com/api/soundcloud/profile
```

Dans le navigateur, ouvre :

```text
https://widget.ton-domaine.com
```

### 7. Mettre a jour plus tard

```bash
git pull
docker compose up -d --build
```

### 8. Arreter

```bash
docker compose down
```

Les certificats HTTPS restent geres par le Caddy host.

## Mettre l'URL dans Discord

1. Va sur le Discord Developer Portal : https://discord.com/developers/applications
2. Ouvre ou cree ton application.
3. Va dans la section disponible pour ton compte : `Social SDK`, `Widgets`, `Game Profile`, ou `Activities`.
4. Si un editeur de widget est disponible, mets l'URL publique :

```text
https://widget.ton-domaine.com
```

5. Sauvegarde, puis ajoute/selectionne le widget depuis ton profil Discord si l'option est disponible.

Notes importantes :

- Discord demande une URL publique en HTTPS.
- Le Social SDK officiel est surtout oriente jeux natifs, pas React web.
- Les custom profile widgets semblent encore en rollout/experimentation selon les comptes. Evite les hacks console du Developer Portal : ils peuvent casser ou disparaitre.
- Si Discord te demande une Activity iframe plutot qu'un widget profile, utilise la meme URL HTTPS comme URL d'Activity.

Docs utiles :
- Discord Social SDK : https://docs.discord.com/developers/discord-social-sdk/overview
- Discord Activities : https://docs.discord.com/developers/activities/overview
- Guide Chloe Cinders : https://chloecinders.com/blog/discord-widgets

## Sync automatique vers le Profile Widget Discord

Le widget profile Discord natif ne lit pas directement `https://widget.twilightdiaries.com`. Pour remplir les champs `User Data`, ce projet inclut un worker qui :

1. lit `GET /api/soundcloud/profile` via le service SoundCloud backend,
2. transforme les stats en champs Discord,
3. PATCH le profil Discord toutes les 60 secondes.

### Variables `.env`

```env
DISCORD_PROFILE_SYNC_ENABLED=true
DISCORD_PROFILE_SYNC_INTERVAL_SECONDS=60
DISCORD_APPLICATION_ID=ton_application_id
DISCORD_USER_ID=ton_discord_user_id
DISCORD_BOT_TOKEN=ton_bot_token
DISCORD_TRACKS_ICON_URL=
DISCORD_LIKES_ICON_URL=
DISCORD_PLAYS_ICON_URL=
DISCORD_LATEST_ICON_URL=
```

Regenerer ton bot token si tu l'as deja colle dans un chat ou un screenshot.

### Champs a utiliser dans le builder Discord

Dans `Games -> Widget`, mets `Value Type: User Data` puis utilise ces `Data Field` :

```text
artist_name
artist_username
artist_description
profile_url
latest_track
latest_track_url
latest_summary
tracks_label
tracks_value
likes_label
likes_value
plays_label
plays_value
latest_label
latest_value
stats_summary
tracks_count
likes_count
plays_count
sampled_tracks
latest_track_plays
latest_track_likes
artist_avatar_image
latest_artwork_image
tracks_icon
likes_icon
plays_icon
latest_icon
```

Exemple pour ton `Widget Bottom` :

```text
Item #1 Name: tracks_label
Item #1 Description: tracks_value
Item #2 Name: likes_label
Item #2 Description: likes_value
Item #3 Name: plays_label
Item #3 Description: plays_value
Item #4 Name: latest_label
Item #4 Description: latest_value
```

Pour les images, garde `Application Asset` dans Discord et clique `Make Public`.

Pour rendre les icones dynamiques :

```text
Item #1 Image: User Data -> tracks_icon
Item #2 Image: User Data -> likes_icon
Item #3 Image: User Data -> plays_icon
Item #4 Image: User Data -> latest_icon
```

Garde un fallback `Application Asset` sur chaque image dans Discord. Par defaut, le worker utilise l'avatar SoundCloud pour `tracks_icon`, `likes_icon`, `plays_icon`, et l'artwork du dernier son pour `latest_icon`. Tu peux remplacer les icones avec `DISCORD_TRACKS_ICON_URL`, `DISCORD_LIKES_ICON_URL`, `DISCORD_PLAYS_ICON_URL`, et `DISCORD_LATEST_ICON_URL`.

Le projet fournit aussi des icones orange pretes a l'emploi :

```env
DISCORD_TRACKS_ICON_URL=https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Apple_Music_icon.svg/500px-Apple_Music_icon.svg.png?_=20221219073958
DISCORD_LIKES_ICON_URL=https://cdn-icons-png.flaticon.com/512/9784/9784055.png
DISCORD_PLAYS_ICON_URL=https://images.vexels.com/media/users/3/135176/isolated/preview/a6508e565d25ab01f79a35c4319e0083-play-button-flat-icon.png
DISCORD_LATEST_ICON_URL=https://widget.twilightdiaries.com/icons/latest.png
```

Discord limite les valeurs `User Data` texte a 100 caracteres. Le worker tronque donc automatiquement les textes trop longs, notamment les URLs SoundCloud.

### Lancer sur le VPS

Active le service profile `discord-sync` :

```bash
docker compose --profile discord-sync up -d --build
docker compose logs -f discord-sync
```

Pour lancer seulement une fois en local :

```bash
npm run dev:discord-sync -w backend
```

## Fallbacks

- Si SoundCloud ne renvoie pas les plays, la valeur devient `N/A`.
- Les plays sont une aggregation limitee aux tracks recuperes par `SOUNDCLOUD_TRACKS_SAMPLE_LIMIT`.
- Les likes sont sommes depuis les tracks recuperes quand disponibles, puis fallback sur les champs publics du profil.
- Les reponses profil sont mises en cache cote serveur avec `SOUNDCLOUD_CACHE_TTL_SECONDS`.
