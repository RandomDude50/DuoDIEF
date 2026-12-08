// Fine partita: classifica, variazione ELO e salvataggio in un'unica transazione.
import { db } from '../db.js';
import { computeEloChanges } from '../elo.js';

function rankPlayers(players, nQuestions) {
  const ranking = players.map(player => ({
    player,
    correct: player.answers.filter(a => a.isCorrect).length,
    avgTime: Math.round(player.answers.reduce((sum, a) => sum + a.timeMs, 0) / nQuestions)
  }));
  // Ordine: punti, poi risposte corrette, poi tempo medio più basso
  ranking.sort((a, b) => b.player.score - a.player.score || b.correct - a.correct || a.avgTime - b.avgTime);
  // A parità di punti si condivide il piazzamento
  ranking.forEach((entry, i) => {
    const tied = i > 0 && entry.player.score === ranking[i - 1].player.score;
    entry.placement = tied ? ranking[i - 1].placement : i + 1;
  });
  return ranking;
}

function currentElos(userIds) {
  const placeholders = userIds.map(() => '?').join(',');
  const rows = db.prepare(`SELECT id, elo FROM users WHERE id IN (${placeholders})`).all(...userIds);
  return new Map(rows.map(u => [u.id, u.elo]));
}

/** @returns {{ matchId: number, userIds: number[] }} userIds in ordine di classifica */
export function saveMatch(room) {
  const nQuestions = room.questions.length;
  const ranking = rankPlayers([...room.players.values()], nQuestions);
  const userIds = ranking.map(r => r.player.userId);
  const eloBefore = currentElos(userIds);
  const eloChanges = computeEloChanges(ranking.map(r => ({
    id: r.player.userId,
    elo: eloBefore.get(r.player.userId),
    placement: r.placement,
    accuracy: r.correct / nQuestions,
    speed: Math.min(1, Math.max(0, 1 - r.avgTime / room.limitMs))
  })));

  const save = db.transaction(() => {
    const matchId = db.prepare('INSERT INTO matches (topic_id, n_questions, time_limit_s, started_at) VALUES (?,?,?,?)')
      .run(room.topic.id, nQuestions, room.timeLimit, room.startedAt).lastInsertRowid;
    const insertPlayer = db.prepare(
      'INSERT INTO match_players (match_id, user_id, placement, score, correct_count, total_questions, avg_time_ms, elo_before, elo_after) VALUES (?,?,?,?,?,?,?,?,?)'
    );
    const insertAnswer = db.prepare(
      'INSERT INTO match_answers (match_id, user_id, question_id, position, chosen_index, is_correct, time_ms, points) VALUES (?,?,?,?,?,?,?,?)'
    );
    const updateElo = db.prepare('UPDATE users SET elo = ? WHERE id = ?');

    for (const { player, placement, correct, avgTime } of ranking) {
      const { userId } = player;
      const { newElo } = eloChanges[userId];
      insertPlayer.run(matchId, userId, placement, player.score, correct, nQuestions, avgTime, eloBefore.get(userId), newElo);
      player.answers.forEach((a, position) => insertAnswer.run(
        matchId, userId, a.questionId, position, a.chosenIndex, a.isCorrect ? 1 : 0, a.timeMs, a.points
      ));
      updateElo.run(newElo, userId);
    }
    return matchId;
  });

  return { matchId: save(), userIds };
}
