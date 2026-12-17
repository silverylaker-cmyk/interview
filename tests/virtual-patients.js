/* 가상 환자 — 환자가 첫 화면 "말로 써 주세요" 칸에 실제로 쓸 법한 문장
 *
 *   who:    환자 설정
 *   says:   환자가 쓴 말
 *   expect: 후보 목록(화면에 보이는 최대 6개)에 꼭 나와야 하는 증상 id
 *   any:    이 중 하나만 나와도 되는 묶음 (표현이 애매한 경우)
 *   not:    확실한 일치로 나오면 안 되는 증상 id (엉뚱한 일치)
 */
module.exports = [
  /* ── 귀 ── */
  { id: "P01", who: "72세 여성, 경상도", says: "귀가 왱왱거리고 잘 안 들리네예", expect: ["tinnitus", "hearing_loss"] },
  { id: "P02", who: "68세 남성", says: "요새 귀가 어두워져서 테레비 소리를 크게 틀어", expect: ["hearing_loss", "speech_discrim"] },
  { id: "P03", who: "45세 여성, 돌발성 난청", says: "어제 아침에 일어나니까 왼쪽 귀가 갑자기 먹먹하고 안 들려요", expect: ["hearing_sudden", "ear_fullness"] },
  { id: "P04", who: "30세 남성", says: "귀에서 쐐― 하는 소리가 계속 나요", expect: ["tinnitus"] },
  { id: "P05", who: "52세 여성", says: "밤에 누우면 귀에서 쿵쿵 심장소리가 들려요", expect: ["tinnitus_puls"] },
  { id: "P06", who: "24세 여성, 수영 후", says: "수영장 다녀온 뒤로 귓구멍이 붓고 아파요 만지면 더 아파요", expect: ["ear_pain", "ear_pain_touch"] },
  { id: "P07", who: "60세 남성", says: "귀에 귀지가 꽉 막힌 것 같아요", expect: ["cerumen"] },
  { id: "P08", who: "38세 남성, 만성 중이염", says: "귀에서 누런 물이 질질 나오고 냄새나요", expect: ["otorrhea", "ear_odor"] },
  { id: "P09", who: "27세 여성, 다이어트 후", says: "말할 때 내 목소리가 귀에 울려요 살 빼고 나서부터요", expect: ["autophony"] },
  { id: "P10", who: "아기 보호자", says: "아기가 밤새 귀를 잡아당기면서 울고 열이 나요", expect: ["ear_tugging", "fever"] },
  { id: "P11", who: "81세 남성", says: "귓속에서 매미가 울어", expect: ["tinnitus"] },
  { id: "P12", who: "55세 여성", says: "귀에서 찌르르 소리가 나", expect: ["tinnitus"] },
  { id: "P13", who: "33세 남성, 오타", says: "귀가 넘 아퍼요", expect: ["ear_pain"] },
  { id: "P14", who: "41세 여성", says: "귀 안이 간질간질하고 진물이 나와요", expect: ["ear_itch", "otorrhea"] },
  { id: "P15", who: "36세 남성", says: "귀가 멍하고 어지러워요", expect: ["ear_fullness", "vertigo"] },
  { id: "P16", who: "29세 여성", says: "목욕하고 나서 귀에 물이 들어갔어요", expect: ["ear_water"], not: ["sore_throat"] },
  { id: "P17", who: "47세 남성", says: "아파트 공사 소음 때문에 귀가 울려요", expect: ["tinnitus"], not: ["ear_pain"] },
  { id: "P18", who: "44세 여성", says: "귀 뒤에 멍울이 잡혀요", any: [["ear_postauricular", "neck_mass"]] },
  { id: "P19", who: "보호자", says: "애가 귀를 자꾸 파요", expect: ["ear_tugging"] },

  /* ── 코 ── */
  { id: "P20", who: "31세 남성, 비염", says: "아침마다 재채기 콧물이 장난 아니에요 비염 같아요", expect: ["sneezing", "rhinorrhea"] },
  { id: "P21", who: "39세 여성, 축농증", says: "누런 코가 계속 나오고 축농증인 것 같아요", expect: ["rhinorrhea"] },
  { id: "P22", who: "63세 남성, 경상도", says: "코가 맥혀서 잠을 몬 자겠어요", expect: ["nasal_obstruction"] },
  { id: "P23", who: "50세 여성", says: "코가 목구멍으로 넘어가서 자꾸 뱉어요", expect: ["pnd"] },
  { id: "P24", who: "70세 남성, 항응고제", says: "코피가 30분째 안 멈춰요", expect: ["epistaxis"] },
  { id: "P25", who: "35세 여성", says: "코로나 걸린 뒤로 냄새를 하나도 못 맡아요", expect: ["hyposmia"] },
  { id: "P26", who: "58세 여성", says: "아무것도 없는데 담배 냄새가 나요", expect: ["parosmia"] },
  { id: "P27", who: "17세 남성", says: "축구하다 공에 코를 맞아서 부었어요", expect: ["nasal_trauma"] },
  { id: "P28", who: "42세 남성, 오타", says: "코가 막켜서 숨쉬기 힘들어요", expect: ["nasal_obstruction"] },
  { id: "P29", who: "46세 남성", says: "코가 한쪽만 계속 막혀요", expect: ["nasal_obstruction"] },
  { id: "P30", who: "34세 여성", says: "코딱지에 피가 묻어 나와요", expect: ["bloody_mucus"] },
  { id: "P31", who: "57세 여성", says: "볼이 붓고 윗니가 아파요", expect: ["facial_swell", "upper_tooth_pain"] },
  { id: "P32", who: "40세 남성", says: "얼굴 광대 쪽이 눌리는 것처럼 아파요", expect: ["facial_pain"] },
  { id: "P33", who: "52세 남성, 비갑개 수술 후", says: "코가 시리고 너무 뻥 뚫린 느낌이에요", expect: ["nasal_cold_air"] },
  { id: "P34", who: "보호자", says: "애가 콩을 코에 넣었는데 안 빠져요", expect: ["nasal_fb"] },
  { id: "P35", who: "45세 여성", says: "콧물이 목으로 넘어가서 기침이 나요", expect: ["pnd", "cough"] },

  /* ── 목 안 ── */
  { id: "P36", who: "26세 여성, 구어체", says: "목이 따거워서 침 삼키기가 힘들어요", expect: ["sore_throat", "odynophagia"] },
  { id: "P37", who: "61세 남성", says: "목이 컬컬하고 간질거려요", expect: ["throat_scratchy"] },
  { id: "P38", who: "48세 여성", says: "목에 머리카락이 걸린 것처럼 깔끔하지가 않아요", expect: ["globus"] },
  { id: "P39", who: "55세 남성", says: "아까 저녁에 생선 먹다가 가시가 걸렸어요", expect: ["throat_fb"] },
  { id: "P40", who: "43세 남성", says: "트림이 자주 나고 목에 신물이 올라와요", expect: ["throat_burn"] },
  { id: "P41", who: "32세 여성", says: "목에서 쌀알 같은 게 나오는데 냄새가 지독해요", expect: ["tonsillolith"] },
  { id: "P42", who: "28세 남성, 편도주위농양", says: "목 한쪽이 너무 부어서 입도 잘 안 벌어지고 침도 못 삼켜요", expect: ["trismus", "cant_swallow_saliva"] },
  { id: "P43", who: "39세 여성, 오타", says: "목이 부엇어요", expect: ["sore_throat"] },
  { id: "P44", who: "50세 남성", says: "목이 이물감 있고 답답해요", expect: ["globus", "throat_tight"] },
  { id: "P45", who: "66세 여성", says: "삼키면 목에 걸리는 느낌이 있어요", any: [["globus", "dysphagia"]] },
  { id: "P46", who: "22세 여성", says: "편도가 자꾸 부어서 일 년에 다섯 번은 아파요", expect: ["tonsil_swell"] },
  { id: "P47", who: "37세 남성", says: "헛구역질이 자주 나요", expect: ["gagging"] },
  { id: "P48", who: "33세 남성", says: "점심 먹고 나서 목이 아파요", expect: ["sore_throat"] },

  /* ── 목소리 ── */
  { id: "P49", who: "44세 여성, 교사", says: "선생님이라 말을 많이 하는데 목이 쉬고 갈라져요", expect: ["hoarseness", "voice_break"] },
  { id: "P50", who: "25세 남성, 보컬", says: "노래할 때 고음이 안 올라가고 삑사리가 나요", expect: ["high_pitch_loss", "voice_break"] },
  { id: "P51", who: "36세 여성", says: "성대결절이 있다고 들었는데 목소리가 또 안 나와요", expect: ["aphonia"] },
  { id: "P52", who: "59세 남성", says: "아침에 일어나면 목소리가 잠겨 있어요", expect: ["morning_hoarse"] },
  { id: "P53", who: "47세 여성", says: "말을 하면 목이 금방 쉬어요", expect: ["vocal_fatigue"] },

  /* ── 기침 · 숨 ── */
  { id: "P54", who: "41세 남성", says: "감기 끝났는데 기침만 한 달째 계속돼요", expect: ["cough"] },
  { id: "P55", who: "64세 남성", says: "누런 가래가 끓어요", expect: ["sputum"] },
  { id: "P56", who: "보호자, 크룹", says: "애가 밤에 컹컹 기침을 하고 숨쉴 때 그르렁 소리가 나요", expect: ["cough_parox"], any: [["stridor", "wheeze"]] },
  { id: "P57", who: "38세 여성", says: "숨쉴 때 쌕쌕거리고 가슴이 답답해요", expect: ["wheeze", "chest_tight"] },
  { id: "P58", who: "62세 남성", says: "기침할 때 피가 섞여 나와요", expect: ["hemoptysis"] },
  { id: "P59", who: "30세 여성", says: "목이 간질간질하면서 기침이 계속 나요", expect: ["cough_tickle", "cough"] },
  { id: "P60", who: "50세 남성", says: "숨이 턱턱 막혀요", expect: ["dyspnea"] },

  /* ── 입 · 혀 ── */
  { id: "P61", who: "35세 여성", says: "입안이 헐어서 밥을 못 먹겠어요", expect: ["oral_ulcer"] },
  { id: "P62", who: "56세 여성", says: "혀끝이 데인 것처럼 화끈거려요", expect: ["glossodynia"] },
  { id: "P63", who: "71세 여성", says: "입이 바싹바싹 말라요", expect: ["xerostomia"] },
  { id: "P64", who: "29세 남성", says: "입에서 냄새가 너무 나서 사람 만나기가 싫어요", expect: ["halitosis"] },
  { id: "P65", who: "66세 남성", says: "음식 맛을 잘 모르겠어요", expect: ["hypogeusia"] },
  { id: "P66", who: "58세 남성, 흡연자", says: "혀 옆에 하얀 게 생겼는데 한 달 넘게 안 없어져요", any: [["oral_patch", "oral_mass"]] },
  { id: "P67", who: "61세 여성", says: "입맛이 쓰고 입이 말라요", expect: ["dysgeusia", "xerostomia"] },
  { id: "P68", who: "40세 남성", says: "입 안에 피가 나요", expect: ["oral_bleed"] },

  /* ── 어지럼 ── */
  { id: "P69", who: "62세 여성, 이석증", says: "아침에 일어나려고 고개를 돌리면 천장이 빙글빙글 돌아요", expect: ["positional_vertigo", "vertigo"] },
  { id: "P70", who: "23세 여성", says: "앉았다 일어나면 눈앞이 캄캄해져요", expect: ["presyncope"] },
  { id: "P71", who: "49세 여성", says: "머리가 붕 뜬 것 같고 멍해요", expect: ["lightheaded"], not: ["ear_fullness"] },
  { id: "P72", who: "53세 여성, 메니에르", says: "메니에르병 진단 받았는데 또 어지럽고 귀가 꽉 찬 느낌이에요", expect: ["vertigo", "ear_fullness"] },
  { id: "P73", who: "74세 남성, 뇌졸중 의심", says: "어지러운데 말이 어눌하고 한쪽 팔에 힘이 없어요", expect: ["vertigo", "dysarthria", "neuro_sx"] },
  { id: "P74", who: "19세 여성", says: "차만 타면 멀미가 심해요", expect: ["motion_sickness"] },
  { id: "P75", who: "45세 남성", says: "어지럽고 토할 것 같아요", expect: ["vertigo", "nausea"] },

  /* ── 얼굴 · 턱 ── */
  { id: "P76", who: "51세 남성, 벨마비", says: "아침에 보니 입이 한쪽으로 돌아가고 물 마시면 흘러요", expect: ["facial_palsy"] },
  { id: "P77", who: "60세 여성, 람세이헌트", says: "귀에 물집이 잡히고 얼굴 한쪽이 마비됐어요", expect: ["ear_vesicle", "facial_palsy"] },
  { id: "P78", who: "48세 여성", says: "왼쪽 눈 밑이 계속 파르르 떨려요", expect: ["facial_twitch"] },
  { id: "P79", who: "26세 여성", says: "하품할 때 턱에서 딱 소리가 나고 아파요", expect: ["tmj"] },
  { id: "P80", who: "54세 남성", says: "얼굴이 땡기고 감각이 없어요", expect: ["facial_numb"] },

  /* ── 목 겉 ── */
  { id: "P81", who: "55세 남성", says: "목 옆에 몽울이 만져지는데 안 아파요", expect: ["neck_mass"] },
  { id: "P82", who: "47세 여성", says: "밥 먹을 때마다 턱 밑이 부어올라요", expect: ["meal_swell"] },
  { id: "P83", who: "44세 여성", says: "갑상선에 혹이 있다고 검진에서 들었어요", expect: ["thyroid"] },
  { id: "P84", who: "35세 남성, 심부경부감염", says: "목이 퉁퉁 붓고 빨갛고 열이 나요", expect: ["neck_diffuse_swell", "fever"] },
  { id: "P85", who: "67세 남성, 사투리", says: "모가지가 뻣뻣하고 아파요", expect: ["neck_stiff"] },

  /* ── 잠 ── */
  { id: "P86", who: "40세 여성, 배우자 대신", says: "남편이 코를 엄청 골고 자다가 숨을 멈춰요", expect: ["snoring", "apnea"] },
  { id: "P87", who: "45세 남성", says: "밤에 자도 자도 낮에 꾸벅꾸벅 졸아요", expect: ["daytime_sleepy"] },
  { id: "P88", who: "보호자, 아데노이드", says: "아이가 입을 벌리고 자고 코를 드르렁 골아요", expect: ["mouth_breathing", "snoring"] },

  /* ── 아이 ── */
  { id: "P89", who: "보호자", says: "아이가 단추 건전지를 삼킨 것 같아요", expect: ["child_fb"] },
  { id: "P90", who: "보호자", says: "세 돌인데 말이 늦고 불러도 잘 못 들어요", expect: ["speech_delay", "poor_response"] },

  /* ── 전신 ── */
  { id: "P91", who: "34세 남성", says: "온몸이 쑤시고 으슬으슬 추워요 열은 38도", expect: ["myalgia", "chills", "fever"] },
  { id: "P92", who: "29세 여성", says: "회사에서 독감 걸린 사람이 있는데 저도 목이 아파요", expect: ["flu_covid", "sore_throat"] },

  /* ── 검사 · 상담 ── */
  { id: "P93", who: "65세 남성", says: "지난번 약 다시 받으러 왔어요", expect: ["v_refill"] },
  { id: "P94", who: "30세 여성", says: "실비 청구할 서류 필요해요", expect: ["v_document"] },
  { id: "P95", who: "76세 여성", says: "보청기 맞추고 싶어요", expect: ["v_hearing_aid"] },
  { id: "P96", who: "38세 남성", says: "수술 날짜 잡으러 왔어요", expect: ["v_surgery"] },
  { id: "P97", who: "50세 여성", says: "지난주 검사한 거 결과 들으러 왔어요", expect: ["v_result"] },
  { id: "P98", who: "42세 남성", says: "다른 병원에서 약 먹었는데 안 나아요", expect: ["v_second_opinion"] },
  { id: "P99", who: "55세 여성", says: "혹시 약만 받을 수 있나요", expect: ["v_refill"], not: ["neck_mass"] },

  /* ── 병명 · 영어로 말하기 ── */
  { id: "P100", who: "외국 생활 오래 한 환자", says: "vertigo and tinnitus", expect: ["vertigo", "tinnitus"] },
  { id: "P101", who: "영어 섞어 씀", says: "sore throat 있어요", expect: ["sore_throat"] },
  { id: "P102", who: "자기 진단", says: "중이염 같아요", any: [["ear_pain", "otorrhea", "ear_fullness"]] },
  { id: "P103", who: "자기 진단", says: "알레르기 비염이 심해졌어요", any: [["sneezing", "rhinorrhea", "nasal_obstruction", "nasal_itch"]] },
  { id: "P104", who: "자기 진단", says: "후두염 걸린 것 같아요", any: [["sore_throat", "hoarseness"]] },
  { id: "P105", who: "자기 진단", says: "외이도염 재발한 것 같아요", any: [["ear_pain_touch", "ear_itch", "ear_pain"]] },

  /* ── 실제 진료 대본에서 가져온 환자 표현 (이름 · 날짜 · 장소 · 병원 · 가족 이야기는 지우고 증상 문장만 남김) ── */
  { id: "P106", who: "진료 대본 (비식별), 경상도 말투", says: "기가 아프고 먹먹해요", expect: ["ear_pain", "ear_fullness"] },
  { id: "P107", who: "진료 대본 (비식별), 경상도 말투", says: "기가 잘 안 들려요", expect: ["hearing_loss"] },
  { id: "P108", who: "진료 대본 (비식별)", says: "오른쪽이 조금 덜 들리는 것 같아요", expect: ["hearing_loss"] },
  { id: "P109", who: "진료 대본 (비식별)", says: "귀가 막막하고 답답해요", expect: ["ear_fullness"] },
  { id: "P110", who: "진료 대본 (비식별), 경상도 말투", says: "귀가 묵묵해요", expect: ["ear_fullness"] },
  { id: "P111", who: "진료 대본 (비식별)", says: "내가 말하는 게 좀 울리는 것 같아요", expect: ["autophony"] },
  { id: "P112", who: "진료 대본 (비식별)", says: "귀에 약간 잉잉 하는 소리 있잖아요", expect: ["tinnitus"] },
  { id: "P113", who: "진료 대본 (비식별)", says: "귀에서 지지직 소리가 나요", expect: ["tinnitus"] },
  { id: "P114", who: "진료 대본 (비식별)", says: "나만 들리는 소리가 있어요", expect: ["tinnitus"] },
  { id: "P115", who: "진료 대본 (비식별)", says: "귀에서 부석거리는 소리가 나요", expect: ["ear_rustle"] },
  { id: "P116", who: "진료 대본 (비식별)", says: "소리가 뭔가 확대돼서 들려요", expect: ["hyperacusis"] },
  { id: "P117", who: "진료 대본 (비식별), 경상도 말투", says: "기가 아파서 멘봉으로 한번 팠어요", expect: ["ear_pain", "ear_picking"] },
  { id: "P118", who: "진료 대본 (비식별)", says: "귀가 간지러워서 자꾸 파요", expect: ["ear_itch", "ear_picking"] },
  { id: "P119", who: "진료 대본 (비식별)", says: "코하고 목 사이가 뭐 걸리는 것 같아요", expect: ["pnd"] },
  { id: "P120", who: "진료 대본 (비식별)", says: "위쪽에서 뭔가 떨어지는 느낌이 들어요", expect: ["pnd"] },
  { id: "P121", who: "진료 대본 (비식별)", says: "코 안에 뭐가 끼어 있는 거 같아요", expect: ["nasal_mass"] },
  { id: "P122", who: "진료 대본 (비식별)", says: "숨 쉬는 게 불편한 느낌이 좀 남아 있어요", expect: ["nasal_obstruction"] },
  { id: "P123", who: "진료 대본 (비식별)", says: "마스크를 끼면 너무 답답해요", expect: ["nasal_obstruction"] },
  { id: "P124", who: "진료 대본 (비식별)", says: "코에서 열기가 좀 느껴져요", expect: ["nasal_dry"] },
  { id: "P125", who: "진료 대본 (비식별)", says: "목이 자꾸 껴있는 것 같아요", expect: ["globus"] },
  { id: "P126", who: "진료 대본 (비식별)", says: "목이 따끔따끔 모래 낀 느낌이 들어요", expect: ["throat_scratchy"] },
  { id: "P127", who: "진료 대본 (비식별)", says: "목이 부은 느낌이 들어요", expect: ["sore_throat"] },
  { id: "P128", who: "진료 대본 (비식별)", says: "피가 가끔씩 올라와요", expect: ["hemoptysis"] },
  { id: "P129", who: "진료 대본 (비식별), 경상도 말투", says: "목소리가 자주 신다", expect: ["hoarseness"] },
  { id: "P130", who: "진료 대본 (비식별)", says: "목이 잘 쉬기도 하고 목소리가 좀 쉰다", expect: ["hoarseness"] },
  { id: "P131", who: "진료 대본 (비식별)", says: "목소리 안 좋아졌어요", expect: ["pitch_change"] },
  { id: "P132", who: "진료 대본 (비식별)", says: "노래 부르기 불편해요", expect: ["high_pitch_loss"] },
  { id: "P133", who: "진료 대본 (비식별)", says: "고개 흔들 때마다 어지러워요", expect: ["positional_vertigo"] },
  { id: "P134", who: "진료 대본 (비식별)", says: "머릿속이 아파요", expect: ["headache"] },
  { id: "P135", who: "진료 대본 (비식별)", says: "고개가 아파요", expect: ["post_neck_pain"] },
  { id: "P136", who: "진료 대본 (비식별)", says: "추운 느낌이 있어요", expect: ["chills"] },
  { id: "P137", who: "자동 검토 유형 (지어낸 문장)", says: "코 안이 일주일째 아파요", expect: ["nasal_pain"] },
  { id: "P138", who: "자동 검토 유형 (지어낸 문장)", says: "코가 그냥 불편하고 이상해요", expect: ["nasal_discomfort"] },
  { id: "P139", who: "자동 검토 유형 (지어낸 문장)", says: "목이 붓는 것 같아요", expect: ["throat_discomfort"] },
  { id: "P140", who: "자동 검토 유형 (지어낸 문장)", says: "목이 이틀째 불편해요", expect: ["throat_discomfort"] },
  { id: "P141", who: "자동 검토 유형 (지어낸 문장)", says: "찬바람 쐬면 콧물이 줄줄 나요", expect: ["nasal_temp"] },
  { id: "P142", who: "자동 검토 유형 (지어낸 문장)", says: "바깥 공기만 마시면 코가 막혀요", expect: ["nasal_temp"] },
  { id: "P143", who: "자동 검토 유형 (지어낸 문장)", says: "입천장이 거슬려요", expect: ["palate_pain"] },
  { id: "P144", who: "자동 검토 유형 (지어낸 문장)", says: "먹다가 보면 잘 안 넘어가요", expect: ["dysphagia"] },
  { id: "P145", who: "자동 검토 유형 (지어낸 문장)", says: "자고 일어날 때 빙 돌아요", expect: ["positional_vertigo"] },
  { id: "P146", who: "자동 검토 유형 (지어낸 문장)", says: "목에 끈끈한 게 있어요", expect: ["throat_phlegm"] },
  { id: "P147", who: "자동 검토 유형 (지어낸 문장)", says: "티비 소리는 들리는데 대화가 잘 안 돼요", expect: ["speech_discrim"] },
  { id: "P148", who: "자동 검토 유형 (지어낸 문장)", says: "컨디션이 안 좋아요", expect: ["fatigue"] },
  { id: "P149", who: "자동 검토 유형 (지어낸 문장)", says: "목소리가 탁해졌어요", expect: ["hoarseness"], not: ["throat_discomfort"] },
  { id: "P150", who: "자동 검토 유형 (지어낸 문장)", says: "비염 스프레이 다시 받으러 왔어요", expect: ["v_refill"] }
];
