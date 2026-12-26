// Translation from Russian with typing: short phrases on government, prepositions, pronouns, numerals, aspect and word order.
// Item: [Russian, Czech variants separated by | (inside a variant [a/b] = either word), what the phrase trains].
// Checking ignores case and punctuation; the learner can still mark their own version as right.

export const ITEMS = [
  // government
  ['Я жду тебя у входа.', 'čekám na tebe u vchodu|u vchodu na tebe čekám|čekám u vchodu na tebe', 'čekat na + 4: ждать кого — čekat na koho'],
  ['Я спросил учителя.', '[zeptal/zeptala] jsem se učitele|učitele jsem se [zeptal/zeptala]', 'zeptat se + 2: спросить кого — zeptat se koho (2. п.)'],
  ['Я боюсь собак.', 'bojím se psů|psů se bojím|mám strach ze psů|ze psů mám strach', 'bát se + 2: бояться кого/чего'],
  ['Помоги мне, пожалуйста.', 'pomoz mi, prosím|prosím, pomoz mi|pomoz mi, prosím tě|prosím tě, pomoz mi', 'pomoct + 3: помочь кому → mi'],
  ['Я участвовал в конференции.', '[zúčastnil/zúčastnila] jsem se konference|konference jsem se [zúčastnil/zúčastnila]|[účastnil/účastnila] jsem se konference', 'zúčastnit se + 2: без предлога, «чего»'],
  ['Она интересуется историей.', 'zajímá se o historii|o historii se zajímá|ona se zajímá o historii', 'zajímat se o + 4: интересоваться чем → o co'],
  ['Я с нетерпением жду выходных.', 'těším se na víkend|na víkend se těším|už se těším na víkend|nemůžu se dočkat víkendu', 'těšit se na + 4: с радостью ждать'],
  ['Кто заботится о детях?', 'kdo se stará o děti|kdo se o děti stará|kdo pečuje o děti', 'starat se o + 4: заботиться о ком → o koho'],
  ['Я думаю о тебе.', 'myslím na tebe|na tebe myslím', 'myslet na + 4: думать о ком → na koho'],
  ['Я тебе не верю.', 'nevěřím ti|já ti nevěřím|tobě nevěřím|já ti nevěřím', 'věřit + 3: верить кому → ti'],
  ['Спасибо за помощь.', '[děkuji/děkuju/díky] za pomoc|[děkuji/děkuju] [ti/vám] za pomoc|díky moc za pomoc', 'děkovat za + 4'],
  ['Он играет на гитаре.', 'hraje na [kytaru/kytaře]|na [kytaru/kytaře] hraje', 'hrát na kytaru (4. п., чаще) / na kytaře (6. п., тоже можно)'],
  ['Мы играем в футбол.', 'hrajeme fotbal|fotbal hrajeme', 'hrát + 4: играть во что — без предлога'],
  ['Это зависит от погоды.', '[záleží/závisí] to na počasí|to [záleží/závisí] na počasí', 'záležet / záviset na + 6: зависеть от чего → na čem'],
  ['Я договорился с ним о цене.', '[dohodl/dohodla] jsem se s ním na ceně|na ceně jsem se s ním [dohodl/dohodla]|[domluvil/domluvila] jsem se s ním na ceně|na ceně jsem se s ním [domluvil/domluvila]', 'dohodnout se na + 6: договориться о чём → na čem'],
  ['Я к этому привык.', '[zvykl/zvykla] jsem si na to|na to jsem si [zvykl/zvykla]|jsem na to [zvyklý/zvyklá]|[zvykl/zvykla] jsem si na tohle|na tohle jsem si [zvykl/zvykla]', 'zvyknout si na + 4'],
  ['Он убедил меня в этом.', 'přesvědčil mě o tom|o tom mě přesvědčil|přesvědčil mne o tom|o tom mne přesvědčil|on mě o tom přesvědčil|on mě přesvědčil o tom', 'přesvědčit o + 6: убедить в чём → o čem'],
  ['Ей нравится эта книга.', 'líbí se jí [ta/tahle/tato] kniha|[ta/tahle/tato] kniha se jí líbí', 'líbit se + 3: нравиться кому → jí'],
  ['Мне холодно.', 'je mi zima|mně je zima', 'je mi zima — «мне холодно» (обычно zima; je mi studeno — реже)'],
  ['Я скучаю по дому.', 'stýská se mi po [domově/domovu]|po [domově/domovu] se mi stýská|chybí mi domov', 'stýská se mi (кому — 3. п.) po + 6: скучать по чему'],
  // prepositions
  ['Я живу в Праге.', '[bydlím/žiju/žiji] v Praze|v Praze [bydlím/žiju/žiji]', 'v + 6: где?'],
  ['Завтра я еду в Прагу.', 'zítra [jedu/pojedu] do Prahy|do Prahy [jedu/pojedu] zítra|zítra do Prahy [jedu/pojedu]|[jedu/pojedu] zítra do Prahy|[jedu/pojedu] do Prahy zítra', 'do + 2: в город (куда?) — do Prahy, не «v Prahu»'],
  ['Она работает на почте.', 'pracuje na poště|na poště pracuje', 'na + 6: na poště, na nádraží, na úřadě'],
  ['Я иду к врачу.', 'jdu k [doktorovi/lékaři/lékařovi]|jdu za [doktorem/lékařem]', 'k + 3 (или jít za + 7: к человеку)'],
  ['Я был у бабушки.', '[byl/byla] jsem u babičky|u babičky jsem [byl/byla]', 'u + 2: у кого'],
  ['Кофе без молока, пожалуйста.', '[kávu/kafe] bez mléka, prosím|prosím, [kávu/kafe] bez mléka', 'bez + 2; кофе в 4. п.: kávu'],
  ['Я иду в кино с другом.', 'jdu do kina s [kamarádem/přítelem]|jdu s [kamarádem/přítelem] do kina|s [kamarádem/přítelem] jdu do kina|do kina jdu s [kamarádem/přítelem]', 'do + 2, s + 7'],
  ['После обеда я сплю.', 'po obědě spím|spím po obědě', 'po + 6: после чего'],
  ['Машина стоит перед домом.', 'auto stojí před domem|před domem stojí auto', 'před + 7: где?'],
  ['Я вернусь через час.', 'vrátím se za hodinu|za hodinu se vrátím|za hodinu jsem zpátky|budu zpátky za hodinu', 'za + 4: через (время)'],
  ['Положи книгу на стол.', '[polož/dej] knihu na stůl|[polož/dej] na stůl knihu', 'na + 4: куда?'],
  ['Книга лежит на столе.', 'kniha leží na stole|na stole leží kniha', 'na + 6: где?'],
  ['Мы говорили о фильме.', '[mluvili/mluvily] jsme o filmu|o filmu jsme [mluvili/mluvily]|[bavili/bavily] jsme se o filmu|o filmu jsme se [bavili/bavily]|[povídali/povídaly] jsme si o filmu|o filmu jsme si [povídali/povídaly]', 'o + 6: о чём'],
  // pronouns
  ['Дай мне это.', 'dej mi to|dej mi tohle|dej mně to', 'mi — краткая форма 3. п.; порядок: mi перед to'],
  ['Я его вчера видел.', 'včera jsem ho [viděl/viděla]|[viděl/viděla] jsem ho včera', 'ho — 4. п.; порядок: jsem ho'],
  ['Я пошёл туда с ней.', '[šel/šla] jsem tam s ní|s ní jsem tam [šel/šla]', 's ní — после предлога n-форма'],
  ['Приходи ко мне.', '[přijď/pojď] ke mně|přijď za mnou', 'ke mně — 3. п., после предлога полная форма'],
  ['Без него мы не справимся.', 'bez [něj/něho] to nezvládneme|bez [něj/něho] si neporadíme|bez [něj/něho] se neobejdeme|bez [něj/něho] to nedáme', 'bez něj / bez něho — n-форма после предлога'],
  ['Он думает только о себе.', 'myslí [jen/jenom/pouze] na sebe|[jen/jenom/pouze] na sebe myslí', 'myslet na + 4 → na sebe (возвратное)'],
  ['Петр ищет свои ключи.', 'Petr hledá [své/svoje] klíče', 'svůj — владелец = подлежащее'],
  ['Я знаю Карла и его жену.', 'znám Karla [a/i] jeho [ženu/manželku]', 'jeho — владелец не подлежащее'],
  // numerals
  ['У меня два брата.', 'mám dva bratry', 'dva + 4. п. мн. ч.'],
  ['У меня две сестры.', 'mám dvě sestry', 'dvě — ж. р.'],
  ['В классе пять студентов.', 've třídě je pět [studentů/žáků]', 'pět + 2. п. мн. ч.; ve třídě'],
  ['Я жил там пять лет.', '[bydlel/žil/bydlela/žila] jsem tam pět let|pět let jsem tam [bydlel/žil/bydlela/žila]', 'pět let — 2. п. мн. ч.'],
  ['Он приехал с двумя друзьями.', 'přijel se dvěma [kamarády/přáteli]|on přijel se dvěma [kamarády/přáteli]|se dvěma [kamarády/přáteli] přijel', 'se dvěma + 7. п. мн. ч.'],
  ['Два года назад я был в Праге.', 'před dvěma [lety/roky] jsem [byl/byla] v Praze|[byl/byla] jsem v Praze před dvěma [lety/roky]|v Praze jsem [byl/byla] před dvěma [lety/roky]', 'před + 7: před dvěma lety'],
  ['Пришло десять человек.', 'přišlo deset lidí|deset lidí přišlo', 'deset + 2. п. мн.; глагол в ср. р. ед. ч.: přišlo'],
  // aspect, conditional, word order
  ['Я бы хотел кофе.', '[chtěl/chtěla] bych [kávu/kafe]|[dal/dala] bych si [kávu/kafe]|[chtěl/chtěla] bych si dát [kávu/kafe]', 'bych — «я бы»'],
  ['Ты не мог бы мне помочь?', '[mohl/nemohl/mohla/nemohla] bys mi [pomoct/pomoci]', 'bys — «ты бы»; порядок: bys mi'],
  ['Если бы у меня было время, я бы пошёл.', 'kdybych měl čas, šel bych|kdybych měla čas, šla bych|kdybych měl čas, tak bych šel|kdybych měla čas, tak bych šla|kdybych měl čas, šel bych tam|kdybych měla čas, šla bych tam|kdybych měl čas, tak bych tam šel|kdybych měla čas, tak bych tam šla', 'kdybych … bych'],
  ['Она сказала, чтобы я пришёл.', 'řekla [mi/], abych [přišel/přišla]|řekla [mi/], ať přijdu|ona mi řekla, abych [přišel/přišla]', 'abych + форма на -l'],
  ['Завтра я тебе это пришлю.', 'zítra ti to pošlu|pošlu ti to zítra|to ti pošlu zítra', 'совершенный вид = будущее: pošlu'],
  ['Весь вечер я читал.', 'celý večer jsem [četl/četla]|[četl/četla] jsem celý večer', 'несовершенный вид: процесс'],
  ['Я каждый день хожу на работу.', 'každý den chodím do práce|do práce chodím každý den|chodím do práce každý den|chodím každý den do práce', 'chodit — регулярно; do práce'],
  ['Вчера я ему позвонил.', 'včera jsem mu [zavolal/volal/zavolala/volala]|[zavolal/volal/zavolala/volala] jsem mu včera', 'порядок: jsem mu'],
  ['Мне это очень понравилось.', '[moc/velmi/hodně] se mi to líbilo|to se mi [moc/velmi/hodně] líbilo|líbilo se mi to [moc/velmi/hodně]', 'порядок: se mi to'],
  ['Ты спросил его об этом?', '[zeptal/ptal/zeptala/ptala] ses ho na to|[zeptal/zeptala] jsi se ho na to|[ptal/ptala] jsi se ho na to', 'zeptat se koho na co; jsi + se = ses'],
  ['Мы познакомились в Праге.', 'seznámili jsme se v Praze|v Praze jsme se seznámili|[poznali/poznaly] jsme se v Praze|v Praze jsme se [poznali/poznaly]|seznámily jsme se v Praze|v Praze jsme se seznámily', 'порядок: jsme se'],
];

