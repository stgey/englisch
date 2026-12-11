/* Puzzle type "reading": a text (with title and optional picture) and questions about it.
   Fields: article{ title, text, image }, questions[{ text, options[] | (short answer), check }] */
(function () {
  'use strict';
  ER.puzzles['reading'] = {
    render: function (body, p, api) {
      var a = api.L(p.article) || {};
      var art = api.el('article', { class: 'reading-text' }, [
        a.image ? api.el('img', { src: api.asset(a.image), alt: '' }) : null,
        a.title ? api.el('h3', {}, api.L(a.title)) : null
      ]);
      String(api.L(a.text) || '').split(/\n\s*\n/).forEach(function (para) { art.appendChild(api.el('p', { html: api.md(para) })); });
      var list = api.el('div', { class: 'questions' });
      body.appendChild(api.el('div', { class: 'reading-layout' }, [art, list]));
      var q = ER.ui.questions(list, api.L(p.questions) || [], api);
      api.action(api.t('check'), function () {
        if (!q.allAnswered()) return api.info(api.t('answerAll'));
        var r = q.check();
        if (!r.wrong) api.solved();
        else api.wrong(r.wrong < r.total ? api.t('someRight', { n: r.total - r.wrong, m: r.total }) : null, null);
      }, { icon: 'check' });
    }
  };
})();
