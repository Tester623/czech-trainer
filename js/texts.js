// Reading texts for the Чтение section: hand-written, checked.
export const TEXTS = [
  // ───────────────────────── B1 ─────────────────────────
  {
    id: 'kolej',
    level: 'B1',
    title: 'Život na koleji',
    topic: 'Учёба',
    text: `Jmenuji se Marta a od září studuji ekonomii v Brně. Protože pocházím z malé vesnice na Vysočině, rozhodla jsem se bydlet na koleji. Bydlím ve dvoulůžkovém pokoji se spolubydlící Petrou, která studuje medicínu.

Na začátku jsem se trochu bála, že si nebudeme rozumět. Petra totiž chodí spát brzy a vstává v šest ráno, zatímco já se nejlépe učím večer. Nakonec jsme se ale dohodly: po desáté hodině svítím jen malou lampičkou a pracuji se sluchátky.

Kuchyňka je společná pro celé patro, takže se v ní večer potkává hodně lidí. Někdy je to nepříjemné, protože se na sporák musí čekat. Na druhou stranu jsem tam poznala spoustu kamarádů z různých zemí.

Kolej má i další výhody: kolejné je mnohem nižší než nájem v soukromém bytě a na fakultu to mám pěšky jen deset minut. Až budu ve třetím ročníku, možná se přestěhuji do podnájmu. Zatím jsem ale spokojená.`,
    ru: 'Студентка Марта живёт в общежитии в Брно с соседкой-медиком. Она рассказывает, как они договорились о режиме дня, о плюсах и минусах общей кухни и о том, почему общежитие ей выгодно.',
    q: [
      ['Proč se Marta rozhodla bydlet na koleji?', ['Protože jí to doporučila Petra', 'Protože pochází z malé vesnice na Vysočině', 'Protože chtěla bydlet se sestrou', 'Protože kolej je přímo v budově fakulty'], 1, 'В тексте: «Protože pocházím z malé vesnice na Vysočině, rozhodla jsem se…».'],
      ['Jak spolubydlící vyřešily rozdílný denní režim?', ['Marta se učí v knihovně', 'Petra se přestěhovala do jiného pokoje', 'Večer Marta svítí jen lampičkou a pracuje se sluchátky', 'Obě chodí spát v deset hodin'], 2, '«po desáté hodině svítím jen malou lampičkou a pracuji se sluchátky».'],
      ['Co je na společné kuchyňce někdy nepříjemné?', ['Musí se čekat na sporák', 'Je večer zavřená', 'Nikdo v ní neuklízí', 'Je jen pro studenty medicíny'], 0, '«Někdy je to nepříjemné, protože se na sporák musí čekat».'],
      ['Petra studuje stejný obor jako Marta.', ['Pravda', 'Nepravda'], 1, 'Марта изучает «ekonomii», а Петра — «studuje medicínu».'],
      ['Nájem na koleji je nižší než v soukromém bytě.', ['Pravda', 'Nepravda'], 0, '«kolejné je mnohem nižší než nájem v soukromém bytě».'],
    ],
    gloss: [
      ['dvoulůžkovém pokoji', 'двухместной комнате'],
      ['spolubydlící', 'соседкой по комнате'],
      ['si nebudeme rozumět', 'не найдём общий язык'],
      ['zatímco', 'тогда как, в то время как'],
      ['dohodly', 'договорились'],
      ['svítím', 'включаю свет, свечу'],
      ['lampičkou', 'настольной лампой'],
      ['sluchátky', 'наушниками'],
      ['Kuchyňka', 'кухонька (общая кухня)'],
      ['patro', 'этаж'],
      ['sporák', 'плита'],
      ['nájem', 'арендная плата'],
      ['ročníku', 'курсе (год обучения)'],
      ['podnájmu', 'съёмное жильё (поднаём)'],
    ],
  },
  {
    id: 'trhy',
    level: 'B1',
    title: 'Sobota na farmářských trzích',
    topic: 'Еда и покупки',
    text: `Každou sobotu ráno se náměstí v našem městě promění v rušné tržiště. Od osmi do jedné hodiny tu místní zemědělci prodávají zeleninu, ovoce, sýry, med i čerstvé pečivo. Farmářské trhy jsou stále oblíbenější, i když bývají dražší než supermarkety.

Paní Novotná, která na trhy chodí pravidelně, říká: „Vím, odkud zboží pochází, a můžu si s prodavačem popovídat. V supermarketu mi nikdo neporadí, jak dlouho vydrží kozí sýr.“

Prodejci si pochvalují, že zákazníci jsou ochotni zaplatit víc za kvalitu. Pan Malý, který pěstuje brambory a cibuli, ale upozorňuje, že v zimě je zájem menší. Proto prodává také přes internet a jednou týdně zboží rozváží zákazníkům domů.

Pořadatelé letos poprvé zakázali igelitové tašky. Kdo si nepřinese vlastní tašku, může si na místě koupit látkovou za třicet korun. Většina návštěvníků s tímto pravidlem souhlasí, někteří starší lidé si však stěžují, že na novinku nebyli předem upozorněni.`,
    ru: 'Репортаж о субботнем фермерском рынке: почему покупатели готовы платить больше, как продавцы справляются с зимой и почему запретили полиэтиленовые пакеты.',
    q: [
      ['Kdy se trhy konají?', ['Každou neděli odpoledne', 'Každou sobotu od osmi do jedné hodiny', 'Každý den kromě neděle', 'Jednou za měsíc v sobotu'], 1, '«Každou sobotu ráno…» и «Od osmi do jedné hodiny».'],
      ['Proč paní Novotná nakupuje na trzích?', ['Protože jsou levnější než supermarket', 'Protože bydlí přímo na náměstí', 'Protože tam prodává její soused', 'Protože ví, odkud zboží pochází, a může si s prodavačem popovídat'], 3, '«Vím, odkud zboží pochází, a můžu si s prodavačem popovídat».'],
      ['Jak pan Malý reaguje na menší zájem v zimě?', ['Prodává i přes internet a zboží rozváží', 'V zimě zvyšuje ceny', 'V zimě vůbec neprodává', 'Začal pěstovat jinou zeleninu'], 0, '«Proto prodává také přes internet a … rozváží».'],
      ['Na trzích se letos nesmějí používat igelitové tašky.', ['Pravda', 'Nepravda'], 0, '«Pořadatelé letos poprvé zakázali igelitové tašky».'],
      ['Farmářské trhy bývají levnější než supermarkety.', ['Pravda', 'Nepravda'], 1, 'Наоборот: «bývají dražší než supermarkety».'],
    ],
    gloss: [
      ['promění', 'превращается'],
      ['rušné tržiště', 'оживлённый рынок'],
      ['zemědělci', 'фермеры, земледельцы'],
      ['pečivo', 'выпечка, хлеб'],
      ['popovídat', 'поболтать'],
      ['vydrží', 'хранится (не испортится)'],
      ['si pochvalují', 'хвалят, довольны'],
      ['ochotni', 'готовы (согласны)'],
      ['pěstuje', 'выращивает'],
      ['rozváží', 'развозит'],
      ['Pořadatelé', 'организаторы'],
      ['igelitové tašky', 'полиэтиленовые пакеты'],
      ['látkovou', 'матерчатую (сумку)'],
      ['stěžují', 'жалуются'],
    ],
  },
  {
    id: 'lekar',
    level: 'B1',
    title: 'E-mail kamarádce: U lékaře',
    topic: 'Здоровье',
    text: `Ahoj Jano,

promiň, že jsem se tak dlouho neozvala. Minulý týden jsem byla nemocná. V sobotu ráno mě bolelo v krku a měla jsem horečku skoro třicet devět stupňů. Protože jsem tady v Olomouci ještě neměla praktického lékaře, nevěděla jsem, kam mám jít.

Nakonec mi spolužačka poradila, ať jdu na pohotovost do nemocnice. V čekárně sedělo asi dvacet dalších pacientů, takže jsem musela čekat skoro dvě hodiny. Lékařka ale byla moc milá. Prohlédla mě, změřila mi tlak a řekla, že mám angínu. Předepsala mi antibiotika a doporučila mi, abych zůstala aspoň pět dní v posteli.

Léky jsem si hned vyzvedla v lékárně. Díky pojištění jsem za ně zaplatila jen sto korun. Teď už je mi mnohem lépe, ale pořád ještě kašlu.

Mám pro tebe jednu radu: zaregistruj se u praktického lékaře co nejdřív, dokud jsi zdravá. Já to udělám hned příští týden.

Měj se hezky,
Lucie`,
    ru: 'Люси пишет подруге, что заболела ангиной, пошла в дежурный пункт больницы, потому что у неё ещё нет терапевта, и советует заранее зарегистрироваться у врача.',
    q: [
      ['Proč Lucie nevěděla, kam má jít?', ['Protože nemocnice byla zavřená', 'Protože v Olomouci ještě neměla praktického lékaře', 'Protože neměla zdravotní pojištění', 'Protože ji spolužačka poslala jinam'], 1, '«Protože jsem tady v Olomouci ještě neměla praktického lékaře».'],
      ['Co lékařka zjistila?', ['Že má Lucie chřipku', 'Že má Lucie vysoký tlak', 'Že je Lucie zdravá', 'Že má Lucie angínu'], 3, '«řekla, že mám angínu».'],
      ['Co Lucie radí Janě?', ['Aby si koupila léky do zásoby', 'Aby chodila jen na pohotovost', 'Aby se co nejdřív zaregistrovala u praktického lékaře', 'Aby si každý den měřila tlak'], 2, '«zaregistruj se u praktického lékaře co nejdřív».'],
      ['Na pohotovosti Lucie čekala skoro dvě hodiny.', ['Pravda', 'Nepravda'], 0, '«jsem musela čekat skoro dvě hodiny».'],
      ['Lucie už je úplně zdravá.', ['Pravda', 'Nepravda'], 1, 'Ей лучше, но «pořád ještě kašlu».'],
    ],
    gloss: [
      ['neozvala', 'не давала о себе знать'],
      ['bolelo v krku', 'болело горло'],
      ['horečku', 'жар, высокую температуру'],
      ['praktického lékaře', 'терапевта (участкового врача)'],
      ['pohotovost', 'неотложную помощь (дежурный пункт)'],
      ['Prohlédla', 'осмотрела'],
      ['změřila mi tlak', 'измерила мне давление'],
      ['angínu', 'ангину'],
      ['Předepsala', 'выписала (назначила)'],
      ['vyzvedla', 'забрала (получила)'],
      ['pojištění', 'страховке'],
      ['kašlu', 'кашляю'],
      ['co nejdřív', 'как можно скорее'],
    ],
  },
  {
    id: 'vlak',
    level: 'B1',
    title: 'Vlakem z Prahy do Brna',
    topic: 'Транспорт',
    text: `Do Brna jezdím za rodiči zhruba jednou za měsíc. Dřív jsem jezdil autobusem, ale poslední dobou dávám přednost vlaku. Cesta trvá asi dvě a půl hodiny, tedy podobně jako autobusem, ale ve vlaku se dá pohodlně pracovat nebo číst.

Jízdenku si vždycky kupuji přes aplikaci v mobilu. Když ji koupím aspoň týden předem, je výrazně levnější. Jako student mám navíc slevu. Když jízdenku předem koupit nestihnu, pořídím si ji v aplikaci i těsně před odjezdem. Místenku si rezervuji hlavně v pátek odpoledne, kdy bývají vlaky plné.

Minulý měsíc jsem ale měl smůlu. Kvůli opravě trati jsme museli v Pardubicích přestoupit na náhradní autobusovou dopravu a do Brna jsme dorazili s hodinovým zpožděním. Průvodčí se nám omlouval a dopravce nám později vrátil část jízdného.

Přesto jsem s vlakem spokojený. Je to pohodlnější než sedět několik hodin za volantem a navíc je to šetrnější k životnímu prostředí.`,
    ru: 'Студент рассказывает, почему ездит к родителям в Брно поездом, как экономит на билетах и что случилось, когда из-за ремонта путей пришлось пересесть на автобус.',
    q: [
      ['Proč autor dává přednost vlaku?', ['Protože vlak je mnohem rychlejší než autobus', 'Protože ve vlaku může pohodlně pracovat nebo číst', 'Protože autobusy do Brna nejezdí', 'Protože jezdí vlakem zadarmo'], 1, '«ve vlaku se dá pohodlně pracovat nebo číst»; по времени — «podobně jako autobusem».'],
      ['Kdy si autor rezervuje místenku?', ['Pokaždé, když jede vlakem', 'Nikdy, vlaky nebývají plné', 'Jen když jede s rodiči', 'Hlavně v pátek odpoledne'], 3, '«Místenku si rezervuji hlavně v pátek odpoledne».'],
      ['Co se stalo minulý měsíc?', ['Autor zmeškal vlak', 'Kvůli opravě trati musel přestoupit na autobus a přijel o hodinu později', 'Autor ztratil jízdenku', 'Vlak byl zrušen a autor zůstal v Praze'], 1, '«přestoupit na náhradní autobusovou dopravu … s hodinovým zpožděním».'],
      ['Jízdenka koupená aspoň týden předem je levnější.', ['Pravda', 'Nepravda'], 0, '«Když ji koupím aspoň týden předem, je výrazně levnější».'],
      ['Dopravce cestujícím nevrátil žádné peníze.', ['Pravda', 'Nepravda'], 1, '«dopravce nám později vrátil část jízdného».'],
    ],
    gloss: [
      ['dávám přednost', 'отдаю предпочтение'],
      ['předem', 'заранее'],
      ['výrazně', 'значительно'],
      ['Místenku', 'бронь места (билет с местом)'],
      ['smůlu', 'невезение'],
      ['opravě trati', 'ремонту путей'],
      ['přestoupit', 'пересесть'],
      ['náhradní autobusovou dopravu', 'заменяющий автобус'],
      ['zpožděním', 'опозданием'],
      ['Průvodčí', 'кондуктор, контролёр в поезде'],
      ['dopravce', 'перевозчик'],
      ['jízdného', 'стоимости проезда'],
      ['za volantem', 'за рулём'],
      ['šetrnější', 'бережнее, экологичнее'],
    ],
  },

  // ───────────────────────── B2 ─────────────────────────
  {
    id: 'pohovor',
    level: 'B2',
    title: 'Jak uspět u pracovního pohovoru',
    topic: 'Работа',
    text: `Personalistka Kateřina Dvořáková se náboru zaměstnanců věnuje už přes patnáct let. Zeptali jsme se jí, čím mohou uchazeči zaujmout a čeho by se naopak měli vyvarovat.

Jaké chyby uchazeči dělají nejčastěji?
Mnoho lidí se na pohovor vůbec nepřipraví. Nevědí, čím se naše firma zabývá, a na otázku, proč se k nám hlásí, odpovídají obecnými frázemi. Kdyby před pohovorem věnovali aspoň půl hodiny našim webovým stránkám, udělali by mnohem lepší dojem.

Záleží na oblečení?
Méně, než si lidé myslí. Oblek není nutný, pokud se nehlásíte například do banky. Důležité je, abyste působili upraveně a cítili se dobře. Pokud si nejste jistí, zeptejte se předem, jaký styl oblékání je ve firmě běžný.

Jak mluvit o svých slabých stránkách?
Upřímně, ale rozumně. Nikdo není dokonalý a my to víme. Uchazeč, který tvrdí, že žádné slabiny nemá, působí nedůvěryhodně. Lepší je zmínit konkrétní nedostatek a vysvětlit, co děláte pro to, abyste ho odstranili.

Smí se uchazeč ptát na plat?
Určitě, ale ne hned v první větě. Ideální je počkat, až toto téma otevře personalista, nebo se zeptat ke konci rozhovoru. Doporučuji mít představu o tom, kolik se v oboru obvykle vydělává.

Co nakonec rozhoduje?
U juniorních pozic často motivace a ochota se učit. Odborné znalosti se dají doplnit, zato přístup k práci se mění jen velmi těžko.`,
    ru: 'Интервью с HR-специалисткой: типичные ошибки кандидатов, дресс-код, как говорить о слабых сторонах и о зарплате и что решает при приёме на младшие позиции.',
    q: [
      ['Co by podle Dvořákové pomohlo uchazečům udělat lepší dojem?', ['Drahý oblek', 'Seznámit se předem s webovými stránkami firmy', 'Dlouhý seznam certifikátů', 'Zeptat se hned na začátku na plat'], 1, '«Kdyby před pohovorem věnovali aspoň půl hodiny našim webovým stránkám…».'],
      ['Jak by měl uchazeč mluvit o slabých stránkách?', ['Měl by tvrdit, že žádné nemá', 'Měl by se tomuto tématu vyhnout', 'Měl by zmínit konkrétní nedostatek a říct, jak na něm pracuje', 'Měl by mluvit jen o svých silných stránkách'], 2, '«zmínit konkrétní nedostatek a vysvětlit, co děláte…».'],
      ['Co podle ní rozhoduje u juniorních pozic?', ['Diplom z prestižní univerzity', 'Délka praxe', 'Doporučení od bývalého zaměstnavatele', 'Motivace a ochota se učit'], 3, '«U juniorních pozic často motivace a ochota se učit».'],
      ['Podle personalistky je oblek povinný na každý pohovor.', ['Pravda', 'Nepravda'], 1, '«Oblek není nutný, pokud se nehlásíte například do banky».'],
      ['Uchazeč se smí zeptat na plat, ale neměl by tím začínat.', ['Pravda', 'Nepravda'], 0, '«Určitě, ale ne hned v první větě».'],
    ],
    gloss: [
      ['Personalistka', 'HR-специалистка, кадровик'],
      ['náboru zaměstnanců', 'подбору персонала'],
      ['uchazeči', 'кандидаты, соискатели'],
      ['zaujmout', 'заинтересовать, произвести впечатление'],
      ['vyvarovat', 'избегать'],
      ['hlásí', 'подаются (претендуют на место)'],
      ['dojem', 'впечатление'],
      ['působili upraveně', 'выглядели опрятно'],
      ['slabiny', 'слабые места'],
      ['nedůvěryhodně', 'неубедительно, не вызывая доверия'],
      ['nedostatek', 'недостаток'],
      ['odstranili', 'устранили'],
      ['v oboru', 'в отрасли'],
      ['zato', 'зато'],
    ],
  },
  {
    id: 'byt',
    level: 'B2',
    title: 'Dopis pronajímateli',
    topic: 'Жильё',
    text: `Vážený pane Horáku,

obracím se na Vás ve věci bytu v Křížové ulici, který si od Vás pronajímám od loňského března. Již dvakrát jsem Vás telefonicky informoval o tom, že v koupelně neustále kape baterie a že se v rohu ložnice objevila plíseň. Při posledním hovoru jste mi slíbil, že do konce října pošlete instalatéra. Bohužel se tak dosud nestalo.

Plíseň se mezitím rozšířila i na zeď za skříní a na části uloženého oblečení se už objevily skvrny. Pravidelně větrám a topím, jak jste mi doporučoval, a proto se domnívám, že příčinou je vlhkost ve zdivu, nikoli způsob užívání bytu. Podle nájemní smlouvy je odstranění podobných vad povinností pronajímatele.

Rád bych Vás proto požádal, abyste opravu zajistil nejpozději do 30. listopadu. Pokud by Vám to vyhovovalo, mohu být v bytě kterýkoli všední den po šestnácté hodině. Pokud opravu do tohoto termínu nezajistíte, byl bych nucen nechat závadu opravit sám a požadovat po Vás náhradu nákladů, což by pro nás oba bylo nepříjemné.

Zároveň bych se chtěl zeptat na vyúčtování služeb za loňský rok, které jsem měl podle smlouvy obdržet do konce dubna. Dosud jsem žádné nedostal.

Děkuji za pochopení a těším se na Vaši odpověď.

S pozdravem
Tomáš Beneš`,
    ru: 'Официальное письмо арендатора хозяину квартиры: протекающий смеситель и плесень до сих пор не устранены; арендатор ставит срок и спрашивает о расчёте за услуги.',
    q: [
      ['Na jaké problémy si Tomáš stěžuje?', ['Nefunguje topení a je rozbité okno', 'V koupelně kape baterie a v ložnici je plíseň', 'Sousedé jsou hluční a sklep je vlhký', 'Nefunguje zvonek ani lednička'], 1, '«v koupelně neustále kape baterie … v rohu ložnice objevila plíseň».'],
      ['Co je podle Tomáše příčinou plísně?', ['Nedostatečné větrání', 'To, že málo topí', 'Vlhkost ve zdivu', 'Kapající baterie'], 2, '«se domnívám, že příčinou je vlhkost ve zdivu».'],
      ['Co Tomáš udělá, pokud pronajímatel opravu do 30. listopadu nezajistí?', ['Vypoví nájemní smlouvu', 'Přestane platit nájem', 'Obrátí se na soud', 'Nechá závadu opravit sám a bude chtít náhradu nákladů'], 3, '«nechat závadu opravit sám a požadovat po Vás náhradu nákladů».'],
      ['Pronajímatel už jednou instalatéra poslal, ale ten problém nevyřešil.', ['Pravda', 'Nepravda'], 1, 'Сантехника обещали, но «Bohužel se tak dosud nestalo».'],
      ['Tomáš dosud nedostal vyúčtování služeb za loňský rok.', ['Pravda', 'Nepravda'], 0, '«Dosud jsem žádné nedostal».'],
    ],
    gloss: [
      ['obracím se na Vás', 'обращаюсь к Вам'],
      ['ve věci', 'по вопросу, касательно'],
      ['pronajímám', 'снимаю (арендую)'],
      ['kape baterie', 'капает смеситель'],
      ['plíseň', 'плесень'],
      ['instalatéra', 'сантехника'],
      ['dosud', 'до сих пор'],
      ['větrám', 'проветриваю'],
      ['zdivu', 'кладке стен'],
      ['nikoli', 'а не, отнюдь не'],
      ['vad', 'дефектов'],
      ['zajistil', 'обеспечили (организовали)'],
      ['všední den', 'будний день'],
      ['vyúčtování služeb', 'расчёт за коммунальные услуги'],
    ],
  },
  {
    id: 'vedra',
    level: 'B2',
    title: 'Města se připravují na horká léta',
    topic: 'Экология',
    text: `Letní vedra už v českých městech nejsou výjimkou. Teploty nad třicet stupňů přicházejí častěji a trvají déle než před dvaceti lety. Nejhůře jsou na tom hustě zastavěné čtvrti, kde asfalt a beton přes den akumulují teplo a v noci ho pomalu uvolňují. Odborníci tento jev nazývají tepelným ostrovem.

Radnice proto hledají způsoby, jak města ochladit. Nejúčinnějším opatřením je podle expertů zeleň. Vzrostlý strom dokáže svým stínem a odpařováním vody snížit teplotu okolí o několik stupňů. Problém však je, že stromy rostou desítky let, a pokud se o ně nikdo nestará, v suchu rychle hynou.

Některá města se proto zaměřují i na zadržování dešťové vody. Místo aby voda odtékala do kanalizace, zachycuje se v podzemních nádržích a později se používá k zalévání parků. Na parkovištích se pokládá zatravňovací dlažba, přes kterou může voda prosakovat do půdy.

Další možností jsou zelené střechy. Ty sice vyžadují vyšší počáteční investici, ale budovu v létě chrání před přehříváním a v zimě snižují náklady na vytápění.

Kritici upozorňují, že změny probíhají příliš pomalu. Podle nich by se zeleň měla stát povinnou součástí každého nového stavebního projektu. Zástupci developerů namítají, že by to zvýšilo ceny bytů, které jsou už nyní pro mnoho lidí nedostupné.`,
    ru: 'Статья о том, как города борются с жарой: деревья, сбор дождевой воды, газонная плитка и зелёные крыши; критики требуют обязательного озеленения, застройщики возражают.',
    q: [
      ['Co je to tepelný ostrov?', ['Jev, kdy se v hustě zastavěných čtvrtích hromadí teplo z asfaltu a betonu', 'Park uprostřed města', 'Ostrov na řece, kde je v létě nejtepleji', 'Nový typ zelené střechy'], 0, '«hustě zastavěné čtvrti, kde asfalt a beton … akumulují teplo … tento jev nazývají tepelným ostrovem».'],
      ['Proč samotné sázení stromů nestačí?', ['Protože stromy nevrhají dostatečný stín', 'Protože stromy rostou dlouho a bez péče v suchu hynou', 'Protože výsadbu stromů zakazují developeři', 'Protože stromy zvyšují teplotu okolí'], 1, '«stromy rostou desítky let, a pokud se o ně nikdo nestará, v suchu rychle hynou».'],
      ['K čemu slouží podzemní nádrže?', ['K výrobě elektřiny', 'K chlazení budov', 'K zachycení dešťové vody, kterou se pak zalévají parky', 'K rychlejšímu odvádění vody do kanalizace'], 2, '«zachycuje se v podzemních nádržích a později se používá k zalévání parků».'],
      ['Zelené střechy jsou levné na pořízení.', ['Pravda', 'Nepravda'], 1, '«vyžadují vyšší počáteční investici».'],
      ['Developeři tvrdí, že povinná zeleň by zdražila byty.', ['Pravda', 'Nepravda'], 0, '«namítají, že by to zvýšilo ceny bytů».'],
    ],
    gloss: [
      ['vedra', 'жара (знойные дни)'],
      ['hustě zastavěné čtvrti', 'плотно застроенные районы'],
      ['uvolňují', 'отдают, выделяют'],
      ['tepelným ostrovem', 'тепловой остров'],
      ['opatřením', 'мерой'],
      ['Vzrostlý', 'взрослый (крупный)'],
      ['odpařováním', 'испарением'],
      ['hynou', 'гибнут'],
      ['zadržování', 'удержание'],
      ['nádržích', 'резервуарах'],
      ['zatravňovací dlažba', 'газонная решётка (плитка с травой)'],
      ['prosakovat', 'просачиваться'],
      ['přehříváním', 'перегревом'],
      ['namítají', 'возражают'],
    ],
  },
  {
    id: 'site',
    level: 'B2',
    title: 'Měsíc bez sociálních sítí',
    topic: 'Технологии',
    text: `Před měsícem jsem si z telefonu smazal Instagram, TikTok i Facebook. Nebylo to unáhlené rozhodnutí. Když jsem si v nastavení zobrazil, kolik času denně trávím na sociálních sítích, zjistil jsem, že je to v průměru tři hodiny a dvacet minut. Za rok by to dělalo přes padesát dní.

První týden byl nejtěžší. Ruka mi automaticky sahala po telefonu, kdykoli jsem čekal na tramvaj nebo stál ve frontě v obchodě. Několikrát jsem se přistihl, že odemykám displej, aniž bych věděl proč. Měl jsem také pocit, že mi unikají důležité zprávy a že se kamarádi domlouvají beze mě.

Postupně se to ale změnilo. Začal jsem znovu číst knihy, a to ne po stránkách, ale po kapitolách. Lépe se soustředím na studium a večer rychleji usínám, protože před spaním neprojíždím nekonečné příspěvky. S nejbližšími přáteli jsem zůstal v kontaktu přes obyčejné zprávy a telefonáty a ukázalo se, že naše rozhovory jsou delší a osobnější.

Nechci tvrdit, že sociální sítě jsou jen škodlivé. Díky nim jsem našel brigádu i spolubydlícího a sleduji tam zajímavé lidi ze svého oboru. Problém podle mě není v aplikacích samotných, ale v tom, že jsou navrženy tak, abychom v nich strávili co nejvíc času.

Po skončení experimentu jsem si zpátky nainstaloval jen jednu síť a nastavil si denní limit na třicet minut. Uvidím, jestli ho dokážu dodržet.`,
    ru: 'Блог студента, который на месяц удалил соцсети: тяжёлая первая неделя, затем больше чтения, лучше сон и концентрация; соцсети не только вредны, но созданы, чтобы забирать время.',
    q: [
      ['Co autora přimělo k experimentu?', ['Rada lékaře', 'Hádka s kamarády', 'Ztráta telefonu', 'Zjištění, kolik času denně tráví na sociálních sítích'], 3, '«zjistil jsem, že je to v průměru tři hodiny a dvacet minut».'],
      ['Jak se autor cítil první týden?', ['Měl pocit, že mu unikají zprávy a kamarádi se domlouvají bez něj', 'Byl úplně klidný a spokojený', 'Hned začal číst víc knih', 'Spal mnohem déle než dřív'], 0, '«Měl jsem také pocit, že mi unikají důležité zprávy…».'],
      ['V čem vidí autor hlavní problém sociálních sítí?', ['Jsou plné nepravdivých informací', 'Jsou příliš drahé', 'Jsou navrženy tak, aby v nich lidé trávili co nejvíc času', 'Nedá se přes ně najít práci'], 2, '«jsou navrženy tak, abychom v nich strávili co nejvíc času».'],
      ['Během experimentu autor úplně přerušil kontakt s přáteli.', ['Pravda', 'Nepravda'], 1, '«zůstal v kontaktu přes obyčejné zprávy a telefonáty».'],
      ['Po experimentu si autor nainstaloval jednu síť a nastavil si denní limit.', ['Pravda', 'Nepravda'], 0, '«nainstaloval jen jednu síť a nastavil si denní limit na třicet minut».'],
    ],
    gloss: [
      ['unáhlené', 'поспешное'],
      ['v průměru', 'в среднем'],
      ['sahala', 'тянулась'],
      ['ve frontě', 'в очереди'],
      ['jsem se přistihl', 'поймал себя на том'],
      ['odemykám', 'разблокирую'],
      ['aniž bych věděl', 'сам не зная'],
      ['unikají', 'ускользают (я пропускаю)'],
      ['domlouvají', 'договариваются'],
      ['soustředím', 'сосредотачиваюсь'],
      ['neprojíždím', 'не пролистываю'],
      ['brigádu', 'подработку'],
      ['navrženy', 'спроектированы, созданы'],
      ['dodržet', 'соблюсти'],
    ],
  },
  {
    id: 'festival',
    level: 'B2',
    title: 'Divadlo pod širým nebem',
    topic: 'Культура',
    text: `Již podvacáté se letos v červenci na nádvoří zámku v Kamenici konal divadelní festival Letní scéna. Během deseti dnů se na improvizovaném jevišti vystřídalo čtrnáct souborů z Česka, Slovenska a Polska a festival podle organizátorů navštívilo přes osm tisíc diváků, což je nejvíce v jeho historii.

Program byl tradičně pestrý. Vedle klasických her, jako byla Shakespearova komedie Sen noci svatojánské, se hrály i současná autorská představení a pohádky pro děti. Velký ohlas měla inscenace studentů pražské divadelní akademie odehrávající se v zámeckém parku. Diváci při ní přecházeli od jedné scény ke druhé.

Festival však neprovázelo jen nadšení. Hned první večer přerušila představení bouřka a dvě odpolední vystoupení musela být kvůli dešti zrušena. Vstupné za ně organizátoři vraceli, případně bylo možné vstupenky vyměnit za jiné představení.

Diváci kritizovali také nedostatek parkovacích míst a dlouhé fronty u občerstvení. Ředitelka festivalu slíbila, že příští rok bude zajištěna kyvadlová autobusová doprava z nádraží a počet stánků se zdvojnásobí.

Za zmínku stojí i to, že si festival zachovává dostupné vstupné. Lístek na večerní představení stál 250 korun, studenti a senioři platili polovinu. „Chceme, aby divadlo nebylo výsadou těch, kdo si mohou dovolit drahé lístky ve velkých městech,“ uvedla ředitelka.`,
    ru: 'Рецензия-репортаж о летнем театральном фестивале в замке: рекордная посещаемость, разнообразная программа, проблемы с погодой, парковкой и буфетом, доступные цены.',
    q: [
      ['Kolik diváků letos festival navštívilo?', ['Asi čtrnáct set', 'Přesně deset tisíc', 'Méně než v minulých letech', 'Přes osm tisíc'], 3, '«navštívilo přes osm tisíc diváků, což je nejvíce v jeho historii».'],
      ['Čím byla zvláštní inscenace studentů divadelní akademie?', ['Byla určena jen dětem', 'Hrála se v polštině', 'Diváci během ní přecházeli v parku od jedné scény ke druhé', 'Byla zrušena kvůli dešti'], 2, '«Diváci při ní přecházeli od jedné scény ke druhé».'],
      ['Co slíbila ředitelka na příští rok?', ['Nižší vstupné pro všechny', 'Kyvadlovou dopravu z nádraží a víc stánků', 'Nové parkoviště přímo u zámku', 'Krytou scénu pro případ deště'], 1, '«kyvadlová autobusová doprava z nádraží a počet stánků se zdvojnásobí».'],
      ['Kvůli počasí byla zrušena dvě představení.', ['Pravda', 'Nepravda'], 0, '«dvě odpolední vystoupení musela být kvůli dešti zrušena».'],
      ['Studenti platili za večerní představení 250 korun.', ['Pravda', 'Nepravda'], 1, '250 Kč — полная цена; «studenti a senioři platili polovinu».'],
    ],
    gloss: [
      ['podvacáté', 'в двадцатый раз'],
      ['nádvoří', 'внутреннем дворе'],
      ['jevišti', 'сцене (подмостках)'],
      ['vystřídalo', 'выступили по очереди (сменили друг друга)'],
      ['souborů', 'трупп, коллективов'],
      ['ohlas', 'отклик, успех'],
      ['inscenace', 'постановка'],
      ['neprovázelo', 'не сопровождало'],
      ['nadšení', 'восторг'],
      ['občerstvení', 'буфета (закусок)'],
      ['kyvadlová autobusová doprava', 'челночные автобусы'],
      ['stánků', 'ларьков, киосков'],
      ['Za zmínku stojí', 'стоит упомянуть'],
      ['výsadou', 'привилегией'],
    ],
  },
  {
    id: 'pulmaraton',
    level: 'B2',
    title: 'Půlmaraton přilákal rekordní počet běžců',
    topic: 'Спорт',
    text: `Sobotní městský půlmaraton v Brně se stal největší běžeckou akcí v historii města. Na start se postavilo téměř sedm tisíc závodníků, o tisíc více než loni. Pořadatelé museli kvůli obrovskému zájmu uzavřít registraci už v březnu, tedy dva měsíce před závodem.

Trať dlouhá jednadvacet kilometrů vedla historickým centrem, kolem výstaviště a podél řeky Svratky. Mezi muži zvítězil keňský běžec s časem 1:02:15, nejrychlejší Čech doběhl na pátém místě. V ženské kategorii slavila úspěch domácí atletka, která trať zaběhla za 1:11:40, a překonala tak dosavadní rekord závodu o necelou minutu.

Většinu startovního pole však netvořili profesionálové, nýbrž rekreační běžci. Pro mnohé z nich byl cílem samotný doběh, nikoli umístění. „Před rokem jsem neuběhl ani pět kilometrů. Dnes jsem dokončil půlmaraton a jsem nesmírně šťastný,“ svěřil se v cíli jednatřicetiletý programátor.

Závod se obešel bez vážnějších zranění. Zdravotníci ošetřili několik desítek lidí, především kvůli vyčerpání a puchýřům. Organizátoři předem upozorňovali, že kvůli teplému počasí je nutné dostatečně pít, a na trati proto rozmístili osm občerstvovacích stanic místo obvyklých šesti.

Doprava ve městě byla během dopoledne výrazně omezena. Některé tramvajové linky jezdily po objízdných trasách, což vyvolalo nespokojenost části obyvatel, kteří nebyli o uzavírkách dostatečně informováni.`,
    ru: 'Новостная заметка о городском полумарафоне: рекордное число участников, результаты, любители среди бегунов, медицинская помощь и недовольство жителей перекрытиями.',
    q: [
      ['Proč museli pořadatelé uzavřít registraci dříve?', ['Kvůli obrovskému zájmu', 'Kvůli špatnému počasí', 'Kvůli opravě trati', 'Kvůli nedostatku zdravotníků'], 0, '«museli kvůli obrovskému zájmu uzavřít registraci už v březnu».'],
      ['Čím se zapsala do historie závodu vítězka ženské kategorie?', ['Byla nejmladší účastnicí', 'Doběhla dřív než nejrychlejší muž', 'Překonala rekord závodu', 'Běžela půlmaraton poprvé'], 2, '«překonala tak dosavadní rekord závodu o necelou minutu».'],
      ['Proč organizátoři rozmístili víc občerstvovacích stanic než obvykle?', ['Protože trať byla delší než loni', 'Kvůli teplému počasí', 'Protože o to žádali profesionálové', 'Protože se změnila trasa závodu'], 1, '«kvůli teplému počasí je nutné dostatečně pít, a na trati proto rozmístili osm…».'],
      ['Většinu startovního pole tvořili profesionální běžci.', ['Pravda', 'Nepravda'], 1, '«netvořili profesionálové, nýbrž rekreační běžci».'],
      ['Část obyvatel byla nespokojená, protože o uzavírkách nebyla dostatečně informována.', ['Pravda', 'Nepravda'], 0, '«nespokojenost části obyvatel, kteří nebyli o uzavírkách dostatečně informováni».'],
    ],
    gloss: [
      ['uzavřít registraci', 'закрыть регистрацию'],
      ['výstaviště', 'выставочного центра'],
      ['podél', 'вдоль'],
      ['zaběhla', 'пробежала'],
      ['dosavadní', 'прежний (действовавший до сих пор)'],
      ['startovního pole', 'состава участников'],
      ['nýbrž', 'а (но)'],
      ['umístění', 'занятое место'],
      ['svěřil se', 'поделился'],
      ['se obešel bez', 'обошёлся без'],
      ['vyčerpání', 'изнеможения, переутомления'],
      ['puchýřům', 'мозолям, волдырям'],
      ['občerstvovacích stanic', 'пунктов питания'],
      ['uzavírkách', 'перекрытиях'],
    ],
  },
  {
    id: 'generace',
    level: 'B2',
    title: 'Tři generace pod jednou střechou',
    topic: 'Семья',
    text: `Rodina Kratochvílových z jižních Čech žije neobvyklým způsobem. V jednom domě bydlí babička Věra, její syn Martin s manželkou Ivanou a jejich dvě dospívající děti. Před pěti lety se rozhodli odstěhovat ze dvou menších nájemních bytů a koupit společně starší rodinný dům se zahradou.

„Původně to bylo hlavně kvůli penězům,“ přiznává Martin. „Splátka hypotéky na jeden dům je nižší než dva nájmy, které jsme platili dřív. Brzy jsme ale zjistili, že výhody jsou i jinde.“ Babička se stará o zahradu a vaří, když se rodiče vracejí pozdě z práce. Na oplátku jí vnoučata pomáhají s nakupováním přes internet a doprovázejí ji k lékaři.

Soužití ovšem není vždy bezproblémové. Ivana připouští, že první rok byl náročný. „Každý byl zvyklý na něco jiného. Babička chtěla večeřet v pět, my v sedm. Museli jsme se naučit, že ne každá maličkost stojí za hádku.“ Pomohlo prý i to, že dům rozdělili na dvě samostatné části s vlastními vchody, takže se každý může kdykoli uchýlit do svého soukromí.

Podle sociologů se vícegenerační bydlení po desetiletích úpadku opět stává častějším. Důvodem jsou především vysoké ceny nemovitostí, ale také stárnutí populace a nedostatek míst v domovech pro seniory.

Šestnáctiletá dcera Klára by si však do budoucna takové uspořádání nevybrala. „Babičku mám moc ráda, ale až budu dospělá, chci bydlet sama. Aspoň na nějakou dobu.“`,
    ru: 'Очерк о семье, где три поколения живут в одном доме: сначала ради экономии, потом ради взаимной помощи; трудности совместной жизни и мнение социологов.',
    q: [
      ['Proč se rodina původně rozhodla bydlet spolu?', ['Protože babička vážně onemocněla', 'Protože zdědili rodinný dům', 'Kvůli škole dětí', 'Hlavně z finančních důvodů'], 3, '«Původně to bylo hlavně kvůli penězům».'],
      ['Co pomohlo zlepšit soužití?', ['Rozdělení domu na dvě části s vlastními vchody', 'Společné večeře v pět hodin', 'Prodej zahrady', 'Odstěhování babičky'], 0, '«dům rozdělili na dvě samostatné části s vlastními vchody».'],
      ['Co podle sociologů přispívá k návratu vícegeneračního bydlení?', ['Módní trendy ze zahraničí', 'Nízké ceny domů na venkově', 'Vysoké ceny nemovitostí a stárnutí populace', 'Nové zákony o bydlení'], 2, '«vysoké ceny nemovitostí, ale také stárnutí populace…».'],
      ['Vnoučata pomáhají babičce s nakupováním přes internet.', ['Pravda', 'Nepravda'], 0, '«vnoučata pomáhají s nakupováním přes internet».'],
      ['Klára by chtěla i v dospělosti žít s celou rodinou.', ['Pravda', 'Nepravda'], 1, '«až budu dospělá, chci bydlet sama».'],
    ],
    gloss: [
      ['dospívající', 'подростки (взрослеющие)'],
      ['Splátka hypotéky', 'ежемесячный платёж по ипотеке'],
      ['Na oplátku', 'взамен, в ответ'],
      ['Soužití', 'совместная жизнь'],
      ['připouští', 'признаёт'],
      ['maličkost', 'мелочь'],
      ['stojí za hádku', 'стоит ссоры'],
      ['samostatné', 'отдельные'],
      ['vchody', 'входами'],
      ['uchýlit', 'укрыться, уединиться'],
      ['úpadku', 'упадка'],
      ['nemovitostí', 'недвижимости'],
      ['domovech pro seniory', 'домах престарелых'],
      ['uspořádání', 'устройство (вариант жизни)'],
    ],
  },
  {
    id: 'pobyt',
    level: 'B2',
    title: 'Jak jsem prodlužovala pobyt',
    topic: 'Учреждения',
    text: `Když jsem před třemi lety přijela do Prahy studovat, netušila jsem, kolik času strávím na úřadech. Vízum mi platilo jen rok, a tak jsem musela požádat o povolení k dlouhodobému pobytu za účelem studia. Ráda bych se podělila o pár rad, které by mi tehdy ušetřily spoustu nervů.

Za prvé: hlídejte si termíny. Žádost o prodloužení lze podat nejdříve 120 dní před skončením platnosti stávajícího povolení a nejpozději v poslední den jeho platnosti (aktuální lhůty si vždy ověřte na webu ministerstva vnitra). Na pracoviště ministerstva vnitra se obvykle musíte předem objednat a volné termíny bývají obsazené na několik týdnů dopředu.

Za druhé: připravte si všechny dokumenty předem. Kromě vyplněné žádosti a platného cestovního pasu budete mimo jiné potřebovat potvrzení o studiu, doklad o zajištění ubytování, doklad o finančních prostředcích a doklad o zdravotním pojištění. Úřednice mi napoprvé vrátila potvrzení o ubytování, protože na něm chyběl úředně ověřený podpis majitele bytu.

Za třetí: nezapomeňte, že každou změnu adresy musíte úřadu včas nahlásit, jinak vám hrozí pokuta.

Celé řízení mi nakonec trvalo necelé dva měsíce. Než mi vydali novou kartu, dostala jsem potvrzení, díky kterému jsem mohla v Česku legálně zůstat, přestože původní doklad mezitím vypršel.

Možná to zní složitě, ale s dobrou přípravou se to dá zvládnout. A pokud si nebudete vědět rady, obraťte se na zahraniční oddělení své fakulty – mnohé univerzity mají pro zahraniční studenty speciální poradce.`,
    ru: 'Блог иностранной студентки о продлении разрешения на пребывание: сроки подачи, нужные документы, регистрация смены адреса и где искать помощь.',
    q: [
      ['Kdy nejdříve lze podat žádost o prodloužení pobytu?', ['Kdykoli během platnosti povolení', '14 dní před skončením platnosti', 'Až po skončení platnosti', '120 dní před skončením platnosti'], 3, '«lze podat nejdříve 120 dní před skončením platnosti».'],
      ['Proč úřednice autorce napoprvé vrátila potvrzení o ubytování?', ['Bylo napsané anglicky', 'Chyběl na něm úředně ověřený podpis majitele bytu', 'Bylo starší než jeden měsíc', 'Majitel bytu nebyl český občan'], 1, '«chyběl úředně ověřený podpis majitele bytu».'],
      ['Co autorka radí studentům, kteří si nevědí rady?', ['Najmout si drahého právníka', 'Počkat, až se úřad ozve sám', 'Obrátit se na zahraniční oddělení fakulty', 'Podat žádost znovu na velvyslanectví'], 2, '«obraťte se na zahraniční oddělení své fakulty».'],
      ['Volné termíny na úřadě bývají k dispozici hned následující den.', ['Pravda', 'Nepravda'], 1, '«volné termíny bývají obsazené na několik týdnů dopředu».'],
      ['Během řízení mohla autorka legálně zůstat v Česku, přestože jí původní doklad vypršel.', ['Pravda', 'Nepravda'], 0, '«díky kterému jsem mohla v Česku legálně zůstat, přestože původní doklad … vypršel».'],
    ],
    gloss: [
      ['netušila', 'не подозревала'],
      ['za účelem studia', 'с целью учёбы'],
      ['podělila', 'поделиться (ráda bych se podělila — хочу поделиться)'],
      ['ušetřily', 'сэкономили бы'],
      ['hlídejte si', 'следите за'],
      ['stávajícího povolení', 'действующего разрешения'],
      ['dopředu', 'вперёд (заранее)'],
      ['doklad o zajištění ubytování', 'документ, подтверждающий жильё'],
      ['úředně ověřený podpis', 'официально заверенная подпись (Czech POINT, почта, нотариус)'],
      ['nahlásit', 'сообщить (заявить)'],
      ['hrozí pokuta', 'грозит штраф'],
      ['řízení', 'процедура (административное производство)'],
      ['vypršel', 'истёк'],
      ['si nebudete vědět rady', 'не будете знать, что делать'],
    ],
  },
  {
    id: 'textilka',
    level: 'B2',
    title: 'Z bývalé textilky bude kulturní centrum',
    topic: 'Новости',
    text: `Zastupitelstvo Horních Rybníků ve čtvrtek schválilo přestavbu bývalé textilní továrny na kulturní a komunitní centrum. Pro projekt hlasovalo patnáct z jednadvaceti zastupitelů. Rekonstrukce by měla začít na jaře příštího roku a skončit nejpozději v roce 2029.

Továrna, která po více než sto letech provozu ukončila provoz v roce 2008, od té doby chátrala. Několikrát se objevily plány na její přeměnu na byty nebo nákupní centrum, žádný z nich však nebyl realizován. Město objekt nakonec odkoupilo za dvanáct milionů korun.

V budově by měla vzniknout knihovna, sál pro koncerty a divadlo pro zhruba tři sta diváků, ateliéry pro místní umělce a kavárna. Ve druhém patře se počítá se sdílenými kancelářemi, které si budou moci pronajímat začínající podnikatelé.

Náklady na rekonstrukci se odhadují na 180 milionů korun. Zhruba dvě třetiny by měly pokrýt evropské dotace, zbytek zaplatí město ze svého rozpočtu a z úvěru. „Jsme si vědomi, že jde o velkou investici. Jsem ale přesvědčen, že se městu vrátí. Centrum přiláká mladé rodiny, které by jinak odešly do větších měst,“ řekl starosta.

Opoziční zastupitelé projekt kritizují. Podle nich si město nemůže dovolit tak vysoký dluh, zvlášť když potřebuje opravit silnice a rozšířit mateřskou školu. Navrhovali proto, aby byla přestavba rozdělena do několika etap. Jejich návrh však neprošel.

Obyvatelé se k projektu mohou vyjádřit na veřejném setkání, které se uskuteční 15. března v sále radnice.`,
    ru: 'Новость: городской совет одобрил перестройку заброшенной текстильной фабрики в культурный центр; стоимость, финансирование, аргументы мэра и оппозиции.',
    q: [
      ['Kolik zastupitelů hlasovalo pro projekt?', ['Patnáct', 'Jednadvacet', 'Šest', 'Dvanáct'], 0, '«Pro projekt hlasovalo patnáct z jednadvaceti zastupitelů».'],
      ['Kolik peněz by měly zhruba pokrýt evropské dotace?', ['Asi 60 milionů korun', 'Asi 12 milionů korun', 'Celých 180 milionů korun', 'Asi 120 milionů korun'], 3, '«Zhruba dvě třetiny» от 180 млн = около 120 млн.'],
      ['Co navrhovala opozice?', ['Prodat budovu developerovi', 'Postavit v továrně byty', 'Rozdělit přestavbu do několika etap', 'Zrušit rozšíření mateřské školy'], 2, '«Navrhovali proto, aby byla přestavba rozdělena do několika etap».'],
      ['Továrna byla v provozu až do roku 2008.', ['Pravda', 'Nepravda'], 0, '«po více než sto letech provozu ukončila provoz v roce 2008».'],
      ['Návrh opozice byl přijat.', ['Pravda', 'Nepravda'], 1, '«Jejich návrh však neprošel».'],
    ],
    gloss: [
      ['Zastupitelstvo', 'городской совет (представительство)'],
      ['schválilo', 'одобрило'],
      ['přestavbu', 'перестройку'],
      ['chátrala', 'приходила в упадок, ветшала'],
      ['přeměnu', 'превращение'],
      ['odkoupilo', 'выкупило'],
      ['se počítá', 'планируется, предусматривается'],
      ['sdílenými kancelářemi', 'общими офисами (коворкингом)'],
      ['se odhadují', 'оцениваются'],
      ['dotace', 'субсидии, гранты'],
      ['rozpočtu', 'бюджета'],
      ['úvěru', 'кредита'],
      ['etap', 'этапов'],
      ['neprošel', 'не прошёл (не был принят)'],
    ],
  },
  {
    id: 'knihovna',
    level: 'B2',
    title: 'Změny knihovního řádu',
    topic: 'Объявление',
    text: `Upozornění pro čtenáře Fakultní knihovny

Vážení čtenáři,
od 1. února nabývá účinnosti nový knihovní řád. Žádáme vás, abyste se s nejdůležitějšími změnami seznámili.

Výpůjční doba: Studenti bakalářských a magisterských programů si mohou půjčit nejvýše 15 dokumentů současně. Výpůjční doba činí 30 dní a lze ji dvakrát prodloužit prostřednictvím čtenářského konta, pokud dokument mezitím nerezervoval jiný čtenář. Rezervovat si lze nejvýše pět dokumentů najednou. Učebnice ze studovny se absenčně nepůjčují, lze je využívat pouze na místě.

Poplatky: Za každý den prodlení s vrácením dokumentu bude účtován poplatek 5 Kč. Po uplynutí 14 dnů od konce výpůjční doby bude čtenáři zablokováno konto a do úhrady dlužné částky si nebude moci nic půjčit. Ztracený nebo poškozený dokument je čtenář povinen nahradit stejným titulem, případně uhradit jeho pořizovací cenu.

Studovna: Kapacita studovny je omezena na 120 míst. Ve zkouškovém období je nutné si místo rezervovat v rezervačním systému nejpozději den předem. Neobsazená rezervace propadá 30 minut po začátku rezervovaného času. Ve studovně je zakázáno konzumovat jídlo; nápoje jsou povoleny pouze v uzavíratelných lahvích.

Provozní doba: Během semestru je knihovna otevřena v pracovní dny od 8 do 20 hodin. O prázdninách je knihovna otevřena jen do 16 hodin.

Děkujeme za pochopení.
Vedení knihovny`,
    ru: 'Официальное объявление университетской библиотеки о новых правилах: сроки и продление выдачи, штрафы за просрочку, бронирование мест в читальном зале и часы работы.',
    q: [
      ['Kolikrát lze prodloužit výpůjční dobu?', ['Třikrát', 'Jednou', 'Neomezeně', 'Dvakrát'], 3, '«lze ji dvakrát prodloužit».'],
      ['Co se stane, když čtenář nevrátí dokument ani 14 dní po konci výpůjční doby?', ['Musí okamžitě koupit nový dokument', 'Bude mu zablokováno konto, dokud dluh neuhradí', 'Bude vyloučen ze studia', 'Nic dalšího, jen dál platí 5 Kč denně'], 1, '«bude čtenáři zablokováno konto a do úhrady dlužné částky…».'],
      ['Co platí pro studovnu ve zkouškovém období?', ['Místo je nutné si rezervovat nejpozději den předem', 'Smí se v ní jíst', 'Má kapacitu 200 míst', 'Rezervace platí celý den, i když student nepřijde'], 0, '«je nutné si místo rezervovat … nejpozději den předem».'],
      ['Učebnice ze studovny si lze půjčit domů.', ['Pravda', 'Nepravda'], 1, '«Učebnice ze studovny se absenčně nepůjčují».'],
      ['O prázdninách knihovna zavírá dříve než během semestru.', ['Pravda', 'Nepravda'], 0, 'Семестр — до 20 часов, каникулы — «otevřena jen do 16 hodin».'],
    ],
    gloss: [
      ['nabývá účinnosti', 'вступает в силу'],
      ['Výpůjční doba', 'срок выдачи (на сколько дают книгу)'],
      ['současně', 'одновременно'],
      ['činí', 'составляет'],
      ['prostřednictvím', 'посредством, через'],
      ['čtenářského konta', 'читательского аккаунта'],
      ['absenčně', 'на дом'],
      ['prodlení', 'просрочки'],
      ['účtován', 'начислен'],
      ['uplynutí', 'истечения'],
      ['úhrady', 'оплаты'],
      ['pořizovací cenu', 'закупочную стоимость'],
      ['propadá', 'аннулируется (сгорает)'],
      ['uzavíratelných lahvích', 'закрывающихся бутылках'],
    ],
  },
];
