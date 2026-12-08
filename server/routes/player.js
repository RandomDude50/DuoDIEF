// Dati del giocatore: topic, profilo, classifica, partite.
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, publicUser } from '../auth.js';
import { getMatchPayload } from '../match-data.js';

export const playerRouter = Router();

playerRouter.get('/topics', requireAuth, (req, res) => {
  res.json(db.prepare(
    `SELECT t.id, t.name, COUNT(q.id) AS questions
     FROM topics t LEFT JOIN questions q ON q.topic_id = t.id AND q.active = 1
     WHERE t.active = 1 GROUP BY t.id ORDER BY t.name`
  ).all());
});

playerRouter.get('/me', requireAuth, (req, res) => {
  const { user } = req;
  const totals = db.prepare(
    `SELECT COUNT(*) AS played,
            COALESCE(SUM(placement = 1), 0) AS wins,
            COALESCE(SUM(correct_count), 0) AS correct,
            COALESCE(SUM(total_questions), 0) AS total,
            COALESCE(AVG(avg_time_ms), 0) AS avgTimeMs
     FROM match_players WHERE user_id = ?`
  ).get(user.id);
  const { rank } = db.prepare('SELECT COUNT(*) + 1 AS rank FROM users WHERE elo > ?').get(user.elo);
  const history = db.prepare(
    `SELECT m.id AS matchId, t.name AS topic, m.ended_at AS endedAt, mp.placement, mp.score,
            mp.correct_count AS correctCount, mp.total_questions AS total, mp.elo_before AS eloBefore, mp.elo_after AS eloAfter,
            (SELECT COUNT(*) FROM match_players WHERE match_id = m.id) AS players
     FROM match_players mp JOIN matches m ON m.id = mp.match_id JOIN topics t ON t.id = m.topic_id
     WHERE mp.user_id = ? ORDER BY m.id DESC LIMIT 20`
  ).all(user.id);

  res.json({
    user: publicUser(user),
    rank,
    stats: {
      played: totals.played,
      wins: totals.wins,
      losses: totals.played - totals.wins,
      accuracy: totals.total ? totals.correct / totals.total : 0,
      avgTimeMs: Math.round(totals.avgTimeMs)
    },
    history
  });
});

playerRouter.get('/leaderboard', requireAuth, (req, res) => {
  res.json(db.prepare(
    `SELECT u.id, u.username, u.elo,
            (SELECT COUNT(*) FROM match_players WHERE user_id = u.id) AS played,
            (SELECT COUNT(*) FROM match_players WHERE user_id = u.id AND placement = 1) AS wins
     FROM users u ORDER BY u.elo DESC, u.id ASC LIMIT 50`
  ).all());
});

playerRouter.get('/matches/:id', requireAuth, (req, res) => {
  const payload = getMatchPayload(Number(req.params.id), req.user.id);
  if (!payload) return res.status(404).json({ error: 'Partita non trovata' });
  res.json(payload);
});
