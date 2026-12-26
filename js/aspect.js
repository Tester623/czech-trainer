// Aspect in context, conditional (bych / aby / kdyby) and the order of se/si/jsem/mi/to: hand-written (checked 26.12).
// Item: [sentence with ___ (just ___ for a whole-sentence choice), right answers (|), wrong options (|), Russian, rule, case (unused, 0), hint]

export const RULES = {
  proc: '<b>Несовершенный вид</b> — процесс, длительность: celý večer jsem psal, dlouho jsem čekal. Совершенный здесь не подходит: он значит результат или один законченный раз: «написал, подождал».',
  rep: '<b>Несовершенный вид</b> — повторение, привычка: každý den, často, obvykle, vždycky → piju, vstávám, pomáhal jsem. Совершенный в повторе бывает только в цепочке действий: Každé ráno si vypiju kávu a jdu do práce.',
  res: '<b>Совершенный вид</b> — одно законченное действие с результатом: napsal jsem dopis a poslal ho; konečně jsem našel práci; pomoz mi (один раз).',
  fut: 'Будущее: у <b>совершенного</b> вида — просто формы «настоящего»: udělám, pošlu, dodělám (= сделаю). <b>budu</b> + инфинитив — только с несовершенным: budu uklízet. «budu udělat» — ошибка.',
  now: 'Сейчас, в этот момент — только <b>несовершенный</b> вид: Co právě děláš? Форма совершенного вида (uděláš) означала бы будущее.',
  phase: 'После <b>začít, přestat, zůstat</b> и подобных — только несовершенный инфинитив: začal jsem číst, přestaň kouřit.',
  neg: 'Запрет (не делай!) — обычно <b>несовершенный</b> вид: Nevstupujte! Nekuř! Просьба сделать один раз — совершенный: Otevři okno.',
  motion: 'Глаголы движения: <b>jít, jet</b> — одно движение в одну сторону (сейчас, завтра: jdu, jedu, pojedu) · <b>chodit, jezdit</b> — регулярно, туда-обратно: každý den chodím, často jezdíme.',
  cond: 'Условное наклонение: форма на -l + <b>bych, bys, by, bychom, byste, by</b>: chtěl bych, mohl bys, rádi bychom. «by jsem», «jsem by» — ошибки; «bysme» — разговорное.',
  aby: '«Чтобы» = <b>aby</b> с лицом: abych, abys, aby, abychom, abyste + форма на -l: Řekla mi, abych přišel. Učím se, abych mohl… Не «aby jsem».',
  kdyby: '«Если бы» = <b>kdyby</b> с лицом: kdybych, kdybys, kdyby, kdybychom, kdybyste + форма на -l; во второй части — bych/bys…: Kdybych měl čas, pomohl bych ti.',
  order: 'Безударные слова стоят <b>вторыми</b> в предложении (после первого слова или группы), одной цепочкой в строгом порядке: 1) jsem, jsi, jsme, jste, bych, bys, by… 2) <b>se / si</b> 3) кому: mi, ti, mu, jí, nám, vám, jim 4) что/кого: ho, ji, to, je. Например: Včera jsem se mu ozval. Koupil bych ti to. Первыми в предложении они не стоят; в придаточном — сразу после союза: Chtěl, abych mu to vysvětlil. jsi + se обычно сливается в <b>ses</b>, jsi + si — в <b>sis</b> (zeptal ses; «zeptal jsi se» тоже допустимо).',
};

export const TOPICS = { asp: 'Вид глагола', cond: 'bych / aby / kdyby', order: 'Порядок слов' };
export const topicOf = rule => ({ cond: 'cond', aby: 'cond', kdyby: 'cond', order: 'order' })[rule] || 'asp';

