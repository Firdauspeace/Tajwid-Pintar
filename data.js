/* ===== KANDUNGAN TAJWID TAHUN 4 =====
   Ikut susunan buku teks Tajwid Tahun 4 JAIS (ISBN 978-967-0197-58-6).
   Ubah bab, nota, contoh dan soalan di sini. Enjin permainan ada dalam game.js.
   Contoh: [kalimah, huruf selepas (atau huruf qalqalah / huruf selepas al), jenis, rujukan surah:ayat]
   jenis: N = nun sakinah, T = tanwin */
const RULES = {
  izhar:  { ch:0, name:"Izhar Halqi", how:"Bunyi nun dibaca dengan jelas, tanpa dengung.", letters:"ء ه ع ح غ خ", ex:[
    ["مَنْ آمَنَ","ء","N","2:62"],["مِنْ خَوْفٍ","خ","N","106:4"],["مِنْ عَلَقٍ","ع","N","96:2"],["مِنْهُمْ","ه","N","2:75"],
    ["وَانْحَرْ","ح","N","108:2"],["مِنْ غِلٍّ","غ","N","7:43"],["نَارٌ حَامِيَةٌ","ح","T","101:11"],["كُفُوًا أَحَدٌ","ء","T","112:4"],["سَلَامٌ هِيَ","ه","T","97:5"]]},
  maal:   { ch:0, name:"Idgham Bighunnah", how:"Nun dimasukkan ke dalam huruf selepasnya dengan dengung.", letters:"ي ن م و", ex:[
    ["فَمَنْ يَعْمَلْ","ي","N","99:7"],["خَيْرًا يَرَهُ","ي","T","99:7"],["مِنْ نِعْمَةٍ","ن","N","92:19"],["مِنْ مَسَدٍ","م","N","111:5"],
    ["لَهَبٍ وَتَبَّ","و","T","111:1"],["مِنْ مَاءٍ","م","N","86:6"],["مِنْ وَالٍ","و","N","13:11"],["يَوْمَئِذٍ نَاعِمَةٌ","ن","T","88:8"]]},
  bila:   { ch:0, name:"Idgham Bila Ghunnah", how:"Nun dimasukkan ke dalam huruf selepasnya tanpa dengung.", letters:"ل ر", ex:[
    ["مِنْ رَبِّهِمْ","ر","N","2:5"],["وَيْلٌ لِكُلِّ","ل","T","104:1"],["غَفُورٌ رَحِيمٌ","ر","T","2:173"],["هُدًى لِلْمُتَّقِينَ","ل","T","2:2"],
    ["أَنْ رَآهُ","ر","N","96:7"],["عِيشَةٍ رَاضِيَةٍ","ر","T","101:7"],["لَئِنْ لَمْ","ل","N","96:15"]]},
  iqlab:  { ch:0, name:"Iqlab", how:"Bunyi nun ditukar menjadi bunyi mim, dengan dengung.", letters:"ب", ex:[
    ["مِنْ بَعْدِ","ب","N","98:4"],["لَيُنْبَذَنَّ","ب","N","104:4"],["سَمِيعٌ بَصِيرٌ","ب","T","22:61"],["أَنْبِئْهُمْ","ب","N","2:33"],
    ["مَنْ بَخِلَ","ب","N","92:8"],["بِذَنْبِهِمْ","ب","N","91:14"],["لَنَسْفَعًا بِالنَّاصِيَةِ","ب","T","96:15"]]},
  ikhfa:  { ch:0, name:"Ikhfa' Haqiqi", how:"Bunyi nun disembunyikan, antara izhar dan idgham, dengan dengung.", letters:"ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك", ex:[
    ["مِنْ شَرِّ","ش","N","113:2"],["أَنْتُمْ","ت","N","109:3"],["مِنْ قَبْلِ","ق","N","2:25"],["الْإِنْسَانَ","س","N","95:4"],
    ["مِنْ جُوعٍ","ج","N","106:4"],["مِنْ طِينٍ","ط","N","6:2"],["نَارًا ذَاتَ","ذ","T","111:3"],["عَنْ صَلَاتِهِمْ","ص","N","107:5"],
    ["مَنْ ثَقُلَتْ","ث","N","101:6"],["أَنْزَلْنَاهُ","ز","N","97:1"],["كِرَامًا كَاتِبِينَ","ك","T","82:11"]]},
  ikhfaS: { ch:1, name:"Ikhfa' Syafawi", how:"Bunyi mim disembunyikan di bibir, dengan dengung.", letters:"ب", ex:[
    ["تَرْمِيهِمْ بِحِجَارَةٍ","ب","M","105:4"],["رَبَّهُمْ بِهِمْ","ب","M","100:11"],["هُمْ بِمُؤْمِنِينَ","ب","M","2:8"],["يَعْتَصِمْ بِاللَّهِ","ب","M","3:101"],["أَمْ بِهِ","ب","M","34:8"]]},
  mithl:  { ch:1, name:"Idgham Mithlain Syafawi", how:"Mim dimasukkan ke dalam mim selepasnya, dengan dengung.", letters:"م", ex:[
    ["أَطْعَمَهُمْ مِنْ","م","M","106:4"],["وَآمَنَهُمْ مِنْ","م","M","106:4"],["عَلَيْهِمْ مُؤْصَدَةٌ","م","M","104:8"],["كَمْ مِنْ","م","M","2:249"],["قُلُوبِهِمْ مَرَضٌ","م","M","2:10"]]},
  izharS: { ch:1, name:"Izhar Syafawi", how:"Bunyi mim dibaca dengan jelas, tanpa dengung.", letters:"semua huruf kecuali م dan ب", ex:[
    ["أَلَمْ تَرَ","ت","M","105:1"],["أَلَمْ نَشْرَحْ","ن","M","94:1"],["لَمْ يَلِدْ","ي","M","112:3"],["لَكُمْ دِينُكُمْ","د","M","109:6"],
    ["هُمْ فِيهَا","ف","M","2:39"],["عَلَيْهِمْ طَيْرًا","ط","M","105:3"],["الْحَمْدُ","د","M","1:2"],["عَلَيْهِمْ وَلَا","و","M","1:7"]]},
  sughra: { ch:2, name:"Qalqalah Sughra", how:"Huruf qalqalah bertanda sukun di tengah kalimah. Lantunannya sederhana kuat.", letters:"ق ط ب ج د", ex:[
    ["يَجْعَلْ","ج","Q","105:2"],["أَبْوَابًا","ب","Q","78:19"],["يَدْخُلُونَ","د","Q","110:2"],["يَقْطَعُونَ","ق","Q","9:121"],
    ["أَطْعَمَهُمْ","ط","Q","106:4"],["اقْرَأْ","ق","Q","96:1"],["خَلَقْنَا","ق","Q","95:4"],["يُبْدِئُ","ب","Q","85:13"]]},
  kubra:  { ch:2, name:"Qalqalah Kubra", how:"Huruf qalqalah di hujung kalimah ketika berhenti (waqaf). Lantunannya kuat.", letters:"ق ط ب ج د", ex:[
    ["الْفَلَقِ","ق","K","113:1"],["خَلَقَ","ق","K","113:2"],["أَحَدٌ","د","K","112:1"],["حَسَدَ","د","K","113:5"],["وَقَبَ","ب","K","113:3"],
    ["الْبُرُوجِ","ج","K","85:1"],["مُحِيطٌ","ط","K","85:20"],["الصَّمَدُ","د","K","112:2"],["كَسَبَ","ب","K","111:2"]]},
  akbar:  { ch:2, name:"Qalqalah Akbar", how:"Huruf qalqalah bersabdu di hujung kalimah ketika berhenti (waqaf). Lantunannya paling kuat.", letters:"ق ط ب ج د", ex:[
    ["وَتَبَّ","ب","AK","111:1"],["الْحَقُّ","ق","AK","2:147"],["بِالْحَجِّ","ج","AK","22:27"],["أَشَدُّ","د","AK","2:191"],
    ["الْجُبِّ","ب","AK","12:10"],["أَشَقُّ","ق","AK","13:34"],["حَقٌّ","ق","AK","10:55"]]},
  qamar:  { ch:3, name:"Al Qamariyyah", how:"Huruf lam dibaca dengan jelas (izhar).", letters:"ء ب غ ح ج ك و خ ف ع ق ي م ه", ex:[
    ["الْحَمْدُ","ح","A","1:2"],["الْقَمَرُ","ق","A","54:1"],["الْفَلَقِ","ف","A","113:1"],["الْكَوْثَرَ","ك","A","108:1"],["الْبَيْتِ","ب","A","106:3"],
    ["الْفِيلِ","ف","A","105:1"],["الْإِنْسَانَ","ء","A","95:4"],["الْغَفُورُ","غ","A","85:14"],["الْيَقِينِ","ي","A","102:5"],["الْجَنَّةَ","ج","A","2:35"]]},
  syams:  { ch:3, name:"Al Syamsiyyah", how:"Huruf lam tidak dibunyikan. Ia masuk ke dalam huruf selepasnya (idgham).", letters:"ط ث ص ر ت ض ذ ن د س ظ ز ش ل", ex:[
    ["الشَّمْسُ","ش","A","81:1"],["النَّاسِ","ن","A","114:1"],["الرَّحِيمِ","ر","A","1:1"],["الصَّمَدُ","ص","A","112:2"],["الدِّينِ","د","A","1:4"],
    ["الطَّارِقُ","ط","A","86:2"],["السَّمَاءِ","س","A","2:19"],["الذِّكْرَ","ذ","A","15:9"],["الصِّرَاطَ","ص","A","1:6"]]}
};
const CHAPTERS = [
  { name:"Nun Sakinah & Tanwin", world:"Taman Bunga",      ask:"Apakah hukum nun sakinah atau tanwin ini?" },
  { name:"Mim Sakinah",          world:"Pantai Ceria",     ask:"Apakah hukum mim sakinah ini?" },
  { name:"Qalqalah",             world:"Lembah Gula-gula", ask:"Apakah jenis qalqalah ini ketika berhenti?" },
  { name:"Al Ta'rif",            world:"Kota Bulan",       ask:"Apakah jenis alif lam ini?" }
];
/* facts: [soalan, jawapan betul, salah, salah, penerangan] */
const LEVELS = [
  { ch:0, t:"Kenali Nun Sakinah & Tanwin", rules:[], note:"Nun sakinah ialah nun yang bertanda sukun (نْ). Tanwin ialah tanda baris dua: ــًـ ــٍـ ــٌـ . Kedua-duanya berbunyi “n”.", facts:[
    ["Apakah nun sakinah?","Nun bertanda sukun","Nun berbaris atas","Nun bersabdu","Nun sakinah ialah nun yang bertanda sukun: نْ"],
    ["Apakah tanwin?","Baris dua","Baris satu","Tanda sukun","Tanwin ialah baris dua di atas, di bawah atau di hadapan."],
    ["Kalimah manakah ada tanwin?","أَحَدٌ","مِنْهُمْ","خَلَقَ","أَحَدٌ berbaris dua di hadapan pada huruf د."],
    ["Kalimah manakah ada nun sakinah?","مِنْهُمْ","حَسَدَ","نَارٌ","Huruf نْ dalam مِنْهُمْ bertanda sukun."],
    ["Kalimah manakah ada tanwin?","لَهَبٍ","أَنْتُمْ","كَسَبَ","لَهَبٍ berbaris dua di bawah pada huruf ب."],
    ["Kalimah manakah ada nun sakinah?","أَنْتُمْ","النَّاسِ","أَحَدٌ","Huruf نْ dalam أَنْتُمْ bertanda sukun."],
    ["Tanwin berbunyi seperti huruf apa di hujungnya?","ن","م","ل","Tanwin berbunyi nun sakinah di hujungnya: an, in, un."],
    ["Kalimah manakah ada baris dua di atas?","أَبْوَابًا","لَهَبٍ","مُحِيطٌ","أَبْوَابًا berbaris dua di atas pada huruf ب."]] },
  { ch:0, t:"Belon Huruf Izhar Halqi", mode:"belon", rules:["izhar"] },
  { ch:0, t:"Izhar Halqi", rules:["izhar"], facts:[
    ["Berapakah huruf Izhar Halqi?","6 huruf","4 huruf","15 huruf","Hurufnya enam: ء ه ع ح غ خ"],
    ["Dari manakah keluar huruf Izhar Halqi?","Halkum","Bibir","Hidung","Halqi bermaksud halkum (tekak)."]] },
  { ch:0, t:"Idgham Bighunnah", rules:["maal"], facts:[
    ["Apakah maksud bighunnah?","Dengan dengung","Tanpa dengung","Dengan jelas","Bighunnah bermaksud dengan dengung."],
    ["Berapakah huruf Idgham Bighunnah?","4 huruf","2 huruf","6 huruf","Hurufnya empat: ي ن م و"]] },
  { ch:0, t:"Idgham Bila Ghunnah", rules:["bila"], facts:[
    ["Apakah maksud bila ghunnah?","Tanpa dengung","Dengan dengung","Dengan lantunan","Bila ghunnah bermaksud tanpa dengung."],
    ["Berapakah huruf Idgham Bila Ghunnah?","2 huruf","4 huruf","1 huruf","Hurufnya dua: ل ر"]] },
  { ch:0, t:"Iqlab", rules:["iqlab"], facts:[
    ["Dalam Iqlab, bunyi nun bertukar menjadi?","م","ل","ب","Nun sakinah atau tanwin bertukar menjadi bunyi mim."],
    ["Berapakah huruf Iqlab?","1 huruf","2 huruf","4 huruf","Hurufnya satu sahaja: ب"]] },
  { ch:0, t:"Belon Huruf Ikhfa' Haqiqi", mode:"belon", rules:["ikhfa"] },
  { ch:0, t:"Ikhfa' Haqiqi", rules:["ikhfa"], facts:[
    ["Berapakah huruf Ikhfa' Haqiqi?","15 huruf","6 huruf","5 huruf","Ikhfa' Haqiqi mempunyai 15 huruf."],
    ["Apakah maksud ikhfa'?","Sembunyi","Jelas","Tukar","Ikhfa' bermaksud menyembunyikan."]] },
  { ch:0, t:"Cabaran Nun Sakinah & Tanwin", quiz:true, rules:["izhar","maal","bila","iqlab","ikhfa"] },
  { ch:1, t:"Idgham Mithlain Syafawi", rules:["mithl"], facts:[
    ["Apakah mim sakinah?","Mim bertanda sukun","Mim berbaris dua","Mim bersabdu","Mim sakinah ialah mim yang bertanda sukun: مْ"],
    ["Mithlain bermaksud dua huruf yang?","Sama","Berbeza","Bersukun","Mim bertemu mim: dua huruf yang sama."]] },
  { ch:1, t:"Ikhfa' Syafawi", rules:["ikhfaS"], facts:[
    ["Mengapakah dinamakan syafawi?","Mim keluar dari bibir","Mim keluar dari halkum","Mim keluar dari hidung","Syafawi dinamakan kerana makhraj mim ialah bibir."],
    ["Berapakah huruf Ikhfa' Syafawi?","1 huruf","2 huruf","26 huruf","Hurufnya satu sahaja: ب"]] },
  { ch:1, t:"Izhar Syafawi", rules:["izharS"], facts:[
    ["Bagaimanakah mim dibaca dalam Izhar Syafawi?","Dengan jelas","Dengan dengung","Tidak dibunyikan","Izhar bermaksud jelas."],
    ["Berapakah huruf Izhar Syafawi?","26 huruf","1 huruf","15 huruf","Semua huruf kecuali م dan ب , iaitu 26 huruf."],
    ["Huruf manakah BUKAN huruf Izhar Syafawi?","ب","ت","د","ب ialah huruf Ikhfa' Syafawi."]] },
  { ch:1, t:"Cabaran Mim Sakinah", quiz:true, rules:["ikhfaS","mithl","izharS"] },
  { ch:2, t:"Belon Huruf Qalqalah", mode:"belon", rules:["sughra"], as:"Qalqalah", note:"Qalqalah ialah bunyi lantunan pada huruf yang bersukun. Hurufnya lima, mudah diingat: قُطْبُ جَدٍ" },
  { ch:2, t:"Qalqalah Sughra", rules:["sughra"], facts:[
    ["Berapakah huruf qalqalah?","5 huruf","6 huruf","4 huruf","Hurufnya lima: ق ط ب ج د"],
    ["Apakah maksud qalqalah?","Lantunan","Dengung","Sembunyi","Qalqalah ialah bunyi yang melantun."]] },
  { ch:2, t:"Qalqalah Kubra", quiz:true, rules:["kubra","sughra"], facts:[
    ["Qalqalah Kubra berlaku ketika?","Berhenti (waqaf)","Mula membaca","Bertemu mim","Kubra berlaku di hujung kalimah ketika berhenti."]] },
  { ch:2, t:"Qalqalah Akbar", quiz:true, rules:["akbar","kubra","sughra"], facts:[
    ["Berapakah bahagian qalqalah?","3 bahagian","2 bahagian","5 bahagian","Qalqalah ada tiga bahagian: Sughra, Kubra dan Akbar."],
    ["Apakah tanda pada huruf Qalqalah Akbar?","Sabdu","Baris atas","Baris dua","Akbar berlaku pada huruf yang bersabdu ketika berhenti."]] },
  { ch:3, t:"Al Qamariyyah", rules:["qamar"], facts:[
    ["Dalam Al Qamariyyah, huruf lam dibaca?","Dengan jelas","Tidak dibunyikan","Dengan dengung","Lam bertanda sukun dan dibaca jelas."],
    ["Berapakah huruf Al Qamariyyah?","14 huruf","15 huruf","6 huruf","Huruf Al Qamariyyah ada 14."]] },
  { ch:3, t:"Al Syamsiyyah", rules:["syams"], facts:[
    ["Dalam Al Syamsiyyah, huruf lam?","Tidak dibunyikan","Dibaca jelas","Dilantunkan","Lam masuk ke dalam huruf selepasnya."],
    ["Apakah tanda pada huruf selepas Al Syamsiyyah?","Sabdu","Sukun","Tanwin","Huruf selepas lam bertanda sabdu."]] },
  { ch:3, t:"Cabaran Juara Tajwid", quiz:true, final:true, rules:["izhar","maal","bila","iqlab","ikhfa","ikhfaS","mithl","izharS","sughra","kubra","akbar","qamar","syams"] }
];
if (typeof module !== "undefined") module.exports = { RULES, CHAPTERS, LEVELS };
