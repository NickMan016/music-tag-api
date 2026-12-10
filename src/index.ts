import "dotenv/config";
import express from "express";
import fileUpload from 'express-fileupload';
import { AccessToken, ItemTrack } from './types';
import cors from 'cors';
import axios from 'axios';
import fs from 'fs-extra';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
const NodeID3tag = require('node-id3tag');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EXTENSION_REGEX = /^[a-z0-9]{1,10}$/i;

// Ruta del archivo subido a partir de su ID y su nombre original, o undefined si alguno
// no es válido. Así nadie puede usar el ID o el nombre para salirse de uploads/.
const uploadPath = (id: string, fileName: string): string | undefined => {
    const extension = path.extname(fileName).slice(1);
    if (!UUID_REGEX.test(id) || !EXTENSION_REGEX.test(extension)) {
        return undefined;
    }
    return path.join(UPLOADS_DIR, `${id}.${extension}`);
};


// import MP3Tag from 'mp3tag.js';
// import musicmetadata from 'musicmetadata';

const PORT = process.env.PORT || 5000;
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(fileUpload());
// Orígenes que pueden llamar a la API, separados por coma. Por defecto, solo la demo.
const CORS_ORIGIN = (process.env.CORS_ORIGIN || 'https://music-tag.netlify.app')
    .split(',')
    .map(origin => origin.trim())
    .filter(origin => origin.length !== 0);

app.use(cors({
    origin: CORS_ORIGIN
}));

const getSpotifyToken = async (): Promise<AccessToken> => {
    const { data } = await axios.post('https://accounts.spotify.com/api/token', {
        grant_type: 'client_credentials',
        client_id: process.env.SPOTIFY_CLIENT_ID,
        client_secret: process.env.SPOTIFY_CLIENT_SECRET,
    }, {
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        }
    });
    return data as AccessToken;
};

// Devuelve un token temporal (1 h) para que el frontend busque en Spotify sin conocer el secreto.
app.get('/token', async (_, res) => {
    try {
        res.json(await getSpotifyToken());
    } catch (error) {
        res.status(500).json('No se pudo obtener el token de Spotify');
    }
});

app.get('/test', (_, res) => {
    res.send('App running')
});

// Los IDs de Spotify son de 22 caracteres en base 62.
const SPOTIFY_ID_REGEX = /^[A-Za-z0-9]{22}$/;

app.post('/file', async (req, res) => {
    const trackId = req.body.track;
    const file: any = req.files?.file;

    if (file === undefined || Array.isArray(file)) {
        res.status(400).json('No se subió un archivo');
        return;
    }

    if (typeof trackId !== 'string' || !SPOTIFY_ID_REGEX.test(trackId)) {
        res.status(400).json('El ID de la canción no es válido');
        return;
    }

    const claveFile = uuidv4();
    const filePath = uploadPath(claveFile, file.name);

    if (filePath === undefined || !(file.mimetype === 'audio/mpeg' || file.mimetype === 'audio/mp4' || file.mimetype === 'audio/wave')) {
        res.status(400).json('El archivo no es soportado');
        return;
    }

    const coverPath = path.join(UPLOADS_DIR, `${claveFile}.jpg`);

    try {
        await fs.ensureDir(UPLOADS_DIR);
        await file.mv(filePath);

        const token = await getSpotifyToken();
        const { data: track } = await axios.get<ItemTrack>(`https://api.spotify.com/v1/tracks/${trackId}`, {
            headers: {
                Authorization: `${token.token_type} ${token.access_token}`
            }
        });

        const tags: { [key: string]: string } = {
            title: track.name,
            artist: track.artists.map(artist => artist.name).join(', '),
            album: track.album.name
        };

        // Algunas canciones no tienen portada: en ese caso se escriben solo los textos.
        const cover = track.album.images[0];
        if (cover !== undefined) {
            const { data: image } = await axios.get(cover.url, {
                responseType: "text",
                responseEncoding: "base64",
            });
            await fs.writeFile(coverPath, image, { encoding: "base64" });
            tags.APIC = coverPath;
        }

        const result = NodeID3tag.write(tags, filePath);
        if (result !== true) {
            throw result;
        }

        res.send(claveFile);
    } catch (error) {
        console.error('No se pudo etiquetar el archivo:', axios.isAxiosError(error) ? error.message : error);
        await fs.remove(filePath).catch(() => undefined);
        await fs.remove(coverPath).catch(() => undefined);

        if (axios.isAxiosError(error) && error.response?.status === 404) {
            res.status(404).json('La canción no existe en Spotify');
        } else if (axios.isAxiosError(error)) {
            res.status(502).json('No se pudieron obtener los datos de Spotify');
        } else {
            res.status(500).json('No se pudo etiquetar el archivo');
        }
    }
});

app.get('/download/:id/:file', (req, res) => {
    const { id, file } = req.params;
    const filePath = uploadPath(id, file);

    if (filePath === undefined) {
        res.status(400).json('Archivo no válido');
        return;
    }

    res.download(filePath);
});

app.get('/clean/:id/:file', (req, res) => {
    const { id, file } = req.params;
    const filePath = uploadPath(id, file);

    if (filePath === undefined) {
        res.status(400).json('Archivo no válido');
        return;
    }

    // Si el archivo ya no existe no pasa nada; sin el catch, el rechazo tumbaría el proceso.
    fs.remove(filePath).catch(() => undefined);
    fs.remove(path.join(UPLOADS_DIR, `${id}.jpg`)).catch(() => undefined);
    res.send('Directotio limpiado');
});

app.listen(PORT, () => {
    console.log(`App running in port ${PORT}`);

}) 