export const ITEMS = [
  // aspect
  ['Celý večer jsem ___ dopisy.', 'psal', 'napsal|píšu|napíšu', 'Весь вечер я писал письма.', 'proc', 0, 'psát / napsat'],
  ['Dlouho jsem ___ na autobus.', 'čekal', 'počkal|čekám|počkám', 'Я долго ждал автобус.', 'proc', 0, 'čekat / počkat'],
  ['Včera jsem ___ dopis a hned ho poslal.', 'napsal', 'psal|napíšu|píšu', 'Вчера я написал письмо и сразу его отправил.', 'res', 0, 'psát / napsat'],
  ['Konečně jsem ___ celou knihu.', 'přečetl', 'četl|čtu|přečtu', 'Наконец-то я прочитал всю книгу.', 'res', 0, 'číst / přečíst'],
  ['Můžeš mi ___ s tou taškou?', 'pomoct|pomoci', 'pomáhat|pomáhám|pomůžu', 'Можешь помочь мне с этой сумкой?', 'res', 0, 'pomáhat / pomoct'],
  ['Každé ráno ___ kávu.', 'piju|piji', 'vypil|vypít|vypij', 'Каждое утро я пью кофе.', 'rep', 0, 'pít / vypít'],
  ['Obvykle ___ v sedm.', 'vstávám', 'vstát|vstal|vstaň', 'Обычно я встаю в семь.', 'rep', 0, 'vstávat / vstát'],
  ['Když jsem byl malý, často jsem ___ babičce.', 'pomáhal', 'pomoct|pomůžu|pomáhám', 'Когда я был маленьким, я часто помогал бабушке.', 'rep', 0, 'pomáhat / pomoct'],
  ['Zítra ti to ___.', 'pošlu', 'posílal|posílat|budu poslat', 'Завтра я тебе это пришлю.', 'fut', 0, 'posílat / poslat'],
  ['Za hodinu to ___.', 'udělám', 'dělám|dělal|udělal', 'Через час я это сделаю.', 'fut', 0, 'dělat / udělat'],
  ['Až ___ úkol, půjdeme ven.', 'uděláš', 'děláš|udělal|dělat', 'Когда сделаешь задание, пойдём гулять.', 'fut', 0, 'dělat / udělat'],
  ['Slibuju, že to ___ do pátku.', 'dodělám', 'dodělávám|dodělával|dodělat', 'Обещаю, что доделаю это до пятницы.', 'fut', 0, 'dodělávat / dodělat'],
  ['Zítra budu celý den ___.', 'uklízet', 'uklidit|uklízím|uklidím', 'Завтра я буду весь день убираться.', 'fut', 0, 'uklízet / uklidit'],
  ['Co právě ___?', 'děláš', 'uděláš|udělal|udělat', 'Что ты сейчас делаешь?', 'now', 0, 'dělat / udělat'],
  ['Začal jsem ___ tu knihu.', 'číst', 'přečíst|čtu|přečtu', 'Я начал читать эту книгу.', 'phase', 0, 'číst / přečíst'],
  ['Přestaň už ___!', 'kouřit', 'vykouřit|kouříš|vykouříš', 'Перестань уже курить!', 'phase', 0, 'kouřit / vykouřit'],
  ['Na trávník ___!', 'nevstupujte', 'nevstupte|vstupte|nevstoupíte', 'По газону не ходить!', 'neg', 0, 'vstupovat / vstoupit'],
  ['Prosím, ___ okno.', 'otevři|otevřete', 'otvíráš|otevřeš|otevřel', 'Пожалуйста, открой окно.', 'res', 0, 'otvírat / otevřít'],
  // motion
  ['Každý den ___ do práce pěšky.', 'chodím', 'jdu|půjdu|šel', 'Каждый день я хожу на работу пешком.', 'motion', 0, 'jít / chodit'],
  ['Teď ___ do obchodu, něco potřebuješ?', 'jdu', 'chodím|chodil|chodit', 'Я сейчас иду в магазин, тебе что-нибудь нужно?', 'motion', 0, 'jít / chodit'],
  ['Zítra ___ do Brna.', 'jedu|pojedu', 'jezdím|jezdil|jezdit', 'Завтра я еду в Брно.', 'motion', 0, 'jet / jezdit'],
  ['Často ___ na hory.', 'jezdíme', 'jedeme|pojedeme|jeli', 'Мы часто ездим в горы.', 'motion', 0, 'jet / jezdit'],
  // conditional
  ['Chtěl ___ si koupit nové auto.', 'bych', 'jsem by|by jsem|abych', 'Я бы хотел купить новую машину.', 'cond', 0, 'já'],
  ['Mohl ___ mi pomoct?', 'bys', 'by|jsi by|abys', 'Ты не мог бы мне помочь?', 'cond', 0, 'ty'],
  ['Co ___ dělali na mém místě?', 'byste', 'by|bysme|jste by', 'Что бы вы делали на моём месте?', 'cond', 0, 'vy'],
  ['Rádi ___ přišli, ale nemáme čas.', 'bychom', 'bysme|by|jsme by', 'Мы бы с радостью пришли, но у нас нет времени.', 'cond', 0, 'my'],
  ['Na tvém místě ___ to nedělal.', 'bych', 'jsem|bys|by jsem', 'На твоём месте я бы этого не делал.', 'cond', 0, 'já'],
  ['Bylo ___ dobré, kdybys přišel.', 'by', 'bych|bys|aby', 'Было бы хорошо, если бы ты пришёл.', 'cond', 0, 'to'],
  ['Kdybych to věděl, řekl ___ ti to.', 'bych', 'jsem|by|abych', 'Если бы я знал, я бы тебе сказал.', 'kdyby', 0, 'já'],
  ['___ měl čas, pomohl bych ti.', 'Kdybych', 'Kdyby jsem|Když|Jestli', 'Если бы у меня было время, я бы тебе помог.', 'kdyby', 0, 'já'],
  ['___ přišel dřív, viděl bys ho.', 'Kdybys', 'Kdyby jsi|Když|Jestli', 'Если бы ты пришёл раньше, ты бы его увидел.', 'kdyby', 0, 'ty'],
  ['Řekla mi, ___ přišel včas.', 'abych', 'aby jsem|že|bych', 'Она сказала мне, чтобы я пришёл вовремя.', 'aby', 0, 'já'],
  ['Učím se česky, ___ mohl studovat v Praze.', 'abych', 'aby jsem|bych|že', 'Я учу чешский, чтобы учиться в Праге.', 'aby', 0, 'já'],
  ['Chci, ___ to udělal ty.', 'abys', 'aby jsi|že|bys', 'Я хочу, чтобы это сделал ты.', 'aby', 0, 'ty'],
  ['Řekni mu, ___ zavolal.', 'aby', 'že|abys|bys', 'Скажи ему, чтобы он позвонил.', 'aby', 0, 'on'],
  ['Šel jsem tam, ___ ho viděl.', 'abych', 'aby jsem|bych|že', 'Я пошёл туда, чтобы его увидеть.', 'aby', 0, 'já'],
  ['Přeju si, ___ byl šťastný.', 'abys', 'aby jsi|že|bys', 'Я хочу, чтобы ты был счастлив.', 'aby', 0, 'ty'],
  // word order: choose the whole sentence
  ['___', 'Včera jsem se mu ozval.', 'Včera se jsem mu ozval.|Včera jsem mu se ozval.|Včera ozval jsem se mu.', 'Вчера я ему позвонил (дал о себе знать).', 'order'],
  ['___', 'Dám ti to zítra.', 'Dám to ti zítra.|Ti to dám zítra.|Dám zítra to ti.', 'Я тебе это дам завтра.', 'order'],
  ['___', 'Už jsem mu to řekl.', 'Už mu jsem to řekl.|Už jsem to mu řekl.|Už mu to jsem řekl.', 'Я ему это уже сказал.', 'order'],
  ['___', 'Zeptal ses ho na to?', 'Zeptal se jsi ho na to?|Zeptal ho ses na to?|Ses ho zeptal na to?', 'Ты его об этом спросил?', 'order'],
  ['___', 'Koupil bych ti to.', 'Koupil ti bych to.|Koupil bych to ti.|Bych ti to koupil.', 'Я бы тебе это купил.', 'order'],
  ['___', 'Neukázala mi to.', 'Neukázala to mi.|Mi to neukázala.|Mi neukázala to.', 'Она мне это не показала.', 'order'],
  ['___', 'Seznámili jsme se s ní v Praze.', 'Seznámili se jsme s ní v Praze.|Seznámili jsme s ní se v Praze.|Jsme se seznámili s ní v Praze.', 'Мы с ней познакомились в Праге.', 'order'],
  ['___', 'Slíbil jsem mu to.', 'Slíbil mu jsem to.|Slíbil jsem to mu.|Jsem mu to slíbil.', 'Я ему это обещал.', 'order'],
  ['___', 'Proč se na mě zlobíš?', 'Proč na mě se zlobíš?|Proč zlobíš se na mě?|Se na mě proč zlobíš?', 'Почему ты на меня злишься?', 'order'],
  ['___', 'Moc se mi to líbilo.', 'Moc mi se to líbilo.|Moc mi to se líbilo.|Se mi to moc líbilo.', 'Мне это очень понравилось.', 'order'],
  ['___', 'Zapíšu si to.', 'Zapíšu to si.|Si to zapíšu.|Si zapíšu to.', 'Я себе это запишу.', 'order'],
  ['___', 'Koupil sis to?', 'Koupil si jsi to?|Koupil to sis?|Sis to koupil?', 'Ты это себе купил?', 'order'],
  ['___', 'Pomohli bychom vám.', 'Pomohli vám bychom.|Bychom vám pomohli.|Bychom pomohli vám.', 'Мы бы вам помогли.', 'order'],
  ['___', 'Včera jsem jí to dal.', 'Včera jí jsem to dal.|Včera jsem to jí dal.|Včera to jsem jí dal.', 'Вчера я ей это отдал.', 'order'],
  ['___', 'Chtěl, abych mu to vysvětlil.', 'Chtěl, abych to mu vysvětlil.|Chtěl, aby jsem mu to vysvětlil.|Chtěl, mu abych to vysvětlil.', 'Он хотел, чтобы я ему это объяснил.', 'order'],
];

export const FORM_INFO = {
  'by jsem': 'такой формы нет: «я бы» = bych', 'jsem by': 'такой формы нет: «я бы» = bych', 'jsi by': 'такой формы нет: «ты бы» = bys',
  'jste by': 'такой формы нет: «вы бы» = byste', 'jsme by': 'такой формы нет: «мы бы» = bychom', bysme: 'разговорное, в норме — bychom',
  'aby jsem': 'такой формы нет: «чтобы я» = abych', 'aby jsi': 'такой формы нет: «чтобы ты» = abys', 'kdyby jsem': 'такой формы нет: «если бы я» = kdybych',
  'kdyby jsi': 'такой формы нет: «если бы ты» = kdybys', 'budu poslat': 'budu + совершенный вид — так не говорят', když: 'když — «когда», а нужно «если бы»', jestli: 'jestli — «если» (реальное условие), а нужно «если бы»',
};
