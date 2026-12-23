export interface TangEvent {
  id: string;
  year: number;
  title: string;
  summary: string;
  chapter: number;
  keywords: string[];
}

export const TANG_PERIODS = [
  { id: "early", label: "唐初（618–689）", start: 618, end: 689 },
  { id: "wu-zhou", label: "武周与复唐（690–712）", start: 690, end: 712 },
  { id: "high", label: "盛唐（713–754）", start: 713, end: 754 },
  { id: "middle", label: "安史之乱与中唐（755–820）", start: 755, end: 820 },
  { id: "late", label: "晚唐（821–907）", start: 821, end: 907 },
] as const;

export function chapterLink(chapter: number) {
  // The pinned edition's NCX index maps volume 185 to Text/6329.html.
  const fileNumber = 6329 + chapter - 185;
  return `https://github.com/Ancient-China-Books/zizhitongjian/blob/189d18780e98894276ed686d538da6e36691175c/OEBPS/Text/${fileNumber}.html`;
}

export const TANG_EVENTS: TangEvent[] = [
  {
    id: "tang-founded",
    year: 618,
    title: "李渊建立唐朝",
    summary: "隋恭帝禅位，李渊在长安即皇帝位，建立唐朝。",
    chapter: 185,
    keywords: ["唐高祖","武德","长安"],
  },
  {
    id: "xuanwu-gate",
    year: 626,
    title: "玄武门之变",
    summary: "李世民在玄武门设伏，李建成、李元吉身亡。李渊随后传位，李世民即位。",
    chapter: 191,
    keywords: ["李世民","唐太宗","玄武门"],
  },
  {
    id: "zhenguan",
    year: 627,
    title: "改元贞观",
    summary: "唐太宗改元贞观。",
    chapter: 192,
    keywords: ["李世民","唐太宗","贞观之治"],
  },
  {
    id: "ansi",
    year: 645,
    title: "唐太宗攻安市城",
    summary: "唐太宗出征高句丽，唐军围攻安市城，未能攻克，随后撤军。",
    chapter: 198,
    keywords: ["高句丽","唐太宗","辽东"],
  },
  {
    id: "empress-wu",
    year: 655,
    title: "武氏被册立为皇后",
    summary: "唐高宗废王皇后，册立武氏为皇后。",
    chapter: 200,
    keywords: ["武则天","高宗","永徽"],
  },
  {
    id: "baekje",
    year: 660,
    title: "百济灭亡",
    summary: "苏定方率唐军与新罗合力攻伐百济，百济王义慈投降。",
    chapter: 200,
    keywords: ["苏定方","新罗","百济"],
  },
  {
    id: "pyongyang",
    year: 668,
    title: "唐军攻克平壤",
    summary: "唐与新罗合力攻伐高句丽。唐军攻克平壤，高句丽灭亡。",
    chapter: 201,
    keywords: ["高句丽","新罗","平壤"],
  },
  {
    id: "wu-zhou",
    year: 690,
    title: "武则天称帝，改国号为周",
    summary: "武则天即皇帝位，改国号为周。后世常称这一时期为武周。",
    chapter: 204,
    keywords: ["武则天","武周","天授"],
  },
  {
    id: "restore-tang",
    year: 705,
    title: "神龙政变",
    summary: "张柬之等发动政变，唐中宗李显复位，国号恢复为唐。",
    chapter: 207,
    keywords: ["张柬之","唐中宗","武则天","复唐"],
  },
  {
    id: "xuanzong",
    year: 712,
    title: "李隆基即位",
    summary: "唐睿宗传位给太子李隆基，李隆基即位，是为唐玄宗。",
    chapter: 210,
    keywords: ["李隆基","唐睿宗","唐玄宗","先天"],
  },
  {
    id: "kaiyuan",
    year: 713,
    title: "改元开元",
    summary: "唐玄宗改元开元。",
    chapter: 210,
    keywords: ["唐玄宗","李隆基","开元盛世"],
  },
  {
    id: "tianbao",
    year: 742,
    title: "改元天宝",
    summary: "唐玄宗改元天宝。",
    chapter: 215,
    keywords: ["唐玄宗","天宝元年"],
  },
  {
    id: "an-lushan",
    year: 755,
    title: "安禄山起兵",
    summary: "安禄山从范阳起兵反唐，安史之乱由此开始。",
    chapter: 217,
    keywords: ["安史之乱","范阳","天宝"],
  },
  {
    id: "mawei",
    year: 756,
    title: "长安失守与马嵬驿事变",
    summary: "叛军攻破潼关，唐玄宗离开长安。西行途中发生马嵬驿事变。",
    chapter: 218,
    keywords: ["安史之乱","马嵬坡","潼关","长安"],
  },
  {
    id: "lingwu",
    year: 756,
    title: "唐肃宗在灵武即位",
    summary: "太子李亨在灵武即位，是为唐肃宗，改元至德。",
    chapter: 218,
    keywords: ["安史之乱","李亨","至德"],
  },
  {
    id: "end-an-shi",
    year: 763,
    title: "安史之乱结束",
    summary: "史朝义败亡，叛军余部归降，安史之乱结束。",
    chapter: 222,
    keywords: ["史朝义","安史之乱","唐代宗"],
  },
  {
    id: "jingyuan",
    year: 783,
    title: "泾原兵变",
    summary: "途经长安的泾原军发生兵变，唐德宗出奔奉天。",
    chapter: 228,
    keywords: ["唐德宗","奉天","朱泚"],
  },
  {
    id: "yongzhen",
    year: 805,
    title: "永贞革新",
    summary: "唐顺宗在位期间，王叔文等参与推行改革。顺宗退位后，改革告终。",
    chapter: 236,
    keywords: ["王叔文","王伾","唐顺宗","柳宗元","刘禹锡"],
  },
  {
    id: "ganlu",
    year: 835,
    title: "甘露之变",
    summary: "李训、郑注等谋划诛除宦官，行动失败，事变后多名朝官被杀。",
    chapter: 245,
    keywords: ["甘露","唐文宗","宦官"],
  },
  {
    id: "huichang",
    year: 845,
    title: "会昌灭佛",
    summary: "唐武宗下令裁撤大量佛寺、令大批僧尼还俗。",
    chapter: 248,
    keywords: ["唐武宗","佛教","会昌"],
  },
  {
    id: "wang-xianzhi",
    year: 874,
    title: "王仙芝在长垣起兵",
    summary: "王仙芝在长垣聚众起兵，唐末民变随后扩大。",
    chapter: 252,
    keywords: ["王仙芝","黄巢","长垣","唐末"],
  },
  {
    id: "changan-recovered",
    year: 883,
    title: "唐军收复长安",
    summary: "唐军夺回长安，黄巢撤出都城。",
    chapter: 255,
    keywords: ["黄巢","长安","中和"],
  },
  {
    id: "move-luoyang",
    year: 904,
    title: "唐昭宗迁都洛阳",
    summary: "朱全忠迫使唐昭宗离开长安，迁都洛阳。",
    chapter: 264,
    keywords: ["朱温","朱全忠","洛阳","唐昭宗"],
  },
  {
    id: "later-liang",
    year: 907,
    title: "后梁建立，唐朝结束",
    summary: "朱全忠受唐哀帝禅让，建立梁，史称后梁。",
    chapter: 266,
    keywords: ["朱温","朱全忠","唐哀帝","五代十国","唐朝灭亡"],
  },
];
