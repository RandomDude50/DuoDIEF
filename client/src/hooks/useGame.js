// Stato della partita in corso, aggiornato dagli eventi del server.
import { useReducer } from 'react';

const INITIAL = {
  question: null,  // ultima domanda ricevuta
  deadline: 0,     // istante in cui scade il tempo
  chosen: null,    // indice scelto dal giocatore
  answered: null,  // { answered, total }: quanti hanno già risposto
  reveal: null,    // risposta corretta e classifica parziale
  score: 0
};

function gameReducer(state, action) {
  switch (action.type) {
    case 'question':
      return {
        ...INITIAL,
        // chosenIndex e score arrivano solo dopo una riconnessione
        chosen: action.question.chosenIndex ?? null,
        score: action.question.score ?? state.score,
        question: action.question,
        deadline: Date.now() + action.question.remainingMs
      };
    case 'choose':
      return { ...state, chosen: action.index };
    case 'answered':
      return state.chosen === null ? state : { ...state, answered: action.progress };
    case 'reveal': {
      const mine = action.reveal.scoreboard.find(p => p.userId === action.userId);
      return { ...state, reveal: action.reveal, score: mine ? mine.score : state.score };
    }
    case 'reset':
      return INITIAL;
    default:
      return state;
  }
}

export const useGame = () => useReducer(gameReducer, INITIAL);
