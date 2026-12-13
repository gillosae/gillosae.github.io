/* ==========================================================================
   Client-Side 15-Language Grapheme-to-Phoneme (G2P) & H1 Typological Analyzer
   Supports native scripts + romanization across all 15 TASLPRO languages:
     ara, aze, cmn, eng, fin, fra, hin, hun, jpn, kor, spa, swe, tur, vie, yue
   ========================================================================== */

(function (root) {
  "use strict";

  /* 3 poetic, musically balanced native lyric presets per language (45 total) */
  const PRESET_LYRICS = {
    ara: [
      "يا ليل غن مع الهوى في صحراء الصباح",
      "حبيبي عاد مع النسيم وصوته حنين",
      "في عتمة الليل الطويل يضيء قمرنا"
    ],
    aze: [
      "Qara gecə ulduzları dağlar üstə yanır",
      "Könül oxur şirin nəğmə doğma elimizdə",
      "Bahar gəlir çiçək açır yaşıl bağçalarda"
    ],
    cmn: [
      "春天的歌声飞过高山和大海",
      "月光洒在安静的古老街道上",
      "微风轻轻吹动远方的红花朵"
    ],
    eng: [
      "Under the silver river starlight we wander home",
      "Whisper a tender melody across the morning shore",
      "Carry my heart forever through the turning of the years"
    ],
    fin: [
      "Yöllä tuuli laulaa hiljaa suuren metsän takaa",
      "Kevään kirkas päivä saapuu pieneen kyläämme",
      "Sydän muistaa kauan kauniin kesäisen sävelen"
    ],
    fra: [
      "Dans le vent du soir résonne encore ton doux refrain",
      "Sous le grand ciel blanc danse l'ombre d'un souvenir",
      "Chante mon amour au bord de la rivière claire"
    ],
    hin: [
      "धूप खिली भोर हुई मधुर गीत गाओ",
      "सावन की ठंडी घटा झूम के आई आज",
      "मन की गहरी धारा में सपने तैरें रोज"
    ],
    hun: [
      "Gyönyörű nyári éjszakán csillagok ragyognak",
      "Fehér felhők szállnak csendben a magas hegyek felett",
      "Szívem mélyén él még egy régi szép dallam"
    ],
    jpn: [
      "春の風が夜空の花をそっと揺らす",
      "遠い海の向こうに光の歌が響く",
      "夢の中で君の心が静かに笑う"
    ],
    kor: [
      "푸른 밤하늘 아래 꽃잎이 흩날린다",
      "따스한 봄바람이 깊은 꿈을 깨운다",
      "별빛처럼 맑은 노래가 가슴에 퍼진다"
    ],
    spa: [
      "Corre el río suave bajo la sierra dorada",
      "Canta guitarra mía sueños de madrugada",
      "Brilla en la noche clara la rosa de tu amor"
    ],
    swe: [
      "Stjärnorna skiner mjukt över sjön i sommarnatten",
      "Sjung en stilla visa genom skogens gröna djup",
      "Vinden bär vår längtan bort mot ljusa horisonter"
    ],
    tur: [
      "Karanlık gökyüzünde yıldızlar sessiz parlar",
      "Bahar rüzgârı dağlardan güzel türkü söyler",
      "Gönlümün derin suları güneşle uyanır"
    ],
    vie: [
      "Đêm trăng sáng gió đưa hương hoa bay qua đồi",
      "Tiếng đàn xưa ngân vang giữa mùa xuân ước mơ",
      "Dòng sông êm trôi theo bước chân người thương nhớ"
    ],
    yue: [
      "今晚月光靜靜照住海邊嘅街燈",
      "春風吹過高山帶嚟花香與歌聲",
      "心入面嘅美夢伴隨星光去遠方"
    ]
  };

  /* Compact ~430-character high-frequency lyric Hanzi lexicon:
     Format: "Char:cmnPinyinTone|yueJyutpingTone" */
  const HANZI_LEXICON_RAW = [
    "春:chun1|ceon1 天:tian1|tin1 的:de5|dik1 歌:ge1|go1 声:sheng1|sing1 聲:sheng1|sing1 飞:fei1|fei1 飛:fei1|fei1",
    "过:guo4|gwo3 過:guo4|gwo3 高:gao1|gou1 山:shan1|saan1 和:he2|wo4 大:da4|daai6 海:hai3|hoi2 月:yue4|jyut6",
    "光:guang1|gwong1 洒:sa3|saa2 灑:sa3|saa2 在:zai4|zoi6 安:an1|on1 静:jing4|zing6 靜:jing4|zing6 古:gu3|gu2",
    "老:lao3|lou5 街:jie1|gaai1 道:dao4|dou6 上:shang4|soeng6 微:wei1|mei4 风:feng1|fung1 風:feng1|fung1 轻:qing1|hing1",
    "輕:qing1|hing1 吹:chui1|ceoi1 动:dong4|dung6 動:dong4|dung6 远:yuan3|jyun5 遠:yuan3|jyun5 方:fang1|fong1 红:hong2|hung4",
    "紅:hong2|hung4 花:hua1|faa1 朵:duo3|do2 今:jin1|gam1 晚:wan3|maan5 照:zhao4|ziu3 住:zhu4|zyu6 边:bian1|bin1",
    "邊:bian1|bin1 嘅:ge3|ge3 灯:deng1|dang1 燈:deng1|dang1 带:dai4|daai3 帶:dai4|daai3 嚟:li2|lai4 香:xiang1|hoeng1",
    "与:yu3|jyu5 與:yu3|jyu5 心:xin1|sam1 入:ru4|jap6 面:mian4|min6 美:mei3|mei5 梦:meng4|mung6 夢:meng4|mung6",
    "伴:ban4|bun6 随:sui2|ceoi4 隨:sui2|ceoi4 星:xing1|sing1 去:qu4|heoi3 我:wo3|ngo5 你:ni3|nei5 他:ta1|taa1",
    "她:ta1|taa1 们:men5|mun4 們:men5|mun4 爱:ai4|oi3 愛:ai4|oi3 情:qing2|cing4 人:ren2|jan4 生:sheng1|sang1",
    "水:shui3|seoi2 火:huo3|fo2 云:yun2|wan4 雲:yun2|wan4 雨:yu3|jyu5 雪:xue3|syut3 夜:ye4|je6 空:kong1|hung1",
    "白:bai2|baak6 黑:hei1|hak1 蓝:lan2|laam4 藍:lan2|laam4 绿:lv4|luk6 綠:lv4|luk6 金:jin1|gam1 银:yin2|ngan4",
    "銀:yin2|ngan4 河:he2|ho4 川:chuan1|cyun1 流:liu2|lau4 浪:lang4|long6 潮:chao2|ciu4 岸:an4|ngon6 岛:dao3|dou2",
    "島:dao3|dou2 林:lin2|lam4 森:sen1|sam1 树:shu4|syu6 樹:shu4|syu6 叶:ye4|jip6 葉:ye4|jip6 草:cao3|cou2",
    "鸟:niao3|niu5 鳥:niao3|niu5 飞:fei1|fei1 翔:xiang2|coeng4 路:lu4|lou6 桥:qiao2|kiu4 橋:qiao2|kiu4 家:jia1|gaa1",
    "乡:xiang1|hoeng1 鄉:xiang1|hoeng1 城:cheng2|sing4 市:shi4|si5 村:cun1|cyun1 窗:chuang1|coeng1 门:men2|mun4 門:men2|mun4",
    "笑:xiao4|siu3 哭:ku1|huk1 泪:lei4|leoi6 淚:lei4|leoi6 眼:yan3|ngaan5 睛:jing1|zing1 手:shou3|sau2 足:zu2|zuk1",
    "头:tou2|tau4 頭:tou2|tau4 脸:lian3|lim5 臉:lian3|lim5 影:ying3|jing2 音:yin1|jam1 乐:yue4|ngok6 樂:yue4|ngok6",
    "曲:qu3|kuk1 词:ci2|ci4 詞:ci2|ci4 诗:shi1|si1 詩:shi1|si1 书:shu1|syu1 書:shu1|syu1 画:hua4|waa2",
    "畫:hua4|waa2 琴:qin2|kam4 弦:xian2|jin4 鼓:gu3|gu2 舞:wu3|mou5 唱:chang4|coeng3 听:ting1|teng1 聽:ting1|teng1",
    "看:kan4|hon3 见:jian4|gin3 見:jian4|gin3 望:wang4|mong6 想:xiang3|soeng2 念:nian4|nim6 记:ji4|gei3 記:ji4|gei3",
    "忆:yi4|jik1 憶:yi4|jik1 忘:wang4|mong4 知:zhi1|zi1 识:shi2|sik1 識:shi2|sik1 明:ming2|ming4 亮:liang4|loeng6",
    "暗:an4|am3 暖:nuan3|nyun5 冷:leng3|laang5 热:re4|jit6 熱:re4|jit6 寒:han2|hon4 凉:liang2|loeng4 涼:liang2|loeng4",
    "夏:xia4|haa6 秋:qiu1|cau1 冬:dong1|dung1 年:nian2|nin4 岁:sui4|seoi3 歲:sui4|seoi3 日:ri4|jat6 时:shi2|si4",
    "時:shi2|si4 间:jian1|gaan1 間:jian1|gaan1 分:fen1|fan1 秒:miao3|miu5 早:zao3|zou2 晨:chen2|san4 昏:hun1|fan1",
    "暮:mu4|mou6 昨:zuo2|zok6 朝:zhao1|ziu1 夕:xi1|zik6 永:yong3|wing5 恒:heng2|hang4 恆:heng2|hang4 久:jiu3|gau2",
    "长:chang2|coeng4 長:chang2|coeng4 短:duan3|dyun2 多:duo1|do1 少:shao3|siu2 全:quan2|cyun4 空:kong1|hung1 满:man3|mun5",
    "滿:man3|mun5 真:zhen1|zan1 假:jia3|gaa2 善:shan4|sin6 新:xin1|san1 旧:jiu4|gau6 舊:jiu4|gau6 好:hao3|hou2",
    "坏:huai4|waai6 壞:huai4|waai6 快:kuai4|faai3 慢:man4|maan6 走:zou3|zau2 跑:pao3|paau2 来:lai2|loi4 來:lai2|loi4",
    "回:hui2|wui4 归:gui1|gwai1 歸:gui1|gwai1 离:li2|lei4 離:li2|lei4 开:kai1|hoi1 開:kai1|hoi1 关:guan1|gwaan1",
    "關:guan1|gwaan1 落:luo4|lok6 起:qi3|hei2 升:sheng1|sing1 降:jiang4|gong3 停:ting2|ting4 留:liu2|lau4 等:deng3|dang2",
    "待:dai4|doi6 遇:yu4|jyu6 逢:feng2|fung4 别:bie2|bit6 別:bie2|bit6 寻:xun2|cam4 尋:xun2|cam4 找:zhao3|zaau2",
    "得:de2|dak1 失:shi1|sat1 放:fang4|fong3 手:shou3|sau2 抱:bao4|pou5 拥:yong1|jung2 擁:yong1|jung2 吻:wen3|man5",
    "痛:tong4|tung3 苦:ku3|fu2 甜:tian2|tim4 蜜:mi4|mat6 醉:zui4|zeoi3 醒:xing3|sing2 睡:shui4|seoi6 眠:mian2|min4",
    "独:du2|duk6 獨:du2|duk6 孤:gu1|gu1 单:dan1|daan1 單:dan1|daan1 双:shuang1|soeng1 雙:shuang1|soeng1 对:dui4|deoi3",
    "對:dui4|deoi3 错:cuo4|co3 錯:cuo4|co3 是:shi4|si6 非:fei1|fei1 有:you3|jau5 无:wu2|mou4 無:wu2|mou4",
    "不:bu4|bat1 也:ye3|jaa5 都:dou1|dou1 只:zhi3|zi2 要:yao4|jiu3 会:hui4|wui5 會:hui4|wui5 能:neng2|nang4",
    "可:ke3|ho2 以:yi3|ji5 为:wei4|wai4 為:wei4|wai4 何:he2|ho4 谁:shei2|seoi4 誰:shei2|seoi4 哪:na3|naa5",
    "这:zhe4|ze2 這:zhe4|ze2 那:na4|naa5 里:li3|leoi5 裏:li3|leoi5 外:wai4|ngoi6 前:qian2|cin4 后:hou4|hau6",
    "後:hou4|hau6 左:zuo3|zo2 右:you4|jau6 中:zhong1|zung1 东:dong1|dung1 東:dong1|dung1 西:xi1|sai1 南:nan2|naam4",
    "北:bei3|bak1 天:tian1|tin1 地:di4|dei6 世:shi4|sai3 界:jie4|gaai3 国:guo2|gwok3 國:guo2|gwok3 王:wang2|wong4",
    "子:zi3|zi2 女:nv3|neoi5 儿:er2|ji4 兒:er2|ji4 父:fu4|fu6 母:mu3|mou5 友:you3|jau5 朋:peng2|pang4",
    "一:yi1|jat1 二:er4|ji6 三:san1|saam1 四:si4|sei3 五:wu3|ng5 六:liu4|luk6 七:qi1|cat1 八:ba1|baat3",
    "九:jiu3|gau2 十:shi2|sap6 百:bai3|baak3 千:qian1|cin1 万:wan4|maan6 萬:wan4|maan6 亿:yi4|jik1 億:yi4|jik1"
  ].join(" ");

  const HANZI_MAP = {};
  HANZI_LEXICON_RAW.split(/\s+/).forEach(tok => {
    const idx = tok.indexOf(":");
    if (idx > 0) {
      const ch = tok.slice(0, idx);
      const [cmn, yue] = tok.slice(idx + 1).split("|");
      HANZI_MAP[ch] = { cmn: cmn || "la1", yue: yue || "laa1" };
    }
  });

  /* ~130 High-frequency Japanese lyric Kanji compounds & roots -> Hiragana */
  const JPN_KANJI_LIST = [
    ["夜空", "よぞら"], ["星空", "ほしぞら"], ["青空", "あおぞら"], ["夕暮れ", "ゆうぐれ"],
    ["明日", "あした"], ["今日", "きょう"], ["昨日", "きのう"], ["永遠", "えいえん"],
    ["世界", "せかい"], ["未来", "みらい"], ["記憶", "きおく"], ["季節", "きせつ"],
    ["言葉", "ことば"], ["笑顔", "えがお"], ["約束", "やくそく"], ["希望", "きぼう"],
    ["太陽", "たいよう"], ["向こう", "むこう"], ["静か", "しずか"], ["優し", "やさし"],
    ["悲し", "かなし"], ["寂し", "さびし"], ["懐かし", "なつかし"], ["美し", "うつくし"],
    ["愛", "あい"], ["恋", "こい"], ["心", "こころ"], ["空", "そら"], ["風", "かぜ"],
    ["夜", "よる"], ["夢", "ゆめ"], ["花", "はな"], ["桜", "さくら"], ["歌", "うた"],
    ["海", "うみ"], ["光", "ひかり"], ["涙", "なみだ"], ["君", "きみ"], ["私", "わたし"],
    ["僕", "ぼく"], ["時", "とき"], ["春", "はる"], ["夏", "なつ"], ["秋", "あき"],
    ["冬", "ふゆ"], ["星", "ほし"], ["月", "つき"], ["雨", "あめ"], ["雪", "ゆき"],
    ["声", "こえ"], ["道", "みち"], ["翼", "つばさ"], ["鳥", "とり"], ["雲", "くも"],
    ["街", "まち"], ["影", "かげ"], ["虹", "にじ"], ["波", "なみ"], ["炎", "ほのお"],
    ["命", "いのち"], ["瞳", "ひとみ"], ["手", "て"], ["目", "め"], ["旅", "たび"],
    ["森", "もり"], ["川", "かわ"], ["山", "やま"], ["朝", "あさ"], ["夕", "ゆう"],
    ["遠", "とお"], ["向", "む"], ["響", "ひび"], ["中", "なか"], ["静", "しず"],
    ["笑", "わら"], ["揺", "ゆ"], ["泣", "な"], ["飛", "と"], ["走", "はし"],
    ["歩", "ある"], ["見", "み"], ["聞", "き"], ["知", "し"], ["思", "おも"],
    ["忘", "わす"], ["信", "しん"], ["待", "ま"], ["会", "あ"], ["逢", "あ"],
    ["離", "はな"], ["帰", "かえ"], ["届", "とど"], ["輝", "かがや"], ["照", "て"],
    ["燃", "も"], ["消", "き"], ["咲", "さ"], ["散", "ち"], ["流", "なが"],
    ["満", "み"], ["白", "しろ"], ["黒", "くろ"], ["青", "あお"], ["赤", "あか"],
    ["色", "いろ"], ["音", "おと"], ["水", "みず"], ["火", "ひ"], ["大地", "だいち"],
    ["人", "ひと"], ["一人", "ひとり"], ["二人", "ふたり"], ["今", "いま"], ["過", "す"]
  ];

  /* Helper: map arbitrary IPA/orthographic vowel into canonical unit_bank vowel_class:
     ['a', 'e', 'i', 'nasal', 'o', 'oe', 'schwa', 'u', 'u_unround', 'y'] */
  function toVowelClass(vStr) {
    const s = String(vStr || "a").toLowerCase();
    if (s.includes("̃") || s.includes("ɑ̃") || s.includes("ɔ̃") || s.includes("ɛ̃")) return "nasal";
    if (s.includes("ə") || s.includes("ɚ") || s.includes("ɝ")) return "schwa";
    if (s.includes("ɯ") || s.includes("ɤ") || s.includes("ㅡ") || s.includes("ı") || s.includes("ư") || s.includes("ơ")) {
      return "u_unround";
    }
    if (s.includes("y") || s.includes("ü") || s.includes("ű")) return "y";
    if (s.includes("ø") || s.includes("œ") || s.includes("ö") || s.includes("ő")) return "oe";
    if (s.includes("i") || s.includes("ɪ") || s.includes("í")) return "i";
    if (s.includes("e") || s.includes("ɛ") || s.includes("æ") || s.includes("é")) return "e";
    if (s.includes("u") || s.includes("ʊ") || s.includes("ú")) return "u";
    if (s.includes("o") || s.includes("ɔ") || s.includes("ʌ") || s.includes("ó")) return "o";
    return "a";
  }

  function makeSyl({
    surface,
    phonemes,
    vowel_class = "a",
    onset_class = "open_vowel",
    coda_class = "open",
    is_marker = false,
    marker_type = "none",
    dur_mult = 1.0,
    tone_f0_st = 0.0,
    tone_slope_st = 0.0,
    phrase_break_after = false
  }) {
    // Normalize onset/coda classes to exact unit_bank_manifest enums
    let normOnset = onset_class;
    if (normOnset === "none") normOnset = "open_vowel";
    else if (normOnset === "nasal" || normOnset === "liquid" || normOnset === "glide") normOnset = "sonorant";
    else if (normOnset === "affricate" || normOnset === "emphatic") normOnset = "fricative";

    let normCoda = coda_class;
    if (normCoda === "stop") {
      normCoda = String(phonemes || "").includes("̚") ? "checked_stop" : "obstruent";
    } else if (normCoda === "liquid") {
      normCoda = "liquid_glide";
    }

    return {
      surface: surface || phonemes || "la",
      phonemes: phonemes || surface || "la",
      vowel_class,
      onset_class: normOnset,
      coda_class: normCoda,
      is_marker: Boolean(is_marker),
      marker_type: is_marker ? (marker_type || "typological") : "none",
      dur_mult,
      tone_f0_st,
      tone_slope_st,
      phrase_break_after: Boolean(phrase_break_after),
      dist_to_marker: is_marker ? 0 : 2
    };
  }

  /* Compute exact minimum distance to nearest H1 marker across parsed phrase */
  function finalizeSyllableDistances(syls) {
    if (!syls.length) {
      return [makeSyl({ surface: "la", phonemes: "la" })];
    }
    const markerIdxs = [];
    syls.forEach((s, idx) => {
      if (s.is_marker) markerIdxs.push(idx);
    });
    syls.forEach((s, idx) => {
      if (s.is_marker) {
        s.dist_to_marker = 0;
      } else if (!markerIdxs.length) {
        s.dist_to_marker = 3;
      } else {
        let best = 99;
        for (let k = 0; k < markerIdxs.length; k++) {
          best = Math.min(best, Math.abs(idx - markerIdxs[k]));
        }
        s.dist_to_marker = best;
      }
    });

    // Ensure a natural mid-phrase breath if >= 10 syllables have no punctuation break
    const hasBreak = syls.slice(0, -1).some(s => s.phrase_break_after);
    if (!hasBreak && syls.length >= 10) {
      const mid = Math.floor(syls.length / 2) - 1;
      if (syls[mid]) syls[mid].phrase_break_after = true;
    }
    return syls;
  }

  /* ========================================================================
     1. KOREAN (`kor`) — Exact Hangul Jamo Decomposition + Laryngeal Markers
     ======================================================================== */
  const KOR_ONSETS = ["k", "k͈", "n", "t", "t͈", "ɾ", "m", "p", "p͈", "s", "s͈", "", "tɕ", "t͈ɕ", "tɕʰ", "kʰ", "tʰ", "pʰ", "h"];
  const KOR_ONSET_CLASS = [
    "stop", "tense", "nasal", "stop", "tense", "liquid", "nasal", "stop", "tense",
    "fricative", "tense", "none", "affricate", "tense", "aspirated", "aspirated", "aspirated", "aspirated", "fricative"
  ];
  const KOR_VOWELS = ["a", "ɛ", "ja", "jɛ", "ʌ", "e", "jʌ", "je", "o", "wa", "wɛ", "ø", "jo", "u", "wʌ", "we", "y", "ju", "ɯ", "i", "ɯi"];
  const KOR_VCLASS = ["a", "e", "a", "e", "o", "e", "o", "e", "o", "a", "e", "e", "o", "u", "o", "e", "i", "u", "u_unround", "i", "u_unround"];
  const KOR_CODAS = ["", "k̚", "k̚", "k̚", "n", "n", "n", "t̚", "l", "k̚", "m", "l", "l", "l", "p̚", "l", "m", "p̚", "p̚", "t̚", "t̚", "ŋ", "t̚", "t̚", "k̚", "t̚", "p̚", "t̚"];

  function parseKorean(text) {
    const out = [];
    const tokens = text.trim().split(/(\s+|[,;.!?/]+)/);
    for (const tok of tokens) {
      if (!tok) continue;
      if (/^[,;.!?/]+$/.test(tok)) {
        if (out.length) out[out.length - 1].phrase_break_after = true;
        continue;
      }
      if (/^\s+$/.test(tok)) continue;

      let hasHangul = false;
      for (const ch of tok) {
        const code = ch.codePointAt(0);
        if (code >= 0xac00 && code <= 0xd7a3) {
          hasHangul = true;
          const sIdx = code - 0xac00;
          const L = Math.floor(sIdx / 588);
          const V = Math.floor((sIdx % 588) / 28);
          const T = sIdx % 28;

          const isAsp = L === 14 || L === 15 || L === 16 || L === 17;
          const isTense = L === 1 || L === 4 || L === 8 || L === 10 || L === 13;
          const codaIpa = KOR_CODAS[T] || "";
          let codaClass = "open";
          if (codaIpa === "n" || codaIpa === "m" || codaIpa === "ŋ") codaClass = "nasal";
          else if (codaIpa.includes("̚")) codaClass = "stop";

          out.push(
            makeSyl({
              surface: ch,
              phonemes: `${KOR_ONSETS[L]}${KOR_VOWELS[V]}${codaIpa}`,
              vowel_class: KOR_VCLASS[V],
              onset_class: KOR_ONSET_CLASS[L],
              coda_class: codaClass,
              is_marker: isAsp || isTense,
              marker_type: isAsp ? "laryngeal_aspirated" : isTense ? "laryngeal_tense" : "none",
              tone_f0_st: isAsp ? 1.35 : isTense ? 0.85 : 0.0,
              tone_slope_st: isAsp ? -0.9 : 0.0
            })
          );
        }
      }
      if (!hasHangul) {
        // Fallback romanized Korean
        parseGenericLatinWord(tok, "kor").forEach(s => out.push(s));
      }
    }
    return out;
  }

  /* ========================================================================
     2. JAPANESE (`jpn`) — Kanji + Hiragana/Katakana/Romaji Moraic Parser
     ======================================================================== */
  const JPN_DIGRAPHS = {
    きゃ: ["kja", "a", "stop"], きゅ: ["kju", "u", "stop"], きょ: ["kjo", "o", "stop"],
    しゃ: ["ɕa", "a", "fricative"], しゅ: ["ɕu", "u", "fricative"], しょ: ["ɕo", "o", "fricative"],
    ちゃ: ["tɕa", "a", "affricate"], ちゅ: ["tɕu", "u", "affricate"], ちょ: ["tɕo", "o", "affricate"],
    にゃ: ["ɲa", "a", "nasal"], にゅ: ["ɲu", "u", "nasal"], にょ: ["ɲo", "o", "nasal"],
    ひゃ: ["ça", "a", "fricative"], ひゅ: ["çu", "u", "fricative"], ひょ: ["ço", "o", "fricative"],
    みゃ: ["mja", "a", "nasal"], みゅ: ["mju", "u", "nasal"], みょ: ["mjo", "o", "nasal"],
    りゃ: ["ɾja", "a", "liquid"], りゅ: ["ɾju", "u", "liquid"], りょ: ["ɾjo", "o", "liquid"],
    ぎゃ: ["ɡja", "a", "stop"], ぎゅ: ["ɡju", "u", "stop"], ぎょ: ["ɡjo", "o", "stop"],
    じゃ: ["dʑa", "a", "affricate"], じゅ: ["dʑu", "u", "affricate"], じょ: ["dʑo", "o", "affricate"],
    びゃ: ["bja", "a", "stop"], びゅ: ["bju", "u", "stop"], びょ: ["bjo", "o", "stop"],
    ぴゃ: ["pja", "a", "stop"], ぴゅ: ["pju", "u", "stop"], ぴょ: ["pjo", "o", "stop"]
  };

  const JPN_MONO = {
    あ: ["a", "a", "none"], い: ["i", "i", "none"], う: ["ɯ", "u_unround", "none"], え: ["e", "e", "none"], お: ["o", "o", "none"],
    か: ["ka", "a", "stop"], き: ["ki", "i", "stop"], く: ["kɯ", "u_unround", "stop"], け: ["ke", "e", "stop"], こ: ["ko", "o", "stop"],
    さ: ["sa", "a", "fricative"], し: ["ɕi", "i", "fricative"], す: ["sɯ", "u_unround", "fricative"], せ: ["se", "e", "fricative"], そ: ["so", "o", "fricative"],
    た: ["ta", "a", "stop"], ち: ["tɕi", "i", "affricate"], つ: ["tsɯ", "u_unround", "affricate"], て: ["te", "e", "stop"], と: ["to", "o", "stop"],
    な: ["na", "a", "nasal"], に: ["ɲi", "i", "nasal"], ぬ: ["nɯ", "u_unround", "nasal"], ね: ["ne", "e", "nasal"], の: ["no", "o", "nasal"],
    は: ["ha", "a", "fricative"], ひ: ["çi", "i", "fricative"], ふ: ["ɸɯ", "u_unround", "fricative"], へ: ["he", "e", "fricative"], ほ: ["ho", "o", "fricative"],
    ま: ["ma", "a", "nasal"], み: ["mi", "i", "nasal"], む: ["mɯ", "u_unround", "nasal"], め: ["me", "e", "nasal"], も: ["mo", "o", "nasal"],
    や: ["ja", "a", "glide"], ゆ: ["jɯ", "u_unround", "glide"], よ: ["jo", "o", "glide"],
    ら: ["ɾa", "a", "liquid"], り: ["ɾi", "i", "liquid"], る: ["ɾɯ", "u_unround", "liquid"], れ: ["ɾe", "e", "liquid"], ろ: ["ɾo", "o", "liquid"],
    わ: ["wa", "a", "glide"], を: ["o", "o", "none"],
    が: ["ɡa", "a", "stop"], ぎ: ["ɡi", "i", "stop"], ぐ: ["ɡɯ", "u_unround", "stop"], げ: ["ɡe", "e", "stop"], ご: ["ɡo", "o", "stop"],
    ざ: ["za", "a", "fricative"], じ: ["dʑi", "i", "affricate"], ず: ["zɯ", "u_unround", "fricative"], ぜ: ["ze", "e", "fricative"], ぞ: ["zo", "o", "fricative"],
    だ: ["da", "a", "stop"], ぢ: ["dʑi", "i", "affricate"], づ: ["zɯ", "u_unround", "fricative"], で: ["de", "e", "stop"], ど: ["do", "o", "stop"],
    ば: ["ba", "a", "stop"], び: ["bi", "i", "stop"], ぶ: ["bɯ", "u_unround", "stop"], べ: ["be", "e", "stop"], ぼ: ["bo", "o", "stop"],
    ぱ: ["pa", "a", "stop"], ぴ: ["pi", "i", "stop"], ぷ: ["pɯ", "u_unround", "stop"], ぺ: ["pe", "e", "stop"], ぽ: ["po", "o", "stop"]
  };

  function parseJapanese(text) {
    let norm = text;
    for (const [kanji, kana] of JPN_KANJI_LIST) {
      norm = norm.split(kanji).join(kana);
    }
    // Convert Katakana -> Hiragana
    let hira = "";
    for (const ch of norm) {
      const cp = ch.codePointAt(0);
      if (cp >= 0x30a1 && cp <= 0x30f6) {
        hira += String.fromCodePoint(cp - 0x60);
      } else if (cp >= 0x4e00 && cp <= 0x9fff) {
        // Fallback for any rare Kanji via HANZI_MAP vowel or default mora
        const hz = HANZI_MAP[ch];
        hira += hz ? (hz.cmn.includes("a") ? "か" : hz.cmn.includes("i") ? "き" : "こ") : "ら";
      } else {
        hira += ch;
      }
    }

    // If purely Latin Romaji, parse via romaji syllable rules
    if (/[a-zA-Z]/.test(hira) && !/[\u3040-\u309f]/.test(hira)) {
      return parseRomajiJapanese(hira);
    }

    const out = [];
    let pendingGeminate = false;
    for (let i = 0; i < hira.length; i++) {
      const ch = hira[i];
      if (/[,;.!?、。/]/.test(ch)) {
        if (out.length) out[out.length - 1].phrase_break_after = true;
        continue;
      }
      if (/\s/.test(ch)) continue;

      if (ch === "っ") {
        pendingGeminate = true;
        continue;
      }
      if (ch === "ー" && out.length) {
        const prev = out[out.length - 1];
        prev.phonemes += "ː";
        prev.surface += "ー";
        prev.is_marker = true;
        prev.marker_type = "long_vowel";
        prev.dur_mult = Math.max(prev.dur_mult, 1.38);
        continue;
      }
      if (ch === "ん") {
        if (out.length) {
          const prev = out[out.length - 1];
          prev.phonemes += "ɴ";
          prev.surface += "ん";
          prev.coda_class = "nasal";
          prev.is_marker = true;
          prev.marker_type = "moraic_nasal_bilabial";
          prev.dur_mult = Math.max(prev.dur_mult, 1.32);
        } else {
          out.push(makeSyl({ surface: "ん", phonemes: "ɴ", vowel_class: "u_unround", onset_class: "nasal", coda_class: "nasal", is_marker: true, marker_type: "moraic_nasal_bilabial" }));
        }
        continue;
      }

      const pair = hira.slice(i, i + 2);
      let entry = JPN_DIGRAPHS[pair];
      let surf = pair;
      if (entry) {
        i += 1;
      } else {
        entry = JPN_MONO[ch];
        surf = ch;
      }
      if (!entry) continue;

      let [ipa, vClass, oClass] = entry;
      let isM = surf === "ふ" || pendingGeminate;
      let mType = pendingGeminate ? "moraic_geminate" : surf === "ふ" ? "moraic_nasal_bilabial" : "none";
      let durM = pendingGeminate ? 1.34 : 1.0;
      if (pendingGeminate) {
        ipa = ipa[0] + "ː" + ipa.slice(1);
        surf = "っ" + surf;
        pendingGeminate = false;
      }

      // Coalesce おう / えい long vowels
      const nextCh = hira[i + 1];
      if ((vClass === "o" && nextCh === "う") || (vClass === "e" && nextCh === "い")) {
        ipa += "ː";
        surf += nextCh;
        isM = true;
        mType = mType === "none" ? "long_vowel" : mType;
        durM = Math.max(durM, 1.35);
        i += 1;
      }

      out.push(
        makeSyl({
          surface: surf,
          phonemes: ipa,
          vowel_class: vClass,
          onset_class: oClass,
          coda_class: "open",
          is_marker: isM,
          marker_type: mType,
          dur_mult: durM
        })
      );
    }
    return out;
  }

  function parseRomajiJapanese(text) {
    const syls = parseGenericLatinWord(text, "jpn");
    syls.forEach(s => {
      const low = s.surface.toLowerCase();
      if (low.startsWith("fu")) {
        s.phonemes = "ɸɯ";
        s.vowel_class = "u_unround";
        s.is_marker = true;
        s.marker_type = "bilabial_fricative";
      } else if (low.endsWith("n") && !/[aeiou]$/.test(low)) {
        s.phonemes += "ɴ";
        s.coda_class = "nasal";
        s.is_marker = true;
        s.marker_type = "moraic_nasal";
      } else if (/([kstp])\1/.test(low)) {
        s.is_marker = true;
        s.marker_type = "geminate";
        s.dur_mult = 1.32;
      }
    });
    return syls;
  }

  /* ========================================================================
     3. MANDARIN (`cmn`) & CANTONESE (`yue`) — Hanzi + Pinyin/Jyutping
     ======================================================================== */
  function cmnSyllableToSyl(surface, pyTone) {
    const m = String(pyTone).toLowerCase().match(/^([a-züv]+?)([1-5])?$/);
    const body = m ? m[1] : "la";
    const tone = m && m[2] ? parseInt(m[2], 10) : 1;

    let onsetClass = "none";
    let isRetro = false;
    let ipaInit = "";
    if (body.startsWith("zh")) { ipaInit = "ʈʂ"; onsetClass = "retroflex"; isRetro = true; }
    else if (body.startsWith("ch")) { ipaInit = "ʈʂʰ"; onsetClass = "retroflex"; isRetro = true; }
    else if (body.startsWith("sh")) { ipaInit = "ʂ"; onsetClass = "retroflex"; isRetro = true; }
    else if (body.startsWith("r")) { ipaInit = "ɻ"; onsetClass = "retroflex"; isRetro = true; }
    else if (/^[bpmfdtnlgkhjqxzcs]/.test(body)) {
      ipaInit = body[0];
      onsetClass = /[mn]/.test(ipaInit) ? "nasal" : /[fsxh]/.test(ipaInit) ? "fricative" : /[l]/.test(ipaInit) ? "liquid" : "stop";
    }

    const codaClass = body.endsWith("ng") || body.endsWith("n") ? "nasal" : "open";
    const vClass = body.includes("i") || body.includes("ü") || body.includes("v") || body.includes("yu")
      ? "i"
      : body.includes("a")
        ? "a"
        : body.includes("o")
          ? "o"
          : body.includes("u")
            ? "u"
            : "e";

    // Tone F0 offset & slope (in semitones)
    const toneF0Map = { 1: 1.4, 2: 0.4, 3: -1.5, 4: 0.9, 5: -0.3 };
    const toneSlopeMap = { 1: 0.0, 2: 2.6, 3: -1.2, 4: -3.2, 5: -0.5 };
    const isContour = tone === 2 || tone === 3 || tone === 4;

    return makeSyl({
      surface,
      phonemes: `${body}${tone}`,
      vowel_class: vClass,
      onset_class: onsetClass,
      coda_class: codaClass,
      is_marker: isRetro || isContour,
      marker_type: isRetro ? "retroflex" : isContour ? "contour_tone" : "none",
      dur_mult: tone === 5 ? 0.72 : tone === 3 ? 1.14 : 1.0,
      tone_f0_st: toneF0Map[tone] || 0,
      tone_slope_st: toneSlopeMap[tone] || 0
    });
  }

  function yueSyllableToSyl(surface, jpTone) {
    const m = String(jpTone).toLowerCase().match(/^([a-z]+?)([1-6])?$/);
    const body = m ? m[1] : "laa";
    const tone = m && m[2] ? parseInt(m[2], 10) : 1;

    const isLabVelar = body.startsWith("gw") || body.startsWith("kw");
    const isChecked = /[ptk]$/.test(body);
    const codaClass = isChecked ? "stop" : /(ng|n|m)$/.test(body) ? "nasal" : "open";
    const onsetClass = isLabVelar
      ? "stop"
      : /^[mn]/.test(body)
        ? "nasal"
        : /^[fsh]/.test(body)
          ? "fricative"
          : /^[ljw]/.test(body)
            ? "glide"
            : /^[bdtgkcpz]/.test(body)
              ? "stop"
              : "none";

    const vClass = body.includes("aa") || body.includes("a")
      ? "a"
      : body.includes("i") || body.includes("yu")
        ? "i"
        : body.includes("e") || body.includes("oe") || body.includes("eo")
          ? "e"
          : body.includes("o")
            ? "o"
            : "u";

    const yueF0 = { 1: 1.8, 2: 0.6, 3: 0.2, 4: -1.8, 5: -0.9, 6: -1.0 };
    const yueSlope = { 1: 0.0, 2: 2.8, 3: 0.0, 4: -2.2, 5: 1.9, 6: 0.0 };
    const isToneMarker = tone === 2 || tone === 4 || tone === 5;
    const isM = isChecked || isLabVelar || isToneMarker;
    const mType = isChecked ? "checked_coda" : isLabVelar ? "labialized_velar" : isToneMarker ? "contour_tone" : "none";

    return makeSyl({
      surface,
      phonemes: isChecked ? `${body}̚${tone}` : `${body}${tone}`,
      vowel_class: vClass,
      onset_class: onsetClass,
      coda_class: codaClass,
      is_marker: isM,
      marker_type: mType,
      dur_mult: isChecked ? 0.70 : 1.0,
      tone_f0_st: yueF0[tone] || 0,
      tone_slope_st: yueSlope[tone] || 0
    });
  }

  function parseSinitic(text, lang) {
    const out = [];
    const fallbackPoolCmn = ["la1", "shi2", "chun1", "ge1", "feng1", "yue4", "shan1", "hai3"];
    const fallbackPoolYue = ["laa1", "sik1", "fung1", "jyut6", "go1", "hoi2", "sam1", "gwong1"];

    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (/[,;.!?，。！？、/]/.test(ch)) {
        if (out.length) out[out.length - 1].phrase_break_after = true;
        i += 1;
        continue;
      }
      if (/\s/.test(ch)) {
        i += 1;
        continue;
      }
      const cp = ch.codePointAt(0);
      if (cp >= 0x4e00 && cp <= 0x9fff) {
        const lex = HANZI_MAP[ch];
        if (lang === "yue") {
          const jp = lex ? lex.yue : fallbackPoolYue[cp % fallbackPoolYue.length];
          out.push(yueSyllableToSyl(ch, jp));
        } else {
          const py = lex ? lex.cmn : fallbackPoolCmn[cp % fallbackPoolCmn.length];
          out.push(cmnSyllableToSyl(ch, py));
        }
        i += 1;
        continue;
      }
      // Romanized Pinyin / Jyutping token (`chun1`, `gam1`, etc.)
      const rest = text.slice(i);
      const rm = rest.match(/^[a-zA-ZüÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+[1-6]?/);
      if (rm) {
        const tok = rm[0];
        let normTok = tok
          .replace(/[āēīōūǖ]/g, m0 => "aeiouü"["āēīōūǖ".indexOf(m0)] + "1")
          .replace(/[áéíóúǘ]/g, m0 => "aeiouü"["áéíóúǘ".indexOf(m0)] + "2")
          .replace(/[ǎěǐǒǔǚ]/g, m0 => "aeiouü"["ǎěǐǒǔǚ".indexOf(m0)] + "3")
          .replace(/[àèìòùǜ]/g, m0 => "aeiouü"["àèìòùǜ".indexOf(m0)] + "4");
        const numMatch = normTok.match(/([1-6])/);
        if (numMatch) {
          normTok = normTok.replace(/[1-6]/g, "") + numMatch[1];
        }
        out.push(lang === "yue" ? yueSyllableToSyl(tok, normTok) : cmnSyllableToSyl(tok, normTok));
        i += tok.length;
      } else {
        i += 1;
      }
    }
    return out;
  }

  /* ========================================================================
     4. ARABIC (`ara`) — Arabic Script + Romanized/Buckwalter Parser
     ======================================================================== */
  const ARA_CONS = {
    ب: ["b", "stop", "none"], ت: ["t", "stop", "none"], ث: ["θ", "fricative", "none"],
    ج: ["dʒ", "affricate", "none"], ح: ["ħ", "pharyngeal", "pharyngeal"], خ: ["χ", "uvular", "uvular"],
    د: ["d", "stop", "none"], ذ: ["ð", "fricative", "none"], ر: ["r", "liquid", "none"],
    ز: ["z", "fricative", "none"], س: ["s", "fricative", "none"], ش: ["ʃ", "fricative", "none"],
    ص: ["sˤ", "emphatic", "emphatic"], ض: ["dˤ", "emphatic", "emphatic"], ط: ["tˤ", "emphatic", "emphatic"],
    ظ: ["ðˤ", "emphatic", "emphatic"], ع: ["ʕ", "pharyngeal", "pharyngeal"], غ: ["ʁ", "uvular", "uvular"],
    ف: ["f", "fricative", "none"], ق: ["q", "uvular", "uvular"], ك: ["k", "stop", "none"],
    ل: ["l", "liquid", "none"], م: ["m", "nasal", "none"], ن: ["n", "nasal", "none"],
    ه: ["h", "fricative", "none"], ة: ["a", "none", "none"], ء: ["ʔ", "stop", "none"],
    أ: ["ʔa", "stop", "none"], إ: ["ʔi", "stop", "none"], آ: ["ʔaː", "stop", "none"]
  };

  function parseArabic(text) {
    if (!/[\u0600-\u06ff]/.test(text)) {
      const syls = parseGenericLatinWord(text, "ara");
      syls.forEach(s => {
        const low = s.surface.toLowerCase();
        if (/[37]|ħ|ʕ|kh|gh|q/.test(low)) {
          s.is_marker = true;
          s.marker_type = low.includes("q") ? "uvular" : "pharyngeal";
        }
      });
      return syls;
    }

    const out = [];
    const words = text.trim().split(/(\s+|[,;.!?،؛/]+)/);
    for (const w of words) {
      if (!w) continue;
      if (/^[,;.!?،؛/]+$/.test(w)) {
        if (out.length) out[out.length - 1].phrase_break_after = true;
        continue;
      }
      if (/^\s+$/.test(w)) continue;

      // Strip definite article assimilation smoothly & chunk consonants into natural CV/CVC Arabic syllables
      const clean = w.replace(/[\u0640\u064b-\u0652]/g, "");
      if (!clean) continue;

      let idx = 0;
      while (idx < clean.length) {
        const c0 = clean[idx];
        const next = clean[idx + 1] || "";
        const afterNext = clean[idx + 2] || "";

        let surf = c0;
        let vIpa = "a";
        let vClass = "a";
        let isLong = false;

        if (c0 === "ا" || c0 === "ى") {
          out.push(makeSyl({ surface: c0, phonemes: "aː", vowel_class: "a", dur_mult: 1.22 }));
          idx += 1;
          continue;
        }
        if (c0 === "و" && idx === 0) {
          out.push(makeSyl({ surface: "و", phonemes: "wa", vowel_class: "a", onset_class: "glide" }));
          idx += 1;
          continue;
        }
        if (c0 === "ي" && idx === 0) {
          out.push(makeSyl({ surface: "ي", phonemes: "ja", vowel_class: "a", onset_class: "glide" }));
          idx += 1;
          continue;
        }

        const cInfo = ARA_CONS[c0] || ["l", "liquid", "none"];
        let ipa = cInfo[0];
        let oClass = cInfo[1];
        let mType = cInfo[2];

        if (next === "ا" || next === "ى") {
          vIpa = "aː"; vClass = "a"; isLong = true; surf += next; idx += 2;
        } else if (next === "و") {
          vIpa = "uː"; vClass = "u"; isLong = true; surf += next; idx += 2;
        } else if (next === "ي") {
          vIpa = "iː"; vClass = "i"; isLong = true; surf += next; idx += 2;
        } else {
          vIpa = (idx + out.length) % 3 === 1 ? "i" : "a";
          vClass = vIpa;
          idx += 1;
        }

        // Attach word-final consonant as CVC coda so words don't create unnatural trailing vowelless stubs
        let codaIpa = "";
        let codaClass = "open";
        if (idx === clean.length - 1 && ARA_CONS[clean[idx]] && clean[idx] !== "ة") {
          const tailC = clean[idx];
          const tInfo = ARA_CONS[tailC];
          codaIpa = tInfo[0];
          surf += tailC;
          codaClass = tInfo[1] === "nasal" ? "nasal" : "stop";
          if (mType === "none" && tInfo[2] !== "none") mType = tInfo[2];
          idx += 1;
        } else if (!afterNext && next === "ة") {
          idx += 1;
        }

        const isM = mType !== "none";
        out.push(
          makeSyl({
            surface: surf,
            phonemes: ipa.endsWith("a") || ipa.endsWith("i") ? `${ipa}${codaIpa}` : `${ipa}${vIpa}${codaIpa}`,
            vowel_class: vClass,
            onset_class: oClass,
            coda_class: codaClass,
            is_marker: isM,
            marker_type: mType,
            dur_mult: isLong ? 1.24 : 1.0
          })
        );
      }
    }
    return out;
  }

  /* ========================================================================
     5. HINDI (`hin`) — Devanagari Akshara & Breathy/Retroflex Parser
     ======================================================================== */
  const HIN_CONS = {
    क: ["k", "stop", "none"], ख: ["kʰ", "aspirated", "none"], ग: ["ɡ", "stop", "none"], घ: ["ɡʱ", "breathy", "breathy_voiced"],
    च: ["tʃ", "affricate", "none"], छ: ["tʃʰ", "aspirated", "none"], ज: ["dʒ", "affricate", "none"], झ: ["dʒʱ", "breathy", "breathy_voiced"],
    ट: ["ʈ", "retroflex", "retroflex"], ठ: ["ʈʰ", "retroflex", "retroflex"], ड: ["ɖ", "retroflex", "retroflex"], ढ: ["ɖʱ", "breathy", "breathy_voiced"], ण: ["ɳ", "retroflex", "retroflex"],
    त: ["t", "stop", "none"], थ: ["tʰ", "aspirated", "none"], द: ["d", "stop", "none"], ध: ["dʱ", "breathy", "breathy_voiced"], न: ["n", "nasal", "none"],
    प: ["p", "stop", "none"], फ: ["pʰ", "aspirated", "none"], ब: ["b", "stop", "none"], भ: ["bʱ", "breathy", "breathy_voiced"], म: ["m", "nasal", "none"],
    य: ["j", "glide", "none"], र: ["ɾ", "liquid", "none"], ल: ["l", "liquid", "none"], व: ["ʋ", "glide", "none"],
    श: ["ʃ", "fricative", "none"], ष: ["ʂ", "retroflex", "retroflex"], स: ["s", "fricative", "none"], ह: ["ɦ", "fricative", "none"]
  };

  const HIN_MATRAS = {
    "ा": ["aː", "a", 1.22], "ि": ["ɪ", "i", 0.95], "ी": ["iː", "i", 1.22],
    "ु": ["ʊ", "u", 0.95], "ू": ["uː", "u", 1.22], "े": ["eː", "e", 1.18],
    "ै": ["ɛː", "e", 1.20], "ो": ["oː", "o", 1.18], "ौ": ["ɔː", "o", 1.20], "ृ": ["ɾɪ", "i", 1.0]
  };

  const HIN_INDEP_V = {
    अ: ["ə", "a"], आ: ["aː", "a"], इ: ["ɪ", "i"], ई: ["iː", "i"], उ: ["ʊ", "u"], ऊ: ["uː", "u"], ए: ["eː", "e"], ऐ: ["ɛː", "e"], ओ: ["oː", "o"], औ: ["ɔː", "o"]
  };

  function parseHindi(text) {
    if (!/[\u0900-\u097f]/.test(text)) {
      const syls = parseGenericLatinWord(text, "hin");
      syls.forEach(s => {
        const low = s.surface.toLowerCase();
        if (/(bh|dh|gh|jh)/.test(low)) {
          s.is_marker = true;
          s.marker_type = "breathy_voiced";
        }
      });
      return syls;
    }

    const out = [];
    const tokens = text.trim().split(/(\s+|[,;.!?।/]+)/);
    for (const w of tokens) {
      if (!w) continue;
      if (/^[,;.!?।/]+$/.test(w)) {
        if (out.length) out[out.length - 1].phrase_break_after = true;
        continue;
      }
      if (/^\s+$/.test(w)) continue;

      const chars = Array.from(w.replace(/\u093c/g, "")); // normalize nukta
      let i = 0;
      while (i < chars.length) {
        const ch = chars[i];
        if (HIN_INDEP_V[ch]) {
          const [vIpa, vCl] = HIN_INDEP_V[ch];
          out.push(makeSyl({ surface: ch, phonemes: vIpa, vowel_class: vCl }));
          i += 1;
          continue;
        }
        if (!HIN_CONS[ch]) {
          i += 1;
          continue;
        }
        let [cIpa, oClass, mType] = HIN_CONS[ch];
        let surf = ch;
        i += 1;

        // Conjunct cluster (`्` virama)
        if (chars[i] === "्" && HIN_CONS[chars[i + 1]]) {
          const [c2Ipa, , m2] = HIN_CONS[chars[i + 1]];
          surf += "्" + chars[i + 1];
          cIpa += c2Ipa;
          if (mType === "none" && m2 !== "none") mType = m2;
          i += 2;
        }

        let vIpa = "ə";
        let vClass = "a";
        let durM = 1.0;
        if (HIN_MATRAS[chars[i]]) {
          [vIpa, vClass, durM] = HIN_MATRAS[chars[i]];
          surf += chars[i];
          i += 1;
        }

        let codaClass = "open";
        let codaIpa = "";
        if (chars[i] === "ं" || chars[i] === "ँ") {
          codaIpa = "̃";
          codaClass = "nasal";
          surf += chars[i];
          i += 1;
        }

        // Word-final schwa deletion in Hindi: attach bare final consonant as coda of previous syllable
        if (i === chars.length - 1 && HIN_CONS[chars[i]]) {
          const [tailIpa, tClass, tMarker] = HIN_CONS[chars[i]];
          codaIpa += tailIpa;
          surf += chars[i];
          codaClass = tClass === "nasal" ? "nasal" : "stop";
          if (mType === "none" && tMarker !== "none") mType = tMarker;
          i += 1;
        }

        out.push(
          makeSyl({
            surface: surf,
            phonemes: `${cIpa}${vIpa}${codaIpa}`,
            vowel_class: vClass,
            onset_class: oClass,
            coda_class: codaClass,
            is_marker: mType !== "none",
            marker_type: mType,
            dur_mult: durM
          })
        );
      }
    }
    return out;
  }

  /* ========================================================================
     6. VIETNAMESE (`vie`) — Monosyllabic 6-Tone + Implosive + /ɯ ɤ/ Parser
     ======================================================================== */
  function parseVietnamese(text) {
    const out = [];
    const tokens = text.trim().split(/(\s+|[,;.!?/]+)/);
    for (const tok of tokens) {
      if (!tok) continue;
      if (/^[,;.!?/]+$/.test(tok)) {
        if (out.length) out[out.length - 1].phrase_break_after = true;
        continue;
      }
      if (/^\s+$/.test(tok)) continue;

      const nfd = tok.normalize("NFD");
      let tone = 1;
      if (/\u0300/.test(nfd)) tone = 2; // huyền (low falling)
      else if (/\u0301/.test(nfd)) tone = 3; // sắc (high rising)
      else if (/\u0309/.test(nfd)) tone = 4; // hỏi (dipping)
      else if (/\u0303/.test(nfd)) tone = 5; // ngã (creaky rising)
      else if (/\u0323/.test(nfd)) tone = 6; // nặng (low glottal)

      const low = tok.toLowerCase();
      const baseAscii = nfd.replace(/[\u0300-\u0303\u0309\u0323]/g, "").normalize("NFC").toLowerCase();

      const isImplosive = baseAscii.startsWith("đ") || (baseAscii.startsWith("b") && !baseAscii.startsWith("bh"));
      const isBackUnround = /[ươ]/.test(baseAscii);
      const isContour = tone >= 3;

      let vClass = "a";
      if (isBackUnround) vClass = "u_unround";
      else if (/[iêy]/.test(baseAscii)) vClass = baseAscii.includes("i") || baseAscii.includes("y") ? "i" : "e";
      else if (/[uôo]/.test(baseAscii)) vClass = baseAscii.includes("u") ? "u" : "o";
      else if (/[e]/.test(baseAscii)) vClass = "e";

      const codaClass = /(ng|nh|n|m)$/.test(baseAscii)
        ? "nasal"
        : /(p|t|c|ch)$/.test(baseAscii)
          ? "stop"
          : "open";
      const onsetClass = isImplosive
        ? "stop"
        : /^(ng|nh|m|n)/.test(baseAscii)
          ? "nasal"
          : /^(kh|ph|th|s|x|v|h|g|r|d|gi)/.test(baseAscii)
            ? "fricative"
            : /^[l]/.test(baseAscii)
              ? "liquid"
              : "stop";

      const vieF0 = { 1: 0.4, 2: -1.1, 3: 1.5, 4: -1.4, 5: 1.0, 6: -1.8 };
      const vieSlope = { 1: 0.0, 2: -1.6, 3: 2.5, 4: 1.1, 5: 2.2, 6: -2.0 };
      const isM = isImplosive || isBackUnround || isContour;
      const mType = isImplosive
        ? "implosive"
        : isBackUnround
          ? "back_unrounded"
          : isContour
            ? "contour_tone"
            : "none";

      let ipa = baseAscii
        .replace(/^đ/, "ɗ")
        .replace(/^b/, "ɓ")
        .replace(/ư/g, "ɯ")
        .replace(/ơ/g, "ɤ")
        .replace(/ng/g, "ŋ")
        .replace(/nh/g, "ɲ");

      out.push(
        makeSyl({
          surface: low,
          phonemes: `${ipa}${tone}`,
          vowel_class: vClass,
          onset_class: onsetClass,
          coda_class: codaClass,
          is_marker: isM,
          marker_type: mType,
          dur_mult: codaClass === "stop" ? 0.78 : 1.0,
          tone_f0_st: vieF0[tone] || 0,
          tone_slope_st: vieSlope[tone] || 0
        })
      );
    }
    return out;
  }

  /* ========================================================================
     7. EUROPEAN & TURKIC ORTHOGRAPHIC SYLLABIFIER + TYPOLOGICAL RULES
        (`fra`, `spa`, `fin`, `hun`, `swe`, `tur`, `aze`, `eng`)
     ======================================================================== */
  const VOWEL_RE = /[aeiouyäöüőűáéíóúàèìòùâêîôûëïœæıə]/i;

  function syllabifyWord(word, lang) {
    const clean = word.replace(/^['’]+|['’]+$/g, "");
    if (!clean) return [];

    // Strip silent trailing French -e / -es on multi-syllable words
    let working = clean;
    if (lang === "fra" && working.length > 3 && /es?$/i.test(working) && VOWEL_RE.test(working.slice(0, -2))) {
      working = working.replace(/es?$/i, "");
    }
    if (lang === "eng" && working.length > 3 && /[^aeiouy]e$/i.test(working) && !/le$/i.test(working) && VOWEL_RE.test(working.slice(0, -1))) {
      working = working.slice(0, -1);
    }

    // Locate vowel nucleus spans
    const nuclei = [];
    let i = 0;
    while (i < working.length) {
      if (VOWEL_RE.test(working[i])) {
        let j = i + 1;
        while (j < working.length && VOWEL_RE.test(working[j])) {
          // Keep hiatus split in Romance/Turkish where needed, coalesce diphthongs/long vowels
          const pair = working.slice(j - 1, j + 1).toLowerCase();
          if ((lang === "tur" || lang === "aze") && pair[0] !== pair[1]) break;
          if (lang === "spa" && /^[aeo][aeo]$/.test(pair)) break;
          j += 1;
        }
        nuclei.push([i, j]);
        i = j;
      } else {
        i += 1;
      }
    }

    if (!nuclei.length) return [clean];
    if (nuclei.length === 1) return [clean];

    const chunks = [];
    let segStart = 0;
    for (let k = 0; k < nuclei.length - 1; k++) {
      const curEnd = nuclei[k][1];
      const nextStart = nuclei[k + 1][0];
      const consSpan = nextStart - curEnd;
      let splitAt = curEnd;
      if (consSpan === 1) {
        splitAt = curEnd; // V.CV
      } else if (consSpan >= 2) {
        const cluster = working.slice(curEnd, nextStart).toLowerCase();
        const onsetDigraph = /(ch|sh|th|ph|gh|gn|gy|ny|ty|sj|stj|skj|tr|dr|pr|br|kr|gr|fr|pl|bl|kl|gl|fl)$/.test(cluster);
        splitAt = onsetDigraph && consSpan === 2 ? curEnd : nextStart - 1;
      }
      chunks.push(working.slice(segStart, splitAt));
      segStart = splitAt;
    }
    chunks.push(working.slice(segStart));
    return chunks.filter(Boolean);
  }

  function classifyLatinSyllable(chunk, wordIdx, sylIdxInWord, totalSylsInWord, lang) {
    const low = chunk.toLowerCase();
    let phonemes = low;
    let vClass = toVowelClass(low);
    let isM = false;
    let mType = "none";
    let durMult = 1.0;
    let toneF0 = 0.0;
    let toneSlope = 0.0;

    // Onset & coda coarse classes
    let onsetClass = "none";
    if (/^[mnɲ]/.test(low)) onsetClass = "nasal";
    else if (/^(ch|sh|sj|th|ph|f|s|z|v|h|x|j|ğ|r)/.test(low)) onsetClass = "fricative";
    else if (/^[l]/.test(low)) onsetClass = "liquid";
    else if (/^[wy]/.test(low) && VOWEL_RE.test(low[1] || "")) onsetClass = "glide";
    else if (!VOWEL_RE.test(low[0])) onsetClass = "stop";

    let codaClass = "open";
    if (/(ng|n|m)$/.test(low)) codaClass = "nasal";
    else if (!VOWEL_RE.test(low[low.length - 1])) codaClass = "stop";

    if (lang === "fra") {
      if (/(an|am|en|em|on|om|in|im|ain|ein|un)(?![aeiouy])/i.test(low)) {
        isM = true;
        mType = "nasal_vowel";
        vClass = "nasal";
        phonemes = low.replace(/(an|am|en|em)/, "ɑ̃").replace(/(on|om)/, "ɔ̃").replace(/(in|im|ain|ein|un)/, "ɛ̃");
        codaClass = "open";
      }
      if (low.includes("r")) {
        isM = true;
        if (mType === "none") mType = "uvular_rhotic";
        phonemes = phonemes.replace(/r/g, "ʁ");
      }
      phonemes = phonemes.replace(/ou/g, "u").replace(/oi/g, "wa").replace(/eau|au/g, "o").replace(/ch/g, "ʃ");
    } else if (lang === "spa") {
      if (low.includes("rr") || (sylIdxInWord === 0 && low.startsWith("r"))) {
        isM = true;
        mType = "alveolar_trill";
        phonemes = low.replace(/rr|^r/, "rː");
      } else if (low.includes("ñ")) {
        isM = true;
        mType = "spirant_palatal";
        phonemes = low.replace(/ñ/g, "ɲ");
      } else if (sylIdxInWord > 0 && /^[bdg]/.test(low)) {
        isM = true;
        mType = "spirant_palatal";
        phonemes = low.replace(/^b/, "β").replace(/^d/, "ð").replace(/^g/, "ɣ");
      }
    } else if (lang === "fin") {
      const hasLongV = /(aa|ee|ii|oo|uu|yy|ää|öö)/.test(low);
      const hasFrontR = /[yö]/.test(low);
      const hasGem = /([kptlmsnr])\1/.test(low);
      if (hasLongV || hasGem || hasFrontR) {
        isM = true;
        mType = hasLongV ? "long_vowel" : hasGem ? "geminate" : "front_rounded";
        if (hasLongV) {
          durMult = 1.40;
          phonemes = low.replace(/([aeiouyäö])\1/, "$1ː");
        } else if (hasGem) {
          durMult = 1.28;
        }
      }
      phonemes = phonemes.replace(/ä/g, "æ").replace(/ö/g, "ø");
    } else if (lang === "hun") {
      const hasPal = /(gy|ny|ty)/.test(low);
      const hasLongV = /[áéíóőúű]/.test(low);
      const hasFrontR = /[öőüű]/.test(low);
      if (hasPal || hasLongV || hasFrontR) {
        isM = true;
        mType = hasPal ? "palatal_stop_nasal" : hasLongV ? "long_vowel" : "front_rounded";
        if (hasLongV) durMult = 1.36;
      }
      phonemes = low.replace(/gy/g, "ɟ").replace(/ny/g, "ɲ").replace(/ty/g, "c").replace(/sz/g, "s").replace(/s(?!=z)/g, "ʃ");
    } else if (lang === "swe") {
      const hasSje = /(sj|stj|skj|sch)/.test(low) || (/^(sk|tj|kj)[eiyäö]/.test(low));
      const hasFrontR = /[yö]/.test(low);
      if (hasSje || hasFrontR || (sylIdxInWord === 0 && totalSylsInWord >= 2)) {
        if (hasSje) {
          isM = true;
          mType = "sje_fricative";
          phonemes = low.replace(/stj|skj|sj|sch/, "ɧ");
        } else if (hasFrontR) {
          isM = true;
          mType = "front_rounded";
        } else if (totalSylsInWord === 2 && sylIdxInWord === 0) {
          // Swedish Accent II subtle two-peak pitch inflection
          isM = true;
          mType = "long_vowel";
          durMult = 1.24;
          toneF0 = 0.8;
          toneSlope = -1.3;
        }
      }
    } else if (lang === "tur" || lang === "aze") {
      const hasBackUnr = low.includes("ı");
      const hasFrontR = /[öü]/.test(low);
      const hasUvular = lang === "aze" && /[qxğ]/.test(low);
      if (hasBackUnr || hasFrontR || hasUvular) {
        isM = true;
        mType = hasBackUnr ? "high_back_unrounded" : hasUvular ? "uvular_dorsal" : "front_rounded";
      }
      if (hasBackUnr) vClass = "u_unround";
      if (low.includes("ğ")) durMult = 1.25;
      phonemes = low
        .replace(/ı/g, "ɯ")
        .replace(/ö/g, "ø")
        .replace(/ü/g, "y")
        .replace(/ş/g, "ʃ")
        .replace(/ç/g, "tʃ")
        .replace(/ə/g, "æ")
        .replace(/ğ/g, "ː");
    } else if (lang === "eng") {
      const isFuncSchwa = totalSylsInWord === 1 && /^(the|a|an|of|to|in|and)$/.test(low);
      const isUnstressedAffix = totalSylsInWord >= 2 && sylIdxInWord > 0 && /(er|en|el|le|or|ar|om)$/.test(low);
      const hasRhotic = /(er|ir|ur|ar|or|ear|our)/.test(low) || low.includes("r");
      if (hasRhotic) {
        isM = true;
        mType = "rhotic";
        phonemes = low.replace(/(er|ir|ur)/, "ɚ").replace(/r/g, "ɹ");
      } else if (isFuncSchwa || isUnstressedAffix) {
        isM = true;
        mType = "schwa";
        vClass = "schwa";
        phonemes = low.replace(/[aeiouy]+/, "ə");
        durMult = 0.78;
      }
    }

    return makeSyl({
      surface: chunk,
      phonemes,
      vowel_class: vClass,
      onset_class: onsetClass,
      coda_class: codaClass,
      is_marker: isM,
      marker_type: mType,
      dur_mult: durMult,
      tone_f0_st: toneF0,
      tone_slope_st: toneSlope
    });
  }

  function parseGenericLatinWord(text, lang) {
    const out = [];
    const tokens = text.trim().split(/(\s+|[,;.!?/—–-]+)/);
    let wCounter = 0;
    for (const tok of tokens) {
      if (!tok) continue;
      if (/^[,;.!?/—–-]+$/.test(tok)) {
        if (out.length && /[,;.!?/]/.test(tok)) out[out.length - 1].phrase_break_after = true;
        continue;
      }
      if (/^\s+$/.test(tok)) continue;

      const chunks = syllabifyWord(tok, lang);
      chunks.forEach((ch, sIdx) => {
        out.push(classifyLatinSyllable(ch, wCounter, sIdx, chunks.length, lang));
      });
      wCounter += 1;
    }
    return out;
  }

  /* ========================================================================
     Master Entry Point: `parseLyrics(lang, text)`
     ======================================================================== */
  function parseLyrics(lang, text) {
    const code = String(lang || "eng").toLowerCase();
    const raw = String(text || "").trim() || (PRESET_LYRICS[code] ? PRESET_LYRICS[code][0] : "la la la");

    let syls = [];
    if (code === "kor") syls = parseKorean(raw);
    else if (code === "jpn") syls = parseJapanese(raw);
    else if (code === "cmn" || code === "yue") syls = parseSinitic(raw, code);
    else if (code === "ara") syls = parseArabic(raw);
    else if (code === "hin") syls = parseHindi(raw);
    else if (code === "vie") syls = parseVietnamese(raw);
    else syls = parseGenericLatinWord(raw, code);

    // Cap overly long pasted essays at 40 syllables so synthesis always stays < 100 ms
    if (syls.length > 40) {
      syls = syls.slice(0, 40);
    }
    return finalizeSyllableDistances(syls);
  }

  const G2PClient = {
    PRESET_LYRICS,
    parseLyrics,
    toVowelClass
  };

  root.G2PClient = G2PClient;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = G2PClient;
  }
})(typeof window !== "undefined" ? window : globalThis);
