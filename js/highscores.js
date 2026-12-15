// Top 5 highscores, bewaard in de browser (localStorage), dus ook na herstarten van de arcadekast.
const Highscores = {
  key: 'dead-station-highscores',
  list: [],

  defaults() {
    return [
      { name: 'CPT', score: 8000, deck: 3 },
      { name: 'ENG', score: 5000, deck: 3 },
      { name: 'DOC', score: 3000, deck: 2 },
      { name: 'BOT', score: 1500, deck: 1 },
      { name: 'RAT', score: 500, deck: 1 },
    ];
  },

  load() {
    try {
      this.list = JSON.parse(localStorage.getItem(this.key)) || this.defaults();
    } catch (e) {
      this.list = this.defaults();
    }
  },

  save() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.list));
    } catch (e) {
      // geen opslag beschikbaar (bv. privévenster): dan alleen voor deze sessie
    }
  },

  qualifies(score) {
    return score > 0 && (this.list.length < 5 || score > this.list[this.list.length - 1].score);
  },

  add(name, score, deck) {
    this.list.push({ name, score, deck });
    this.list.sort((a, b) => b.score - a.score);
    this.list = this.list.slice(0, 5);
    this.save();
  },
};
