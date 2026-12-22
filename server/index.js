import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { search } from './sources.js';

import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

const { MONGO_URI, JWT_SECRET, FRONTEND_URL, PORT = 5000 } = process.env;
if (!MONGO_URI || !JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET in server/.env');

const User = mongoose.model('User', new mongoose.Schema({
  name: String, email: { type: String, unique: true }, password: String,
}));
const STATUSES = ['Saved', 'Applied', 'Interview', 'Accepted', 'Rejected'];
const savedSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  externalId: String, category: String, source: String, url: String, title: String,
  provider: String, description: String, location: String, deadline: String,
  status: { type: String, enum: STATUSES, default: 'Saved' },
}, { timestamps: true });
savedSchema.index({ user: 1, externalId: 1 }, { unique: true });
const Saved = mongoose.model('Saved', savedSchema);

const app = express();
const allowedOrigins = (FRONTEND_URL || '').split(',').map(url => url.trim()).filter(Boolean);
if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.push('http://localhost:5173', 'http://127.0.0.1:5173');
}

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error('This website is not allowed to access the API.'));
  },
}));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Sends async errors to the error handler
const wrap = fn => (req, res, next) => fn(req, res).catch(next);
const fail = (res, code, error) => res.status(code).json({ error });
const session = user => ({ name: user.name,
  token: jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' }) });

function auth(req, res, next) {
  try {
    req.userId = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET).id;
    next();
  } catch { fail(res, 401, 'Please log in again.'); }
}

app.post('/api/auth/register', wrap(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!name || !email.includes('@') || password.length < 8)
    return fail(res, 400, 'Enter a name, a valid email and a password of 8+ characters.');
  if (await User.exists({ email })) return fail(res, 409, 'That email is already registered.');
  res.json(session(await User.create({ name, email, password: await bcrypt.hash(password, 10) })));
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password)))
    return fail(res, 401, 'Wrong email or password.');
  res.json(session(user));
}));

app.get('/api/opportunities', wrap(async (req, res) => {
  const query = Object.fromEntries(Object.entries(req.query).map(([k, v]) => [k, String(v)]));
  res.json(await search(query));
}));

app.get('/api/saved', auth, wrap(async (req, res) => {
  res.json(await Saved.find({ user: req.userId }).sort('-createdAt'));
}));

app.post('/api/saved', auth, wrap(async (req, res) => {
  const { externalId, category, source, url, title, provider, description, location, deadline } = req.body;
  if (!externalId || !/^https?:\/\//.test(url)) return fail(res, 400, 'Invalid opportunity.');
  const data = { externalId: String(externalId), category, source, url, title, provider, description, location, deadline };
  res.json(await Saved.findOneAndUpdate({ user: req.userId, externalId: data.externalId },
    { $setOnInsert: data }, { upsert: true, new: true, runValidators: true }));
}));

app.patch('/api/saved/:id', auth, wrap(async (req, res) => {
  if (!STATUSES.includes(req.body.status)) return fail(res, 400, 'Unknown status.');
  const doc = await Saved.findOneAndUpdate({ _id: req.params.id, user: req.userId },
    { status: req.body.status }, { new: true });
  doc ? res.json(doc) : fail(res, 404, 'Not found.');
}));

app.delete('/api/saved/:id', auth, wrap(async (req, res) => {
  await Saved.deleteOne({ _id: req.params.id, user: req.userId });
  res.json({ ok: true });
}));

app.use((err, req, res, next) => {
  console.error(err);
  fail(res, 500, 'Something went wrong on the server. Try again.');
});

await mongoose.connect(MONGO_URI);
app.listen(PORT, () => console.log(`API running on port ${PORT}`));
