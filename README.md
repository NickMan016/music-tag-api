# Music Tag API

*[Leer en español](#español)*

Music Tag API is the back end of [Music Tag](https://github.com/NickMan016/music-tag) ([live demo](https://music-tag.netlify.app/)). It takes an MP3 file and a Spotify track ID, and writes that track's title, artists, album and cover art into the file's ID3 tags. It also hands out short-lived Spotify tokens, so the front end can search Spotify without ever seeing the app's credentials.

## Endpoints

| Method and path | What it does |
|---|---|
| `GET /token` | Returns a Spotify access token (valid for one hour), obtained with the client credentials flow |
| `POST /file` | Receives a `multipart/form-data` body with `file` (the MP3) and `track` (a Spotify track ID), writes the tags, and returns an ID for the tagged file |
| `GET /download/:id/:file` | Downloads the tagged file. `:file` is the original file name, used for its extension |
| `GET /clean/:id/:file` | Deletes the tagged file and its cover art from the server |
| `GET /test` | Health check: returns `App running` |

Uploaded files are stored under `uploads/` only while they are being tagged: the front end calls `/clean` right after the download.

## Tech stack

- **Node.js**, **Express** and **TypeScript**
- **express-fileupload** for uploads, **node-id3tag** for writing the ID3 tags
- **Axios** for the **[Spotify Web API](https://developer.spotify.com/documentation/web-api)**
- Deployed on **Render**

## Running it locally

Requires Node.js 18 or later and a Spotify app's client ID and secret, which you can create for free in the [Spotify developer dashboard](https://developer.spotify.com/dashboard).

```bash
git clone https://github.com/NickMan016/music-tag-api.git
cd music-tag-api
npm install
cp .env.example .env   # then set your Spotify credentials in .env
npm run dev
```

The API listens on `http://localhost:5000`. To use it with the front end, run [Music Tag](https://github.com/NickMan016/music-tag) locally with `REACT_APP_API_URL=http://localhost:5000`.

| Variable | What it is |
|---|---|
| `PORT` | Port to listen on. Default: `5000` |
| `SPOTIFY_CLIENT_ID` | Your Spotify app's client ID |
| `SPOTIFY_CLIENT_SECRET` | Your Spotify app's client secret |
| `CORS_ORIGIN` | Origins allowed to call the API, separated by commas. Default: `https://music-tag.netlify.app` |

| Script | What it does |
|---|---|
| `npm run dev` | Starts the API in development mode, restarting on changes |
| `npm run build` | Compiles the TypeScript into `build/` |
| `npm start` | Runs the compiled API (run `npm run build` first) |

---

## Español

Music Tag API es el back end de [Music Tag](https://github.com/NickMan016/music-tag) ([ver demo](https://music-tag.netlify.app/)). Recibe un archivo MP3 y el ID de una canción de Spotify, y escribe el título, los artistas, el álbum y la portada de esa canción en las etiquetas ID3 del archivo. También entrega tokens temporales de Spotify, para que el front end pueda buscar en Spotify sin conocer las credenciales de la app.

### Endpoints

| Método y ruta | Qué hace |
|---|---|
| `GET /token` | Devuelve un token de acceso de Spotify (válido por una hora), obtenido con el flujo de client credentials |
| `POST /file` | Recibe un cuerpo `multipart/form-data` con `file` (el MP3) y `track` (el ID de la canción en Spotify), escribe las etiquetas y devuelve un ID del archivo etiquetado |
| `GET /download/:id/:file` | Descarga el archivo etiquetado. `:file` es el nombre original del archivo, del que se toma la extensión |
| `GET /clean/:id/:file` | Borra del servidor el archivo etiquetado y su portada |
| `GET /test` | Comprobación de salud: devuelve `App running` |

Los archivos subidos se guardan en `uploads/` solo mientras se etiquetan: el front end llama a `/clean` en cuanto termina la descarga.

### Tecnologías

Node.js, Express y TypeScript, express-fileupload para las subidas, node-id3tag para escribir las etiquetas ID3 y Axios para la API web de Spotify. Desplegada en Render.

### Correrla en local

Necesitas Node.js 18 o más reciente, y el client ID y el secret de una app de Spotify, que puedes crear gratis en el [panel de desarrolladores de Spotify](https://developer.spotify.com/dashboard).

```bash
git clone https://github.com/NickMan016/music-tag-api.git
cd music-tag-api
npm install
cp .env.example .env   # luego pon tus credenciales de Spotify en .env
npm run dev
```

La API escucha en `http://localhost:5000`. Para usarla con el front end, corre [Music Tag](https://github.com/NickMan016/music-tag) en local con `REACT_APP_API_URL=http://localhost:5000`.

| Variable | Qué es |
|---|---|
| `PORT` | Puerto en el que escucha. Por defecto: `5000` |
| `SPOTIFY_CLIENT_ID` | El client ID de tu app de Spotify |
| `SPOTIFY_CLIENT_SECRET` | El client secret de tu app de Spotify |
| `CORS_ORIGIN` | Orígenes que pueden llamar a la API, separados por coma. Por defecto: `https://music-tag.netlify.app` |
