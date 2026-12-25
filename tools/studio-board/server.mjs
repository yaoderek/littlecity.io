#!/usr/bin/env node
// The studio's board for Derek: a local page with every piece of Empire work by area and by state (building, needs
// your review, needs your decision, approved, to do). The director keeps docs/studio/board.json up to date; Derek's
// sign-offs, notes and picks are written back into it. Not part of the game build.
//
//   node tools/studio-board/server.mjs            → http://localhost:5310
//
// /play: a numbered list of every link worth trying (docs/studio/play.txt), with a box for a note under each. The notes
// go to .context/play-notes.json (not committed), for the director to read.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const BOARD = path.resolve(here, '../../docs/studio/board.json');
const PAGE = path.join(here, 'index.html');
const PLAY = path.join(here, 'play.html');
const LIST = path.resolve(here, '../../docs/studio/play.txt');
const NOTES = path.resolve(here, '../../.context/play-notes.json');
const PORT = Number(process.env.PORT ?? 5310);

const read = () => JSON.parse(fs.readFileSync(BOARD, 'utf8'));
const notes = () => (fs.existsSync(NOTES) ? JSON.parse(fs.readFileSync(NOTES, 'utf8')) : {});
const write = (b) => fs.writeFileSync(BOARD, JSON.stringify(b, null, 2) + '\n');

http
  .createServer((req, res) => {
    if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(fs.readFileSync(PAGE));
    }
    if (req.method === 'GET' && req.url === '/api/board') {
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(fs.readFileSync(BOARD));
    }
    if (req.method === 'POST' && req.url === '/api/act') {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        try {
          const { id, action, note, pick } = JSON.parse(body);
          const b = read();
          const card = b.cards.find((c) => c.id === id);
          if (!card) throw new Error('no such card');
          const at = new Date().toISOString();
          card.derek = card.derek ?? [];
          if (action === 'approve') card.state = 'approved';
          if (action === 'rework') card.state = 'todo';
          if (action === 'answer' && pick) card.answer = pick;
          card.derek.push({ at, action, ...(note ? { note } : {}), ...(pick ? { pick } : {}) });
          card.updated = at;
          write(b);
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ ok: true }));
        } catch (e) {
          res.writeHead(400);
          res.end(String(e));
        }
      });
      return;
    }
    if (req.method === 'GET' && req.url === '/play') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(fs.readFileSync(PLAY));
    }
    if (req.method === 'GET' && req.url === '/api/play') {
      const v = /v=(\d+)&/.exec(fs.readFileSync(BOARD, 'utf8'))?.[1] ?? '1';
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ v, list: fs.readFileSync(LIST, 'utf8'), notes: notes() }));
    }
    if (req.method === 'POST' && req.url === '/api/play-note') {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        try {
          const { id, name, note, v } = JSON.parse(body);
          if (typeof id !== 'string' || typeof note !== 'string') throw new Error('id and note wanted');
          const all = notes();
          all[id] = { name, note, v, at: new Date().toISOString() };
          fs.mkdirSync(path.dirname(NOTES), { recursive: true });
          fs.writeFileSync(NOTES, JSON.stringify(all, null, 2) + '\n');
          res.writeHead(200);
          res.end('ok');
        } catch (e) {
          res.writeHead(400);
          res.end(String(e));
        }
      });
      return;
    }
    res.writeHead(404);
    res.end();
  })
  .listen(PORT, '127.0.0.1', () => console.log(`studio board on http://localhost:${PORT}`));
