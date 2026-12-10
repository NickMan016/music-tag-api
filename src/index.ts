import "dotenv/config";
import express from "express";
import fileUpload from 'express-fileupload';
import { AccessToken, ItemTrack } from './types';
import cors from 'cors';
import axios from 'axios';
import fs from 'fs-extra';
import { v4 as uuidv4 } from 'uuid';
const NodeID3tag = require('node-id3tag');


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

app.post('/file', async (req, res) => {
    const track = req.body.track;

    if (!req.files || Object.keys(req.files).length === 0) {
        res.json('No se subió un archivo');
    } else {

        const file: any = req.files.file;

        if (file.mimetype === 'audio/mpeg' || file.mimetype === 'audio/mp4' || file.mimetype === 'audio/wave') {
            const claveFile = uuidv4();
            await fs.ensureDir(`${__dirname}/../uploads/`);
            await file.mv(`${__dirname}/../uploads/${claveFile}.${file.name.split('.')[1]}`, (err: any) => {
                if (err) {
                    res.json(`No se pudo subir el archivo, ${err}`);
                } else {
                    getSpotifyToken().then(async (token) => {
                        await axios.get(`https://api.spotify.com/v1/tracks/${track}`, {
                            headers: {
                                Authorization: `${token.token_type} ${token.access_token}`
                            }
                        })
                        .then(response => {
                            const track = response.data as ItemTrack;
                            axios.get(`${track.album.images[0].url}`, {
                                responseType: "text",
                                responseEncoding: "base64",
                            })
                                .then(response => {
                                    fs.writeFileSync(`${__dirname}/../uploads/${claveFile}.jpg`, response.data, { encoding: "base64" });

                                    let artists = '';
                                    for (let index = 0; index < track.artists.length; index++) {
                                        const element = track.artists[index];
                                        artists += element.name;
                                        if ((index + 1) < track.artists.length) {
                                            artists += ', ';
                                        }
                                    }
        
                                    let tags = {
                                        title: track.name,
                                        artist: artists,
                                        album: track.album.name,
                                        APIC: `${__dirname}/../uploads/${claveFile}.jpg`,
                                    }
                                    NodeID3tag.create(tags);
        
                                    NodeID3tag.write(tags, `${__dirname}/../uploads/${claveFile}.${file.name.split('.')[1]}`);
                                    res.send(claveFile);
                                });
                        });

                    });


                }
            });

        } else {
            res.json('El archivo no es soportado');
        }
    }
});

app.get('/download/:id/:file', (req, res) => {
    const { id, file } = req.params;

    res.download(`${__dirname}/../uploads/${id}.${file.split('.')[1]}`);
});

app.get('/clean/:id/:file', (req, res) => {
    const { id, file } = req.params;

    fs.unlink(`${__dirname}/../uploads/${id}.${file.split('.')[1]}`);
    fs.unlink(`${__dirname}/../uploads/${id}.jpg`);
    res.send('Directotio limpiado');
});

app.listen(PORT, () => {
    console.log(`App running in port ${PORT}`);

}) 