// the right answer to show: first variant, first word of each [..], capital letter + the Russian end mark
export const shown = item => { const v = shownAll(item)[0]; const r = item[0].trim(); return v + (/[…,]$|\.\.\.$/.test(r) || /[,:]$/.test(v) ? '' : r.endsWith('?') ? '?' : r.endsWith('!') ? '!' : '.'); };
export const shownAll = item => item[1].split('|').flatMap(expand).map(v => v.replace(/ +/g, ' ').replace(/ ,/g, ',')).map(v => v[0].toUpperCase() + v.slice(1));
const SPLIT = /\[([^\]]+)\]/;
function expand(v) {
  const m = v.match(SPLIT);
  if (!m) return [v];
  return m[1].split('/').flatMap(x => expand(v.replace(m[0], x)));
}
export const norm = s => s.toLowerCase().replace(/[.,!?;:„“"…–—()-]/g, ' ').replace(/\s+/g, ' ').trim();
const CLITIC = new Set('jsem jsi jsme jste bych bys by bychom byste se si ses sis mi ti mu jí ho mě tě to nám vám jim je'.split(' '));
const SUBJ = { 'Я': 'já', 'Ты': 'ty', 'Он': 'on', 'Она': 'ona', 'Мы': 'my' };
// the first ones line up with shownAll; after them the same with the subject pronoun written out (ona se zajímá…)
export const variants = item => {
  const base = shownAll(item).map(norm), sub = SUBJ[item[0].split(/[ ,]/)[0]];
  // only where no clitic would have to move (with a subject first, se/mi/jsem go right after it)
  return sub ? base.concat(base.filter(v => !v.startsWith(sub + ' ') && !v.split(' ').some(w => CLITIC.has(w))).map(v => sub + ' ' + v)) : base;
};
