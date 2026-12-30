// Ordered from the typist's side. Reserve the last slots for symbols
// and graphemes outside the common alphabet of the selected language.
const latin = "qwertyuiop[]asdfghjkl;'zxcvbnm,./";
const cyr = 'йцукенгшщзхъфывапролджэячсмитьбюё';
const arabic = 'ضصثقفغعهخحجدشسيبلاتنمكطئءؤرلاىةوزظذأإآًٌٍَُِّْ،؟';
const devanagari = 'औऐआईऊभङघधझढञओएअइउफऱखथछठऑऒऍँणऩऴळशष।ौैाीूबहगदजड़ोे्िुपरकतचटंमनवलसयऋ';
const layouts = {
  fa:'ضصثقفغعهخحجچشسیبلاتنمکگظطزرذدپوآأإؤئءةيكىۀ،.؟؛',
  ar:arabic, ur:'قوعرتےءیہمپاسدفگحجکلزشچطبننںصضثغخٹڈڑژذظآؤئۃھ،۔؟',
  'ku-Sorani':'چصپقفغهعخحجدشسیبلاتنمکگئڕرۆوڵەزژڤێوو،؟',
  ru:cyr, uk:'йцукенгшщзхїфівапролджєячсмитьбюґ', be:cyr+'іў',
  kk:cyr+'әіңғүұқөһ', ky:cyr+'ңөү', mn:cyr+'өү', tg:cyr+'ғӣқӯҳҷ',
  ba:cyr+'әөҡғҫҙһүң', tt:cyr+'әүҗңөһ', 'uz-Cyrl':cyr+'ўқғҳ',
  'uz-Latin-Russian':latin+cyr, bg:cyr, sr:'љњертзуиопшђасдфгхјклчћжџцвбнм',
  mk:'љњертѕуиопшѓасдфгхјклчќжџцвбнм', el:'ςερτυθιοπασδφγηξκλζχψωβνμάέήίόύώϊϋΐΰ',
  tr:'qwertyuıopğüasdfghjklşizxcvbnmöç', az:'qwertyuıopöğasdfghjklıəzxcvbnmçşüi',
  fr:'azertyuiopqsdfghjklmwxcvbnàâæçéèêëîïôœùûüÿ',
  de:'qwertzuiopüasdfghjklöäyxcvbnmß',
  he:'קראטוןםפשדגכעיחלךףזסבהנמצתץ', hi:devanagari,mr:devanagari,
  ko:'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅁㄴㅇㄹㅎㅗㅓㅏㅣㅋㅌㅊㅍㅠㅜㅡㅃㅉㄸㄲㅆㅒㅖ',
  ja:'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんっゃゅょー。、',
  'ja-Kana':'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンッャュョー。、',
  zh:'的一是不了在人有我他这中大来上个到说们为子和你地出道也时年得就那要下以生会自着去之过家学对可她里后小么，。？！',
  'zh-Hant':'的一是不了在人有我他這中大來上個到說們為子和你地出道也時年得就那要下以生會自著去之過家學對可她裡後小麼，。？！',
  yue:'嘅係唔我你佢哋喺有冇一個人咗呢啲都好就同咁要會去做講可以到而家嚟睇畀為呀啦得多點樣，。？！',
  th:'ๆไำพะัีรนยบลฟหกดเ้่าสวงผปแอิืทมใฝฎฑธํ๊ณญฐฤฆฏโฌ็๋ษศซฉฮ์ฒฬฦขชจคตภถุึ',
  lo:'ກຂຄງຈສຊຍດຕຖທນບປຜຝພຟມຢຣລວຫອຮະັາຳິີຶືຸູເແໂໃໄ່້໊໋',
  my:'ကခဂဃငစဆဇဈညဋဌဍဎဏတထဒဓနပဖဗဘမယရလဝသဟဠအာိီုူေဲံ့း်ျြွှ',
  ka:'ქწერტყუიოპასდფგჰჯკლზხცვბნმჭღთშჟძჩტ', hy:'աբգդեզէըթժիլխծկհձղճմյնշոչպջռսվտրցւփքևօֆ',
  am:'ሀለሐመሠረሰሸቀበተቸኀነኘአከኸወዐዘዠየደጀገጠጨጰጸፀፈፐ',
  si:'අආඇඈඉඊඋඌඑඒඔඕකඛගඝඟචජටඩණතදනපබමයරලවශෂසහළෆාැිීුූේ'
};
const extra = {
  es:'ñáéíóúü¿¡', it:'àèéìòù', pt:'áâãàçéêíóôõú', pl:'ąćęłńóśźż',
  cs:'áčďéěíňóřšťúůýž', sk:'áäčďéíĺľňóôŕšťúýž', vi:'ăâđêôơư',
  sr_latn:'čćđšž',hr:'čćđšž',bs:'čćđšž',sl:'čšž',nl:'ëïé',sv:'åäö',fi:'åäö',
  no:'åøæ',da:'åøæ',is:'þðæöáéíóúý',af:'êëîïôû',hu:'áéíóöőúüű',et:'õäöüšž',
  ro:'ăâîșț',sq:'ëç',lt:'ąčęėįšųūž',lv:'āčēģīķļņšūž',ku:'çêîşû',tk:'äçňöşüýž',uz:'ʻʼ'
};
const indic = {bn:0x980,as:0x980,pa:0xa00,gu:0xa80,or:0xb00,ta:0xb80,te:0xc00,kn:0xc80,ml:0xd00};
export function alphabet(code) {
  const base = code.split('-')[0];
  let letters = layouts[code] || layouts[base];
  if (indic[base]) {
    letters = Array.from({length:75},(_,i)=>String.fromCodePoint(indic[base]+5+i))
      .filter(c=>/\p{L}/u.test(c)).join('')+(base==='as'?'ৰৱ':'');
  }
  letters ||= latin+(extra[code]||extra[base]||'');
  const common = [...new Set(letters+'0123456789.,?!-')].slice(0,68);
  const symbols = [..."(){}:;@#$%&*+=_/<>’!“”«»"].filter(c=>!common.includes(c));
  return common.concat(symbols.slice(0,Math.max(0,60-common.length)));
}
