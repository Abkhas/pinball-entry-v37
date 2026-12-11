// The HUD. Every number a player sees about the case — odds, clues, the
// accusation ledger, the drain warning, the rival to beat — is written here
// from the same state the physics updates.
import { SUSPECTS, formatScore } from './suspects.js';
import { certaintyOf, strongestOf } from './clues.js';
import { rankOf } from './scoring.js';
import { CASE } from './config.js';

function el(id) {
  return document.getElementById(id);
}

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

export function createHud() {
  const dom = {
    score: el('score'),
    caseNo: el('case-no'),
    rivalName: el('rival-name'),
    rivalScore: el('rival-score'),
    rank: el('rank'),
    rankTitle: el('rank-title'),
    headline: el('headline'),
    cluePips: [...document.querySelectorAll('#clue-pips .pip')],
    clueCount: el('clue-n'),
    drainLine: el('drain-line'),
    ballNo: el('ball-no'),
    testimony: el('testimony-tick'),
    ledger: el('ledger-list'),
    toast: el('toast'),
    verdict: el('verdict'),
    verdictTitle: el('verdict-title'),
    verdictSub: el('verdict-sub'),
    verdictCost: el('verdict-cost'),
    title: el('title-card'),
    evidencePanel: el('evidence'),
    ledgerPanel: el('ledger'),
    gameover: el('gameover'),
    finalScore: el('final-score'),
    finalRank: el('final-rank'),
    rules: el('rules'),
    suspects: [...document.querySelectorAll('.suspect')].map((node) => ({
      node,
      odds: node.querySelector('[data-odds]'),
      pips: node.querySelector('[data-pips]'),
      count: node.querySelector('[data-count]'),
    })),
  };

  const cache = new Map();
  function set(key, node, value, prop = 'textContent') {
    if (cache.get(key) === value) return;
    cache.set(key, value);
    node[prop] = value;
  }

  function updateLedger(game) {
    const rows = game.score.ledger;
    dom.ledger.textContent = '';
    if (!rows.length) {
      const empty = document.createElement('div');
      empty.className = 'ledger-row';
      empty.innerHTML = '<span class="who">—</span><span class="how">NO ACCUSATIONS YET</span><span class="dmg">0</span>';
      dom.ledger.append(empty);
      return;
    }
    for (const row of rows) {
      const line = document.createElement('div');
      line.className = `ledger-row ${row.correct ? 'right' : 'wrong'}`;
      const who = document.createElement('span');
      who.className = 'who';
      who.textContent = row.accused;
      const how = document.createElement('span');
      how.className = 'how';
      how.textContent = row.correct
        ? `CASE ${String(row.caseNo).padStart(2, '0')} · CONFESSED`
        : `CASE ${String(row.caseNo).padStart(2, '0')} · ${row.burned} CLUES BURNED`;
      const dmg = document.createElement('span');
      dmg.className = 'dmg';
      dmg.textContent = row.correct ? `+${formatScore(row.delta)}` : formatScore(row.delta);
      line.append(who, how, dmg);
      dom.ledger.append(line);
    }
  }

  function update(game, dt) {
    const caseState = game.caseState;
    const score = game.score.value;
    const odds = certaintyOf(caseState);
    const strongest = strongestOf(caseState);
    const rank = rankOf(score);

    set('score', dom.score, formatScore(score));
    set('case', dom.caseNo, `CASE ${String(game.caseNumber).padStart(2, '0')} · COLD CASE 1987`);

    if (rank.next) {
      set('rival', dom.rivalName, rank.next.name);
      set('rivalscore', dom.rivalScore, formatScore(rank.next.score));
    } else {
      set('rival', dom.rivalName, 'THE BOARD');
      set('rivalscore', dom.rivalScore, 'CLEARED');
    }
    set('rank', dom.rank, `${rank.rank} OF ${rank.of}`);
    set('ranktitle', dom.rankTitle, rank.title);

    // Headline: one line, a payoff and the price of being wrong.
    let headline;
    if (caseState.solved) {
      headline = `FULL CONFESSION — ACCUSE ${SUSPECTS[caseState.culprit].name} FOR ${formatScore(SUSPECTS[caseState.culprit].payoff)}.`;
    } else if (caseState.clues.length === 0) {
      headline = `TESTIFY FOR 5 CLUES — ACCUSE FOR ${formatScore(SUSPECTS[0].payoff)}, A WRONG ACCUSATION COSTS ${formatScore(CASE.wrongPenalty)} AND ALL 5 CLUES.`;
    } else {
      const lead = SUSPECTS[strongest];
      const cluesWord = caseState.clues.length === 1 ? 'CLUE POINTS' : 'CLUES POINT';
      headline = `${caseState.clues.length} OF 5 ${cluesWord} AT ${lead.name} — ACCUSE FOR ${formatScore(lead.payoff)}, WRONG COSTS ${formatScore(CASE.wrongPenalty)} AND ALL CLUES.`;
    }
    set('headline', dom.headline, headline);

    for (let i = 0; i < dom.suspects.length; i += 1) {
      const card = dom.suspects[i];
      const pct = Math.round(odds[i] * 100);
      set(`odds${i}`, card.odds, `${pct}%`);
      const n = caseState.counts[i];
      set(`pips${i}`, card.pips, `${'●'.repeat(n)}${'·'.repeat(Math.max(0, CASE.cluesNeeded - n))}`);
      set(`count${i}`, card.count, String(n));
      const lit = caseState.clues.length > 0 && i === strongest;
      if (card.node.classList.contains('lit') !== lit) card.node.classList.toggle('lit', lit);
    }

    for (let i = 0; i < dom.cluePips.length; i += 1) {
      const on = i < caseState.clues.length;
      if (dom.cluePips[i].classList.contains('on') !== on) dom.cluePips[i].classList.toggle('on', on);
    }
    set('cluecount', dom.clueCount, String(caseState.clues.length));

    const inProgress = caseState.ballClues;
    set(
      'drain',
      dom.drainLine,
      `DRAIN LOSES ${plural(inProgress, 'CLUE', 'CLUES')} IN PROGRESS`,
    );
    set('ballno', dom.ballNo, String(game.ballNumber));
    set('testimony', dom.testimony, `${game.testimony}/3`);

    if (game.verdict) {
      const v = game.verdict;
      set('vtitle', dom.verdictTitle, v.correct ? 'CASE CLOSED' : 'WRONG ACCUSATION');
      set('vsub', dom.verdictSub, v.correct ? `${v.accused.name} CONFESSES` : `${v.accused.name} WALKS FREE`);
      set(
        'vcost',
        dom.verdictCost,
        v.correct ? `+${formatScore(v.jackpot)} · CASE ${String(v.entry.caseNo).padStart(2, '0')}` : `−${formatScore(v.penalty)} · ALL ${v.burned} CLUES BURNED`,
      );
      if (!dom.verdict.classList.contains('show')) dom.verdict.classList.add('show');
      dom.verdict.classList.toggle('wrong', !v.correct);
    } else if (dom.verdict.classList.contains('show')) {
      dom.verdict.classList.remove('show');
    }

    if (game.toast.t > 0) {
      set('toast', dom.toast, game.toast.detail ? `${game.toast.text} · ${game.toast.detail}` : game.toast.text);
      if (!dom.toast.classList.contains('show')) dom.toast.classList.add('show');
    } else if (dom.toast.classList.contains('show')) {
      dom.toast.classList.remove('show');
    }

    const titled = game.phase === 'title';
    dom.title.classList.toggle('hidden', !titled);
    dom.evidencePanel.classList.toggle('hidden', titled);
    dom.ledgerPanel.classList.toggle('hidden', titled);
    const over = game.phase === 'over';
    dom.gameover.classList.toggle('hidden', !over);
    if (over) {
      set('final', dom.finalScore, formatScore(score));
      set('finalrank', dom.finalRank, `RANK ${rank.rank} OF ${rank.of} · ${rank.title}`);
    }

    updateLedgerResponsive(game);
  }

  let ledgerKey = '';
  function updateLedgerResponsive(game) {
    const key = String(game.score.accusations);
    if (key === ledgerKey) return;
    ledgerKey = key;
    updateLedger(game);
  }

  return {
    update,
    setRules(open) {
      dom.rules.classList.toggle('hidden', !open);
    },
    rulesOpen() {
      return !dom.rules.classList.contains('hidden');
    },
  };
}
