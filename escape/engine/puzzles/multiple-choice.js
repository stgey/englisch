/* Puzzle type "multiple-choice": one or more questions with answer buttons.
   Fields: text (optional intro), questions[{ text, options[], check }] */
(function () {
  'use strict';
  ER.puzzles['multiple-choice'] = {
    render: function (body, p, api) {
      var text = api.L(p.text);
      if (text) body.appendChild(api.el('div', { class: 'p-text', html: api.md(text) }));
      var list = api.el('div', { class: 'questions' });
      body.appendChild(list);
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
