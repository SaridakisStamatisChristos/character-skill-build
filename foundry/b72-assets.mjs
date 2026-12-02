// Trusted, developer-authored SVG templates. User input is logical IDs only.
// No arbitrary SVG, URLs, CSS, JS, or paths are accepted.
import {canonical,cleanData,sha256,createRuntimeAdapter} from './core.mjs';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const col=(c,k,legacy,fallback)=>{const v=c[k]??c[legacy];return typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:fallback;};
const ink=c=>col(c,'lineStroke','vienNet','#383039');
const hairColor=c=>col(c,'hair','toc','#382c28');
const shine=c=>col(c,'hairHighlight','tocSang','#8a6c58');
const topColor=c=>col(c,'top','ao','#536478');
const shadow=c=>col(c,'topShadow','aoToi','#354450');
const accent=c=>col(c,'accent','phuKien','#d5aa62');
const skin=c=>col(c,'skin','da','#d2a183');
const skinShade=c=>col(c,'skinShadow','daToi','#9d6d54');
const stroke=(d,color,width=1.5)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
const path=(d,fill)=>'<path d="'+d+'" fill="'+fill+'"/>';
const ellipse=(x,y,rx,ry,fill)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'"/>';
const data={
  hair:{
    swept_quiff:{label:'Sculpted swept quiff',category:'short',back:'low',shape:'M -51 7 Q -60 -33 -39 -48 C -24 -81 14 -88 39 -66 Q 63 -54 48 -27 L 51 9 Q 40 -21 29 -27 Q 0 -43 -28 -20 L -46 8 Z',detail:['M -39 -42 C -21 -66 12 -75 35 -59','M -28 -34 Q 3 -60 34 -43','M 26 -68 Q 42 -63 44 -49']},
    scalloped_crop:{label:'Scalloped textured crop',category:'short',back:'low',shape:'M -51 9 Q -58 -15 -49 -29 Q -57 -43 -39 -48 Q -38 -66 -19 -61 Q -7 -76 7 -65 Q 25 -73 34 -57 Q 56 -58 50 -38 Q 60 -27 50 9 L 40 -21 Q 26 -16 16 -30 Q 2 -19 -10 -30 Q -28 -17 -37 -24 Z',detail:['M -40 -39 Q -33 -49 -24 -45','M -15 -52 Q -5 -61 5 -51','M 13 -52 Q 23 -61 33 -49']},
    angular_fringe:{label:'Architectural angular fringe',category:'short',back:'low',shape:'M -50 12 L -55 -26 Q -51 -60 -12 -66 Q 31 -75 50 -44 L 53 12 L 42 -6 L 36 -29 L 11 -7 L 16 -34 L -16 -12 L -12 -33 L -42 -10 Z',detail:['M -39 -48 L -17 -53 L 15 -50','M 25 -55 L 43 -40','M -29 -38 L -42 -22']},
    ribbon_bob:{label:'Layered ribbon bob',category:'midlength',back:'full',shape:'M -55 48 C -68 15 -67 -43 -34 -62 Q 0 -79 34 -62 C 63 -43 65 15 55 48 L 39 40 Q 45 14 36 -15 Q 24 -34 4 -39 Q -4 -21 -31 -13 Q -47 1 -39 39 Z',detail:['M -49 27 Q -57 -20 -37 -44','M -31 -51 Q -14 -65 5 -62','M 24 -52 Q 49 -38 48 24','M 45 31 L 43 40']},
    braided_crown:{label:'Woven crown braid',category:'updo',back:'full',shape:'M -51 17 Q -60 -31 -34 -53 Q 0 -77 34 -53 Q 60 -31 51 17 L 43 -9 Q 27 -33 0 -37 Q -27 -33 -43 -9 Z',detail:['M -42 -36 Q -20 -59 0 -60 Q 21 -58 42 -36','M -30 -48 l 9 10 M -16 -55 l 8 12 M 0 -58 l 8 12 M 16 -55 l 8 12 M 30 -48 l 8 10'],bun:'M -31 -49 Q -44 -75 -20 -82 Q 0 -95 20 -82 Q 44 -75 31 -49 Q 0 -40 -31 -49 Z'},
    side_braid:{label:'Side rope braid',category:'braided',back:'full',shape:'M -51 13 Q -59 -38 -27 -61 Q 4 -78 32 -60 Q 60 -42 51 13 L 43 -12 Q 31 -35 5 -37 Q -10 -22 -39 -17 L -45 11 Z',detail:['M -40 -43 Q -24 -60 -3 -59','M 12 -60 Q 36 -49 43 -30'],braid:true},
    wave_lob:{label:'Soft sculpted wave lob',category:'midlength',back:'full',shape:'M -57 64 Q -69 51 -60 30 Q -68 10 -59 -8 Q -67 -29 -44 -47 Q -25 -74 0 -67 Q 30 -77 46 -49 Q 68 -30 59 -8 Q 68 10 59 30 Q 69 51 57 64 L 40 56 Q 48 36 39 17 Q 48 -7 32 -22 Q 18 -38 0 -37 Q -22 -25 -36 -17 Q -48 3 -39 17 Q -48 37 -40 56 Z',detail:['M -49 50 Q -57 36 -50 23 Q -58 8 -49 -7','M -45 -36 Q -23 -64 -2 -57','M 16 -61 Q 45 -53 52 -28','M 50 -7 Q 57 10 50 24 Q 57 38 49 50']},
    double_coils:{label:'Twin twisted coils',category:'updo',back:'full',shape:'M -51 13 Q -62 -38 -33 -58 Q 0 -77 33 -58 Q 62 -38 51 13 L 43 -10 Q 24 -35 0 -40 Q -24 -35 -43 -10 Z',detail:['M -40 -39 Q -19 -59 -2 -59','M 8 -59 Q 27 -56 40 -39'],coils:true}
  },
  clothing:{
    field_jacket:{label:'Field utility jacket',category:'outerwear',base:'shirt',hem:25,waist:31,neck:'stand',sleeve:1,flare:1.04,decor:'utility'},
    sailor_blouse:{label:'Sailor collar blouse',category:'everyday',base:'tee',hem:17,waist:29,neck:'sailor',sleeve:.78,flare:1.25,decor:'sailor'},
    wrap_tunic:{label:'Asymmetric wrap tunic',category:'everyday',base:'shirt',hem:31,waist:26,neck:'wrap',sleeve:.86,flare:1.13,decor:'wrap'},
    quilted_vest:{label:'Quilted sleeveless vest',category:'outdoor',base:'tee',hem:23,waist:29,neck:'round',sleeve:.64,flare:1.05,decor:'quilt'},
    workshop_overalls:{label:'Workshop bib overalls',category:'professional',base:'shirt',hem:20,waist:32,neck:'round',sleeve:.82,flare:1.08,decor:'bib'},
    festival_dress:{label:'Panelled festival dress',category:'formal',base:'dress',hem:16,waist:24,neck:'square',sleeve:.92,flare:1.24,decor:'panels',skirt:{kind:'skirt',length:1.16,flare:22}},
    knit_cardigan:{label:'Ribbed knit cardigan',category:'everyday',base:'shirt',hem:27,waist:30,neck:'v',sleeve:1,flare:1.12,decor:'knit'},
    courier_coat:{label:'Double-breasted courier coat',category:'outerwear',base:'plainCoat',hem:39,waist:31,neck:'lapel',sleeve:1,flare:1.19,decor:'double'}
  },
  accessory:{
    navigator_frames:{label:'Navigator spectacle frames',slot:'eyewear',anchor:'face',style:'navigator'},
    half_rim_frames:{label:'Half-rim spectacles',slot:'eyewear',anchor:'face',style:'half_rim'},
    pearl_studs:{label:'Pearl ear studs',slot:'ear',anchor:'face',style:'studs'},
    crescent_hoops:{label:'Crescent earrings',slot:'ear',anchor:'face',style:'hoops'},
    enamel_leaf:{label:'Enamel leaf brooch',slot:'chest_pin',anchor:'torso',style:'leaf'},
    compass_pin:{label:'Compass lapel pin',slot:'chest_pin',anchor:'torso',style:'compass'},
    woven_neckerchief:{label:'Woven neckerchief',slot:'neckwear',anchor:'torso',style:'scarf'},
    utility_belt:{label:'Utility buckle belt',slot:'waist',anchor:'torso',style:'belt'}
  },
  face:{
    freckles:{label:'Natural cheek freckles',slot:'face_detail',style:'freckles'},
    cheek_scar:{label:'Small healed cheek scar',slot:'face_detail',style:'scar'},
    dimples:{label:'Paired cheek dimples',slot:'face_detail',style:'dimples'},
    smile_lines:{label:'Subtle nasolabial lines',slot:'face_detail',style:'lines'}
  },
  expression:{
    skeptical:{label:'Skeptical appraisal',target:{smile:-.2,mouthOpen:.04,eyesClosed:.22,browL:2,browR:-1,headTilt:-5,lookX:.35}},
    delighted:{label:'Quiet delight',target:{smile:.85,mouthOpen:.18,eyesClosed:.26,browL:1.2,browR:1.2,headTilt:3,lookX:0}},
    focused:{label:'Focused attention',target:{smile:0,mouthOpen:0,eyesClosed:.34,browL:-1.6,browR:-1.6,headTilt:2,lookX:0}},
    uneasy:{label:'Uneasy anticipation',target:{smile:-.45,mouthOpen:.22,eyesClosed:.05,browL:1.8,browR:.6,headTilt:-3,lookX:-.45}},
    resolute:{label:'Quiet resolve',target:{smile:.18,mouthOpen:0,eyesClosed:.16,browL:-.8,browR:-1.1,headTilt:0,lookX:0}},
    wistful:{label:'Wistful remembrance',target:{smile:.32,mouthOpen:.06,eyesClosed:.15,browL:1.4,browR:1.4,headTilt:7,lookX:.5}}
  }
};
// Individually authored semantic expression profiles, not palette or timing aliases.
Object.assign(data.expression,{
    astonished:{"label":"Open-eyed astonishment","target":{"smile":0.08,"mouthOpen":0.82,"eyesClosed":0.02,"browL":3.8,"browR":3.8,"headTilt":-7,"lookX":0}},
    disbelief:{"label":"Disbelieving double-take","target":{"smile":-0.18,"mouthOpen":0.24,"eyesClosed":0.18,"browL":4,"browR":-2,"headTilt":9,"lookX":-0.75}},
    tenderness:{"label":"Tender affection","target":{"smile":0.72,"mouthOpen":0.03,"eyesClosed":0.38,"browL":1.3,"browR":1.3,"headTilt":6,"lookX":0.1}},
    concentration:{"label":"Deep concentration","target":{"smile":-0.12,"mouthOpen":0.02,"eyesClosed":0.46,"browL":-2.5,"browR":-2.5,"headTilt":4,"lookX":-0.12}},
    embarrassment:{"label":"Embarrassed half-smile","target":{"smile":0.48,"mouthOpen":0.13,"eyesClosed":0.27,"browL":2.2,"browR":-0.4,"headTilt":11,"lookX":-0.62}},
    exasperation:{"label":"Exasperated sigh","target":{"smile":-0.68,"mouthOpen":0.38,"eyesClosed":0.76,"browL":-1.2,"browR":1.1,"headTilt":-9,"lookX":0.45}},
    amusement:{"label":"Suppressed amusement","target":{"smile":0.58,"mouthOpen":0.08,"eyesClosed":0.51,"browL":0.5,"browR":2.2,"headTilt":-3,"lookX":0.4}},
    triumph:{"label":"Triumphant grin","target":{"smile":1,"mouthOpen":0.53,"eyesClosed":0.2,"browL":2.5,"browR":2.5,"headTilt":-5,"lookX":0}},
    alarm:{"label":"Sudden alarm","target":{"smile":-0.5,"mouthOpen":0.66,"eyesClosed":0.02,"browL":4.4,"browR":4.4,"headTilt":-12,"lookX":0}},
    grief:{"label":"Quiet grief","target":{"smile":-0.88,"mouthOpen":0.17,"eyesClosed":0.45,"browL":3.6,"browR":3.6,"headTilt":12,"lookX":-0.05}},
    annoyance:{"label":"Restrained annoyance","target":{"smile":-0.49,"mouthOpen":0.04,"eyesClosed":0.32,"browL":-3,"browR":-1.8,"headTilt":-3,"lookX":0.65}},
    curiosity:{"label":"Curious tilt","target":{"smile":0.28,"mouthOpen":0.17,"eyesClosed":0.03,"browL":3,"browR":0.6,"headTilt":13,"lookX":0.4}},
    suspicion:{"label":"Narrow-eyed suspicion","target":{"smile":-0.24,"mouthOpen":0.01,"eyesClosed":0.58,"browL":-2.8,"browR":2.1,"headTilt":-8,"lookX":-0.52}},
    pride:{"label":"Reserved pride","target":{"smile":0.44,"mouthOpen":0.01,"eyesClosed":0.13,"browL":0.2,"browR":0.2,"headTilt":-10,"lookX":0}},
    fatigue:{"label":"Heavy-lidded fatigue","target":{"smile":-0.18,"mouthOpen":0.14,"eyesClosed":0.8,"browL":0,"browR":0,"headTilt":14,"lookX":-0.12}},
    drowsiness:{"label":"Drowsy drifting","target":{"smile":0.05,"mouthOpen":0.34,"eyesClosed":0.92,"browL":0.6,"browR":0.6,"headTilt":17,"lookX":0.26}},
    startled:{"label":"Startled recoil","target":{"smile":-0.1,"mouthOpen":0.63,"eyesClosed":0.08,"browL":4.2,"browR":2.9,"headTilt":-17,"lookX":-0.16}},
    contempt:{"label":"Asymmetric contempt","target":{"smile":-0.72,"mouthOpen":0.025,"eyesClosed":0.42,"browL":-0.8,"browR":2.6,"headTilt":-6,"lookX":0.7}},
    regret:{"label":"Regretful recognition","target":{"smile":-0.43,"mouthOpen":0.08,"eyesClosed":0.37,"browL":2.3,"browR":2.8,"headTilt":16,"lookX":0.21}},
    hope:{"label":"Tentative hope","target":{"smile":0.36,"mouthOpen":0.1,"eyesClosed":0.07,"browL":2.7,"browR":2.7,"headTilt":-2,"lookX":-0.25}},
    frustration:{"label":"Frustrated determination","target":{"smile":-0.57,"mouthOpen":0.28,"eyesClosed":0.24,"browL":-3.6,"browR":-3.6,"headTilt":7,"lookX":0}},
    relief:{"label":"Visible relief","target":{"smile":0.62,"mouthOpen":0.31,"eyesClosed":0.66,"browL":1.4,"browR":1.4,"headTilt":-4,"lookX":0}},
    shy_joy:{"label":"Shy delight","target":{"smile":0.81,"mouthOpen":0.06,"eyesClosed":0.42,"browL":1.8,"browR":0.4,"headTilt":14,"lookX":0.68}},
    thoughtful:{"label":"Reflective consideration","target":{"smile":0.12,"mouthOpen":0.025,"eyesClosed":0.23,"browL":1.8,"browR":-1.7,"headTilt":-12,"lookX":0.82}}
});
// B11.05 authored construction catalogue. Every design has a semantic label and visible geometry.
Object.assign(data.hair,{
  "pixie_crown": {
    "label": "pixie crown",
    "category": "short",
    "back": "low",
    "shape": "M -51 7 Q -58 -31 -38 -48 L -28 -68 L -13 -57 L 4 -78 L 19 -58 L 36 -63 Q 59 -36 51 9 L 39 -16 L 18 -25 L -3 -20 L -28 -30 Z",
    "detail": [
      "M -38 -44 L -26 -51 L -13 -45 M 1 -58 L 12 -46 L 29 -49"
    ]
  },
  "crew_brush": {
    "label": "crew brush",
    "category": "short",
    "back": "low",
    "shape": "M -51 7 L -54 -36 Q -38 -56 -23 -59 L -18 -68 H 23 L 28 -59 Q 53 -51 54 -30 L 51 7 L 43 -13 L 36 -28 H -36 L -43 -13 Z",
    "detail": [
      "M -33 -48 H 32 M -21 -58 H 21"
    ]
  },
  "flat_top": {
    "label": "flat top",
    "category": "short",
    "back": "low",
    "shape": "M -51 12 L -55 -27 L -42 -62 L -35 -77 H 36 L 48 -59 L 55 -27 L 51 12 L 43 -16 L 31 -32 H -31 L -43 -16 Z",
    "detail": [
      "M -37 -64 H 37 M -42 -49 H 42"
    ]
  },
  "widows_peak": {
    "label": "widows peak",
    "category": "short",
    "back": "low",
    "shape": "M -51 11 Q -61 -36 -31 -62 Q 0 -81 31 -62 Q 61 -36 51 11 L 41 -14 Q 23 -39 0 -15 Q -23 -39 -41 -14 Z",
    "detail": [
      "M -42 -38 Q -28 -59 -8 -57 M 8 -57 Q 28 -59 42 -38"
    ]
  },
  "side_part_slick": {
    "label": "side part slick",
    "category": "short",
    "back": "low",
    "shape": "M -52 10 Q -60 -40 -31 -61 Q 0 -81 33 -61 Q 62 -39 51 9 L 44 -15 Q 32 -35 15 -37 Q -17 -19 -42 -19 Z",
    "detail": [
      "M -37 -47 Q -11 -64 16 -53 M 17 -54 Q 42 -48 45 -23"
    ]
  },
  "french_crop": {
    "label": "french crop",
    "category": "short",
    "back": "low",
    "shape": "M -51 8 Q -59 -43 -27 -59 Q 4 -73 33 -59 Q 57 -43 51 8 L 41 -17 L 31 -17 L 22 -12 L 12 -18 L 2 -12 L -8 -18 L -18 -12 L -28 -18 H -40 Z",
    "detail": [
      "M -33 -46 Q 0 -60 34 -46 M -27 -31 H 27"
    ]
  },
  "high_fade": {
    "label": "high fade",
    "category": "short",
    "back": "low",
    "shape": "M -50 4 L -52 -20 Q -41 -26 -40 -46 Q -21 -79 8 -76 Q 41 -74 46 -44 Q 44 -27 52 -21 L 50 4 L 42 -15 L 29 -35 Q 0 -43 -29 -35 Z",
    "detail": [
      "M -30 -53 Q 0 -71 30 -53 M -26 -43 Q 0 -55 26 -43"
    ]
  },
  "curled_quiff": {
    "label": "curled quiff",
    "category": "short",
    "back": "low",
    "shape": "M -51 9 Q -58 -36 -39 -48 Q -38 -79 -12 -82 Q 9 -85 13 -67 Q 47 -85 48 -51 Q 64 -33 51 9 L 43 -15 Q 32 -34 11 -28 Q -11 -37 -33 -19 Z",
    "detail": [
      "M -26 -64 Q -16 -79 -5 -64 Q 3 -54 -12 -50 M 21 -62 Q 37 -73 40 -56"
    ]
  },
  "short_mohawk": {
    "label": "short mohawk",
    "category": "short",
    "back": "low",
    "shape": "M -51 6 L -50 -15 L -36 -30 L -21 -36 L -17 -62 L -10 -83 L 1 -65 L 11 -90 L 18 -62 L 25 -38 L 39 -29 L 51 -13 L 51 6 L 38 -9 L 22 -22 H -22 L -38 -9 Z",
    "detail": [
      "M -9 -55 L -6 -37 M 9 -60 L 13 -38"
    ]
  },
  "wavy_sideburns": {
    "label": "wavy sideburns",
    "category": "short",
    "back": "low",
    "shape": "M -51 35 L -57 -10 Q -62 -38 -37 -53 Q -22 -74 0 -65 Q 26 -75 46 -48 Q 64 -24 51 35 L 42 23 L 45 -5 Q 31 -36 11 -31 Q -2 -39 -19 -26 Q -35 -30 -43 -5 L -42 23 Z",
    "detail": [
      "M -43 -32 Q -30 -60 -10 -52 M 7 -55 Q 27 -61 41 -35"
    ]
  },
  "feathered_crop": {
    "label": "feathered crop",
    "category": "short",
    "back": "low",
    "shape": "M -51 10 Q -66 -25 -47 -43 L -34 -63 L -23 -56 L -8 -75 L 6 -61 L 24 -70 L 38 -57 L 53 -46 Q 61 -23 51 10 L 41 -14 L 30 -22 L 14 -17 L 5 -33 L -12 -19 L -28 -29 L -42 -14 Z",
    "detail": [
      "M -35 -43 L -18 -53 L -13 -39 M 12 -52 L 27 -47 L 38 -33"
    ]
  },
  "asymmetric_pixie": {
    "label": "asymmetric pixie",
    "category": "short",
    "back": "low",
    "shape": "M -52 12 Q -61 -31 -44 -50 Q -30 -76 3 -72 Q 47 -75 58 -41 L 53 24 L 39 5 L 24 -22 Q -3 -39 -26 -13 L -45 15 Z",
    "detail": [
      "M -41 -47 Q -11 -68 17 -58 M 19 -56 Q 43 -48 43 -22"
    ]
  },
  "rounded_afro": {
    "label": "rounded afro",
    "category": "curly",
    "back": "full",
    "shape": "M -57 31 Q -72 22 -65 3 Q -81 -10 -68 -31 Q -76 -50 -55 -57 Q -47 -80 -25 -72 Q -9 -88 10 -77 Q 32 -84 44 -68 Q 69 -69 69 -44 Q 85 -29 70 -10 Q 80 10 57 31 L 44 14 Q 51 -23 27 -35 Q 0 -50 -27 -35 Q -51 -23 -44 14 Z",
    "detail": [
      "M -55 -34 q 8 -15 20 -4 M -32 -60 q 10 -12 23 0 M 7 -66 q 12 -11 23 0 M 43 -49 q 14 -7 18 10"
    ]
  },
  "compact_ringlets": {
    "label": "compact ringlets",
    "category": "curly",
    "back": "full",
    "shape": "M -52 19 Q -63 15 -55 1 Q -66 -13 -55 -24 Q -68 -40 -48 -45 Q -49 -66 -28 -60 Q -18 -78 0 -64 Q 18 -78 28 -60 Q 49 -66 48 -45 Q 68 -40 55 -24 Q 66 -13 55 1 Q 63 15 52 19 L 42 2 Q 49 -16 29 -29 Q 0 -42 -29 -29 Q -49 -16 -42 2 Z",
    "detail": [
      "M -42 -39 q 16 -12 17 2 q 0 8 -9 5 M -15 -56 q 15 -10 19 3 M 20 -55 q 17 -7 20 9"
    ]
  },
  "spiral_fringe": {
    "label": "spiral fringe",
    "category": "curly",
    "back": "low",
    "shape": "M -51 9 Q -58 -39 -30 -60 Q 3 -79 34 -60 Q 61 -38 51 9 L 42 -14 Q 31 -34 11 -30 Q 19 -11 2 -6 Q -14 -2 -20 -17 Q -24 -34 -42 -12 Z",
    "detail": [
      "M -37 -45 Q -5 -70 27 -56 M -10 -34 q -15 16 6 22 q 13 -1 8 -12"
    ]
  },
  "curtain_bob": {
    "label": "curtain bob",
    "category": "midlength",
    "back": "full",
    "shape": "M -55 53 Q -66 22 -62 -27 Q -57 -69 -10 -71 Q 0 -61 10 -71 Q 57 -69 62 -27 Q 66 22 55 53 L 39 40 Q 45 4 38 -19 Q 19 -25 0 -48 Q -19 -25 -38 -19 Q -45 4 -39 40 Z",
    "detail": [
      "M -43 -48 Q -50 -12 -47 30 M 43 -48 Q 50 -12 47 30"
    ]
  },
  "blunt_bob": {
    "label": "blunt bob",
    "category": "midlength",
    "back": "full",
    "shape": "M -56 48 L -62 -6 Q -65 -48 -32 -65 Q 0 -77 32 -65 Q 65 -48 62 -6 L 56 48 H 38 L 42 -18 L 30 -24 H -30 L -42 -18 L -38 48 Z",
    "detail": [
      "M -44 -37 V 31 M 44 -37 V 31 M -28 -45 H 28"
    ]
  },
  "angled_bob": {
    "label": "angled bob",
    "category": "midlength",
    "back": "full",
    "shape": "M -58 62 Q -68 5 -61 -31 Q -53 -68 -12 -70 Q 22 -78 51 -49 Q 67 -29 56 37 L 37 28 Q 47 -3 35 -27 Q 7 -42 -13 -33 Q -31 -16 -39 42 Z",
    "detail": [
      "M -49 -32 Q -54 8 -47 43 M 13 -60 Q 45 -50 47 12"
    ]
  },
  "flipped_lob": {
    "label": "flipped lob",
    "category": "midlength",
    "back": "full",
    "shape": "M -69 55 Q -51 49 -60 27 Q -69 -9 -56 -39 Q -39 -73 0 -67 Q 39 -73 56 -39 Q 69 -9 60 27 Q 51 49 69 55 Q 52 72 38 55 L 40 14 Q 44 -20 26 -33 Q 0 -47 -26 -33 Q -44 -20 -40 14 L -38 55 Q -52 72 -69 55 Z",
    "detail": [
      "M -48 -31 Q -57 9 -49 40 Q -46 53 -57 58 M 48 -31 Q 57 9 49 40 Q 46 53 57 58"
    ]
  },
  "pageboy": {
    "label": "pageboy",
    "category": "midlength",
    "back": "full",
    "shape": "M -57 46 Q -67 15 -61 -28 Q -56 -62 -32 -68 Q 0 -76 32 -68 Q 56 -62 61 -28 Q 67 15 57 46 Q 44 58 36 42 L 42 -18 L 35 -24 H -35 L -42 -18 L -36 42 Q -44 58 -57 46 Z",
    "detail": [
      "M -49 -31 Q -54 6 -49 39 M 49 -31 Q 54 6 49 39"
    ]
  },
  "layered_shag": {
    "label": "layered shag",
    "category": "midlength",
    "back": "full",
    "shape": "M -62 59 L -68 30 L -58 19 L -65 1 L -57 -15 L -63 -34 L -42 -55 L -23 -61 L -10 -77 L 7 -64 L 25 -73 L 37 -55 L 56 -44 L 62 -19 L 57 -8 L 65 11 L 55 27 L 62 57 L 42 49 L 41 18 L 35 3 L 29 -24 L 10 -29 L -11 -19 L -28 -30 L -41 1 L -43 50 Z",
    "detail": [
      "M -47 -34 L -41 -15 L -49 1 M 23 -54 L 42 -36 L 37 -17 M 46 14 L 49 41"
    ]
  },
  "long_straight": {
    "label": "long straight",
    "category": "long",
    "back": "full",
    "shape": "M -58 93 Q -69 59 -63 -13 Q -62 -58 -30 -68 Q 0 -78 30 -68 Q 62 -58 63 -13 Q 69 59 58 93 L 36 80 Q 44 27 37 -16 Q 23 -34 0 -46 Q -23 -34 -37 -16 Q -44 27 -36 80 Z",
    "detail": [
      "M -50 -32 Q -54 33 -48 75 M 50 -32 Q 54 33 48 75"
    ]
  },
  "long_waterfall": {
    "label": "long waterfall",
    "category": "long",
    "back": "full",
    "shape": "M -63 92 Q -76 76 -63 58 Q -75 39 -64 18 Q -75 -6 -64 -28 Q -61 -60 -31 -67 Q 0 -80 31 -67 Q 61 -60 64 -28 Q 75 -6 64 18 Q 75 39 63 58 Q 76 76 63 92 L 39 80 Q 49 61 39 42 Q 49 22 39 6 Q 44 -22 27 -32 Q 0 -45 -27 -32 Q -44 -22 -39 6 Q -49 22 -39 42 Q -49 61 -39 80 Z",
    "detail": [
      "M -52 -23 Q -62 0 -51 18 Q -61 41 -51 61 Q -60 77 -51 84 M 52 -23 Q 62 0 51 18 Q 61 41 51 61 Q 60 77 51 84"
    ]
  },
  "side_sweep_long": {
    "label": "side sweep long",
    "category": "long",
    "back": "full",
    "shape": "M -59 94 Q -69 56 -62 -18 Q -54 -67 -11 -71 Q 37 -78 59 -34 Q 68 -8 60 27 L 67 70 L 43 60 Q 48 8 38 -24 Q 6 -35 -25 -10 L -40 78 Z",
    "detail": [
      "M -44 -40 Q -56 0 -50 74 M 3 -58 Q 34 -58 48 -30"
    ]
  },
  "hime_cut": {
    "label": "hime cut",
    "category": "long",
    "back": "full",
    "shape": "M -58 86 L -62 -9 Q -64 -52 -30 -67 Q 0 -78 30 -67 Q 64 -52 62 -9 L 58 86 H 40 V 36 H 29 V -19 H -29 V 36 H -40 V 86 Z",
    "detail": [
      "M -48 -38 V 75 M 48 -38 V 75 M -29 -46 H 29"
    ]
  },
  "long_curtain_fringe": {
    "label": "long curtain fringe",
    "category": "long",
    "back": "full",
    "shape": "M -58 85 Q -68 49 -63 -14 Q -61 -57 -29 -66 Q -10 -74 0 -64 Q 10 -74 29 -66 Q 61 -57 63 -14 Q 68 49 58 85 L 38 77 L 42 22 Q 25 8 21 -25 Q 8 -34 0 -47 Q -8 -34 -21 -25 Q -25 8 -42 22 L -38 77 Z",
    "detail": [
      "M -43 -42 Q -46 -4 -36 10 M 43 -42 Q 46 -4 36 10 M -51 29 L -48 69 M 51 29 L 48 69"
    ]
  },
  "tapered_locks": {
    "label": "tapered locks",
    "category": "long",
    "back": "full",
    "shape": "M -58 94 L -68 53 L -61 38 L -65 16 L -59 -8 Q -63 -43 -36 -60 Q 0 -78 36 -60 Q 63 -43 59 -8 L 65 16 L 61 38 L 68 53 L 58 94 L 39 70 L 44 31 L 34 -15 Q 0 -44 -34 -15 L -44 31 L -39 70 Z",
    "detail": [
      "M -47 -30 L -51 2 L -47 32 L -55 62 M 47 -30 L 51 2 L 47 32 L 55 62"
    ]
  },
  "top_knot": {
    "label": "top knot",
    "category": "updo",
    "back": "low",
    "shape": "M -51 11 Q -60 -38 -34 -58 Q -22 -66 -11 -65 Q -28 -95 0 -98 Q 29 -95 11 -65 Q 29 -67 42 -53 Q 62 -33 51 11 L 41 -11 Q 20 -33 0 -39 Q -20 -33 -41 -11 Z",
    "detail": [
      "M -12 -83 Q 0 -92 12 -83 M -38 -39 Q 0 -60 38 -39"
    ]
  },
  "low_chignon": {
    "label": "low chignon",
    "category": "updo",
    "back": "full",
    "shape": "M -52 24 Q -66 19 -65 2 Q -67 -17 -55 -25 Q -60 -50 -29 -64 Q 0 -80 29 -64 Q 60 -50 55 -25 Q 67 -17 65 2 Q 66 19 52 24 L 43 0 Q 46 -23 23 -38 Q 0 -47 -23 -38 Q -46 -23 -43 0 Z",
    "detail": [
      "M -51 -3 Q -61 10 -53 17 M 51 -3 Q 61 10 53 17 M -37 -43 Q 0 -63 37 -43"
    ]
  },
  "french_twist": {
    "label": "french twist",
    "category": "updo",
    "back": "full",
    "shape": "M -52 13 Q -62 -35 -37 -56 Q -22 -69 2 -65 Q 6 -91 27 -85 Q 51 -77 41 -54 Q 62 -33 52 13 L 43 -9 Q 19 -29 1 -40 Q -22 -28 -43 -9 Z",
    "detail": [
      "M 12 -75 Q 29 -85 37 -69 M -38 -45 Q -8 -63 25 -50 M 31 -46 Q 46 -32 45 -17"
    ]
  },
  "double_buns": {
    "label": "double buns",
    "category": "updo",
    "back": "full",
    "shape": "M -52 11 Q -60 -25 -41 -48 Q -75 -45 -76 -68 Q -78 -93 -53 -95 Q -29 -97 -28 -69 Q 0 -79 28 -69 Q 29 -97 53 -95 Q 78 -93 76 -68 Q 75 -45 41 -48 Q 60 -25 52 11 L 42 -11 Q 0 -43 -42 -11 Z",
    "detail": [
      "M -66 -74 Q -53 -88 -41 -73 M 41 -73 Q 53 -88 66 -74 M -31 -47 Q 0 -60 31 -47"
    ]
  },
  "victory_rolls": {
    "label": "victory rolls",
    "category": "updo",
    "back": "full",
    "shape": "M -51 11 Q -60 -18 -50 -39 Q -72 -72 -40 -82 Q -12 -93 0 -66 Q 12 -93 40 -82 Q 72 -72 50 -39 Q 60 -18 51 11 L 42 -13 Q 17 -39 0 -29 Q -17 -39 -42 -13 Z",
    "detail": [
      "M -52 -64 q 18 -20 34 -4 q 11 15 -9 18 M 52 -64 q -18 -20 -34 -4 q -11 15 9 18"
    ]
  },
  "pompadour_roll": {
    "label": "pompadour roll",
    "category": "updo",
    "back": "low",
    "shape": "M -51 9 Q -59 -31 -36 -52 Q -44 -88 -7 -92 Q 25 -97 46 -68 Q 60 -42 51 9 L 42 -15 Q 18 -39 -6 -33 Q -27 -24 -42 -13 Z",
    "detail": [
      "M -25 -70 Q -13 -94 19 -76 Q 41 -63 23 -51 M -29 -43 Q 2 -55 31 -39"
    ]
  },
  "crown_twist": {
    "label": "crown twist",
    "category": "braided",
    "back": "full",
    "shape": "M -53 14 Q -66 -22 -48 -46 Q -45 -67 -23 -66 Q -3 -83 19 -70 Q 48 -75 52 -48 Q 67 -23 53 14 L 42 -9 Q 21 -33 0 -39 Q -21 -33 -42 -9 Z",
    "detail": [
      "M -46 -36 Q -35 -63 -12 -58 Q 4 -79 23 -58 Q 42 -60 47 -34 M -36 -48 l 9 8 M -17 -59 l 7 11 M 9 -63 l 7 11 M 30 -53 l 8 8"
    ]
  },
  "twin_braids": {
    "label": "twin braids",
    "category": "braided",
    "back": "full",
    "shape": "M -51 9 Q -60 -38 -32 -59 Q 0 -79 32 -59 Q 60 -38 51 9 L 60 29 L 56 53 L 64 77 L 53 89 L 43 78 L 47 56 L 43 29 L 40 -11 Q 0 -47 -40 -11 L -43 29 L -47 56 L -43 78 L -53 89 L -64 77 L -56 53 L -60 29 Z",
    "detail": [
      "M -56 26 l 10 12 M -55 45 l 9 12 M -54 66 l 9 12 M 56 26 l -10 12 M 55 45 l -9 12 M 54 66 l -9 12"
    ]
  },
  "fishtail_sweep": {
    "label": "fishtail sweep",
    "category": "braided",
    "back": "full",
    "shape": "M -52 12 Q -59 -39 -33 -61 Q 0 -76 33 -61 Q 61 -35 52 12 L 63 36 L 75 61 L 68 91 L 55 84 L 54 64 L 45 39 L 41 -13 Q 19 -36 -5 -35 Q -24 -19 -42 -13 Z",
    "detail": [
      "M 48 23 l 11 7 l -8 12 l 15 9 l -10 9 l 13 13 l -7 10 M -37 -42 Q -9 -61 16 -53"
    ]
  },
  "looped_braid": {
    "label": "looped braid",
    "category": "braided",
    "back": "full",
    "shape": "M -52 14 Q -61 -33 -37 -53 Q -31 -85 0 -89 Q 31 -85 37 -53 Q 61 -33 52 14 L 42 -12 Q 18 -34 0 -39 Q -18 -34 -42 -12 Z M -16 -65 Q 0 -89 16 -65 Q 0 -58 -16 -65 Z",
    "detail": [
      "M -28 -64 Q 0 -85 28 -64 M -15 -72 l 8 11 M 8 -74 l 8 11 M -39 -41 Q 0 -57 39 -41"
    ]
  },
  "ribbon_ponytail": {
    "label": "ribbon ponytail",
    "category": "tied",
    "back": "full",
    "shape": "M -51 11 Q -60 -35 -34 -58 Q 0 -77 34 -58 Q 60 -35 51 11 L 65 21 Q 84 47 62 91 L 45 74 Q 59 50 49 28 L 41 -10 Q 0 -43 -41 -10 Z",
    "detail": [
      "M 52 25 Q 72 45 58 76 M -38 -42 Q 0 -62 37 -42"
    ]
  },
  "high_ponytail": {
    "label": "high ponytail",
    "category": "tied",
    "back": "full",
    "shape": "M -51 11 Q -58 -34 -36 -52 Q -42 -83 -16 -91 Q 13 -96 32 -75 Q 73 -75 75 -39 Q 84 -3 61 24 L 52 13 L 44 -9 Q 38 -39 18 -41 Q -15 -40 -41 -10 Z",
    "detail": [
      "M -25 -75 Q 3 -90 23 -68 M 43 -61 Q 69 -44 64 -7 M -36 -39 Q 0 -56 37 -39"
    ]
  },
  "low_pigtails": {
    "label": "low pigtails",
    "category": "tied",
    "back": "full",
    "shape": "M -51 10 Q -61 -37 -34 -58 Q 0 -76 34 -58 Q 61 -37 51 10 L 64 20 Q 81 53 62 72 L 43 60 Q 55 39 43 16 L 39 -13 Q 0 -43 -39 -13 L -43 16 Q -55 39 -43 60 L -62 72 Q -81 53 -64 20 Z",
    "detail": [
      "M -59 26 Q -68 44 -57 60 M 59 26 Q 68 44 57 60 M -37 -42 Q 0 -61 37 -42"
    ]
  },
  "high_pigtails": {
    "label": "high pigtails",
    "category": "tied",
    "back": "full",
    "shape": "M -51 10 Q -59 -24 -44 -45 Q -80 -62 -72 -83 Q -64 -97 -46 -82 Q -32 -70 -31 -58 Q 0 -78 31 -58 Q 32 -70 46 -82 Q 64 -97 72 -83 Q 80 -62 44 -45 Q 59 -24 51 10 L 42 -11 Q 0 -44 -42 -11 Z",
    "detail": [
      "M -61 -75 Q -57 -62 -45 -55 M 61 -75 Q 57 -62 45 -55 M -33 -43 Q 0 -62 33 -43"
    ]
  },
  "half_up": {
    "label": "half up",
    "category": "tied",
    "back": "full",
    "shape": "M -57 80 Q -65 43 -59 -16 Q -62 -45 -33 -59 Q -31 -84 0 -86 Q 31 -84 33 -59 Q 62 -45 59 -16 Q 65 43 57 80 L 39 67 Q 45 15 36 -17 Q 20 -36 0 -42 Q -20 -36 -36 -17 Q -45 15 -39 67 Z",
    "detail": [
      "M -19 -71 Q 0 -80 19 -71 M -48 -26 Q -53 20 -48 57 M 48 -26 Q 53 20 48 57"
    ]
  }
});
Object.assign(data.clothing,{
  "trail_anorak": {
    "label": "trail anorak",
    "category": "outdoor",
    "base": "hoodie",
    "hem": 33,
    "waist": 31,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.16,
    "decor": "utility",
    "cut": "straight",
    "art": "M -23 -80 Q 0 -57 23 -80 M -23 -15 H 23 L 18 2 H -18 Z"
  },
  "rain_shell": {
    "label": "rain shell",
    "category": "outdoor",
    "base": "plainCoat",
    "hem": 41,
    "waist": 33,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.12,
    "decor": "utility",
    "cut": "rounded",
    "art": "M -24 -78 L -7 -65 M 24 -78 L 7 -65 M -29 12 H 29"
  },
  "alpine_parka": {
    "label": "alpine parka",
    "category": "outdoor",
    "base": "coat",
    "hem": 43,
    "waist": 34,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.28,
    "decor": "quilt",
    "cut": "split",
    "art": "M -25 -81 Q 0 -58 25 -81 M -27 -10 H -8 M 8 -10 H 27"
  },
  "windbreaker": {
    "label": "windbreaker",
    "category": "outdoor",
    "base": "hoodie",
    "hem": 22,
    "waist": 30,
    "neck": "stand",
    "sleeve": 0.98,
    "flare": 1.22,
    "decor": "wrap",
    "cut": "gathered",
    "art": "M -27 -66 L 27 -49 M -25 -5 Q 0 6 25 -5"
  },
  "trail_gilet": {
    "label": "trail gilet",
    "category": "outdoor",
    "base": "tee",
    "hem": 26,
    "waist": 30,
    "neck": "round",
    "sleeve": 0.58,
    "flare": 1.02,
    "decor": "quilt",
    "cut": "straight",
    "art": "M -21 -62 V -18 M 21 -62 V -18"
  },
  "fisher_smock": {
    "label": "fisher smock",
    "category": "outdoor",
    "base": "shirt",
    "hem": 33,
    "waist": 34,
    "neck": "square",
    "sleeve": 1,
    "flare": 1.35,
    "decor": "utility",
    "cut": "rounded",
    "art": "M -21 -80 H 21 M -25 -18 Q 0 -10 25 -18"
  },
  "deck_windshirt": {
    "label": "deck windshirt",
    "category": "outdoor",
    "base": "shirt",
    "hem": 22,
    "waist": 29,
    "neck": "sailor",
    "sleeve": 0.93,
    "flare": 1.1,
    "decor": "sailor",
    "cut": "straight",
    "art": "M -22 -55 H 22 M -22 -48 H 22"
  },
  "hiking_pullover": {
    "label": "hiking pullover",
    "category": "outdoor",
    "base": "hoodie",
    "hem": 27,
    "waist": 30,
    "neck": "v",
    "sleeve": 1,
    "flare": 1.1,
    "decor": "knit",
    "cut": "gathered",
    "art": "M -23 -66 L 0 -52 L 23 -66"
  },
  "linen_peasant": {
    "label": "linen peasant",
    "category": "everyday",
    "base": "shirt",
    "hem": 24,
    "waist": 30,
    "neck": "round",
    "sleeve": 0.8,
    "flare": 1.42,
    "decor": "panels",
    "cut": "rounded",
    "art": "M -21 -80 Q 0 -60 21 -80 M -27 8 H 27"
  },
  "boxy_camp_shirt": {
    "label": "boxy camp shirt",
    "category": "everyday",
    "base": "shirt",
    "hem": 16,
    "waist": 34,
    "neck": "lapel",
    "sleeve": 0.58,
    "flare": 1.24,
    "decor": "utility",
    "cut": "straight",
    "art": "M -25 -47 H -12 V -27 H -25 Z"
  },
  "buttoned_oxford": {
    "label": "buttoned oxford",
    "category": "everyday",
    "base": "shirt",
    "hem": 21,
    "waist": 28,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.02,
    "decor": "knit",
    "cut": "split",
    "art": "M -27 -73 L -12 -59 M 27 -73 L 12 -59"
  },
  "boatneck_top": {
    "label": "boatneck top",
    "category": "everyday",
    "base": "tee",
    "hem": 18,
    "waist": 27,
    "neck": "square",
    "sleeve": 0.66,
    "flare": 1.04,
    "decor": "sailor",
    "cut": "rounded",
    "art": "M -25 -72 Q 0 -64 25 -72"
  },
  "raglan_tee": {
    "label": "raglan tee",
    "category": "everyday",
    "base": "tee",
    "hem": 19,
    "waist": 30,
    "neck": "round",
    "sleeve": 0.63,
    "flare": 1.08,
    "decor": "panels",
    "cut": "straight",
    "art": "M -28 -86 L -19 -64 M 28 -86 L 19 -64"
  },
  "polo_jersey": {
    "label": "polo jersey",
    "category": "everyday",
    "base": "tee",
    "hem": 18,
    "waist": 29,
    "neck": "lapel",
    "sleeve": 0.58,
    "flare": 1.04,
    "decor": "knit",
    "cut": "straight",
    "art": "M -7 -84 V -55 H 7 V -84"
  },
  "henley_top": {
    "label": "henley top",
    "category": "everyday",
    "base": "tee",
    "hem": 25,
    "waist": 27,
    "neck": "round",
    "sleeve": 0.96,
    "flare": 1.02,
    "decor": "knit",
    "cut": "rounded",
    "art": "M -6 -94 V -51 H 6 V -94"
  },
  "slouch_sweater": {
    "label": "slouch sweater",
    "category": "everyday",
    "base": "shirt",
    "hem": 30,
    "waist": 34,
    "neck": "round",
    "sleeve": 1,
    "flare": 1.35,
    "decor": "knit",
    "cut": "gathered",
    "art": "M -28 -35 Q 0 -22 28 -35"
  },
  "cable_pullover": {
    "label": "cable pullover",
    "category": "everyday",
    "base": "shirt",
    "hem": 24,
    "waist": 30,
    "neck": "round",
    "sleeve": 1,
    "flare": 1.2,
    "decor": "knit",
    "cut": "straight",
    "art": "M -18 -76 Q -4 -56 -18 -36 Q -32 -16 -18 4 M 18 -76 Q 32 -56 18 -36 Q 4 -16 18 4"
  },
  "funnel_neck": {
    "label": "funnel neck",
    "category": "everyday",
    "base": "hoodie",
    "hem": 22,
    "waist": 28,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.15,
    "decor": "knit",
    "cut": "gathered",
    "art": "M -13 -84 V -67 M 13 -84 V -67"
  },
  "kimono_cardigan": {
    "label": "kimono cardigan",
    "category": "everyday",
    "base": "shirt",
    "hem": 35,
    "waist": 33,
    "neck": "wrap",
    "sleeve": 0.91,
    "flare": 1.56,
    "decor": "wrap",
    "cut": "split",
    "art": "M -23 -70 L 24 -19 M -25 13 H 25"
  },
  "cropped_bolero": {
    "label": "cropped bolero",
    "category": "everyday",
    "base": "shirt",
    "hem": 5,
    "waist": 25,
    "neck": "lapel",
    "sleeve": 0.82,
    "flare": 1.12,
    "decor": "double",
    "cut": "rounded",
    "art": "M -24 -53 L -11 -24 M 24 -53 L 11 -24"
  },
  "studio_hoodie": {
    "label": "studio hoodie",
    "category": "everyday",
    "base": "hoodie",
    "hem": 26,
    "waist": 32,
    "neck": "round",
    "sleeve": 1,
    "flare": 1.2,
    "decor": "bib",
    "cut": "gathered",
    "art": "M -22 -18 Q 0 -29 22 -18 L 18 4 H -18 Z"
  },
  "dance_wrap": {
    "label": "dance wrap",
    "category": "everyday",
    "base": "shirt",
    "hem": 12,
    "waist": 23,
    "neck": "wrap",
    "sleeve": 0.74,
    "flare": 1.03,
    "decor": "wrap",
    "cut": "asymmetric",
    "art": "M -24 -30 Q 0 -12 24 -30"
  },
  "summer_sundress": {
    "label": "summer sundress",
    "category": "everyday",
    "base": "dress",
    "hem": 12,
    "waist": 24,
    "neck": "square",
    "sleeve": 0.54,
    "flare": 1.03,
    "decor": "panels",
    "cut": "straight",
    "art": "M -20 -65 L -12 -38 M 20 -65 L 12 -38",
    "skirt": {
      "kind": "skirt",
      "length": 1.04,
      "flare": 18
    }
  },
  "pleated_daydress": {
    "label": "pleated daydress",
    "category": "everyday",
    "base": "dress",
    "hem": 15,
    "waist": 25,
    "neck": "round",
    "sleeve": 0.73,
    "flare": 1.18,
    "decor": "panels",
    "cut": "rounded",
    "art": "M -20 -15 L -14 15 M -7 -15 V 15 M 7 -15 V 15 M 20 -15 L 14 15",
    "skirt": {
      "kind": "skirt",
      "length": 1.04,
      "flare": 18
    }
  },
  "bookshop_apron": {
    "label": "bookshop apron",
    "category": "professional",
    "base": "shirt",
    "hem": 36,
    "waist": 31,
    "neck": "round",
    "sleeve": 0.86,
    "flare": 1.08,
    "decor": "bib",
    "cut": "straight",
    "art": "M -23 -17 H 23 V 16 H -23 Z M 0 -17 V 16"
  },
  "baker_apron": {
    "label": "baker apron",
    "category": "professional",
    "base": "shirt",
    "hem": 40,
    "waist": 34,
    "neck": "square",
    "sleeve": 0.82,
    "flare": 1.15,
    "decor": "bib",
    "cut": "rounded",
    "art": "M -21 -6 H 21 L 15 12 H -15 Z"
  },
  "ceramic_apron": {
    "label": "ceramic apron",
    "category": "professional",
    "base": "shirt",
    "hem": 37,
    "waist": 33,
    "neck": "stand",
    "sleeve": 0.77,
    "flare": 1.22,
    "decor": "bib",
    "cut": "split",
    "art": "M -25 -17 L 21 5 M -19 -16 L 16 0"
  },
  "gardener_bib": {
    "label": "gardener bib",
    "category": "professional",
    "base": "tee",
    "hem": 31,
    "waist": 32,
    "neck": "round",
    "sleeve": 0.62,
    "flare": 1.13,
    "decor": "bib",
    "cut": "gathered",
    "art": "M -13 -59 H 13 V -38 H -13 Z M -26 -4 H -10 M 10 -4 H 26"
  },
  "railway_uniform": {
    "label": "railway uniform",
    "category": "professional",
    "base": "shirt",
    "hem": 27,
    "waist": 30,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.06,
    "decor": "double",
    "cut": "straight",
    "art": "M -25 -82 H -11 M 11 -82 H 25 M -24 -39 H -11"
  },
  "harbor_uniform": {
    "label": "harbor uniform",
    "category": "professional",
    "base": "shirt",
    "hem": 29,
    "waist": 31,
    "neck": "sailor",
    "sleeve": 1,
    "flare": 1.1,
    "decor": "double",
    "cut": "split",
    "art": "M -25 -70 L -12 -56 M 12 -56 L 25 -70"
  },
  "museum_blazer": {
    "label": "museum blazer",
    "category": "professional",
    "base": "suit",
    "hem": 25,
    "waist": 28,
    "neck": "lapel",
    "sleeve": 1,
    "flare": 1.06,
    "decor": "double",
    "cut": "rounded",
    "art": "M -22 -43 H -8 M 8 -43 H 22"
  },
  "postal_jacket": {
    "label": "postal jacket",
    "category": "professional",
    "base": "shirt",
    "hem": 28,
    "waist": 32,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.07,
    "decor": "utility",
    "cut": "straight",
    "art": "M -26 -55 H -10 V -41 H -26 Z M 12 -57 L 26 -45"
  },
  "lab_zip_coat": {
    "label": "lab zip coat",
    "category": "professional",
    "base": "plainCoat",
    "hem": 41,
    "waist": 29,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.14,
    "decor": "utility",
    "cut": "split",
    "art": "M -26 -23 H -7 V 2 H -26 Z M 7 -23 H 26 V 2 H 7 Z"
  },
  "clinic_tunic": {
    "label": "clinic tunic",
    "category": "professional",
    "base": "scrubs",
    "hem": 25,
    "waist": 30,
    "neck": "v",
    "sleeve": 0.65,
    "flare": 1.09,
    "decor": "panels",
    "cut": "straight",
    "art": "M 8 -58 H 24 V -40 H 8 Z"
  },
  "surgical_top": {
    "label": "surgical top",
    "category": "professional",
    "base": "scrubs",
    "hem": 20,
    "waist": 32,
    "neck": "wrap",
    "sleeve": 0.57,
    "flare": 1.18,
    "decor": "wrap",
    "cut": "rounded",
    "art": "M -20 -50 H -8 M 10 -46 H 24"
  },
  "research_vest": {
    "label": "research vest",
    "category": "professional",
    "base": "tee",
    "hem": 23,
    "waist": 29,
    "neck": "stand",
    "sleeve": 0.6,
    "flare": 1.03,
    "decor": "utility",
    "cut": "straight",
    "art": "M -26 -78 H -10 V -63 H -26 Z M 10 -28 H 26 V -8 H 10 Z"
  },
  "engineer_coverall": {
    "label": "engineer coverall",
    "category": "professional",
    "base": "shirt",
    "hem": 19,
    "waist": 34,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.17,
    "decor": "bib",
    "cut": "gathered",
    "art": "M -26 -71 L -11 -62 M 26 -71 L 11 -62"
  },
  "mechanic_overjacket": {
    "label": "mechanic overjacket",
    "category": "professional",
    "base": "plainCoat",
    "hem": 31,
    "waist": 33,
    "neck": "lapel",
    "sleeve": 0.95,
    "flare": 1.19,
    "decor": "utility",
    "cut": "straight",
    "art": "M -28 -39 H -12 V -15 H -28 Z M 12 -39 H 28 V -15 H 12 Z"
  },
  "chef_doublecoat": {
    "label": "chef doublecoat",
    "category": "professional",
    "base": "shirt",
    "hem": 28,
    "waist": 32,
    "neck": "stand",
    "sleeve": 0.92,
    "flare": 1.16,
    "decor": "double",
    "cut": "rounded",
    "art": "M -18 -86 L -8 -66 L -8 18"
  },
  "tailor_waistcoat": {
    "label": "tailor waistcoat",
    "category": "professional",
    "base": "shirt",
    "hem": 20,
    "waist": 26,
    "neck": "v",
    "sleeve": 0.72,
    "flare": 1.02,
    "decor": "double",
    "cut": "pointed",
    "art": "M -26 -40 L -10 -35 M 10 -35 L 26 -40"
  },
  "archive_smock": {
    "label": "archive smock",
    "category": "professional",
    "base": "plainCoat",
    "hem": 36,
    "waist": 33,
    "neck": "square",
    "sleeve": 0.89,
    "flare": 1.28,
    "decor": "panels",
    "cut": "split",
    "art": "M -24 -82 L -24 18 M 24 -82 L 24 18"
  },
  "studio_painter": {
    "label": "studio painter",
    "category": "professional",
    "base": "shirt",
    "hem": 33,
    "waist": 34,
    "neck": "round",
    "sleeve": 0.79,
    "flare": 1.31,
    "decor": "bib",
    "cut": "asymmetric",
    "art": "M -20 -50 H 20 L 18 -26 H -18 Z"
  },
  "pianist_jacket": {
    "label": "pianist jacket",
    "category": "formal",
    "base": "suit",
    "hem": 24,
    "waist": 25,
    "neck": "lapel",
    "sleeve": 1,
    "flare": 1.04,
    "decor": "double",
    "cut": "pointed",
    "art": "M -23 -46 H -10 M 0 -63 V 20"
  },
  "evening_tailcoat": {
    "label": "evening tailcoat",
    "category": "formal",
    "base": "suit",
    "hem": 45,
    "waist": 27,
    "neck": "lapel",
    "sleeve": 1,
    "flare": 1.09,
    "decor": "double",
    "cut": "split",
    "art": "M -17 -36 L -24 39 M 17 -36 L 24 39"
  },
  "shawl_tuxedo": {
    "label": "shawl tuxedo",
    "category": "formal",
    "base": "suit",
    "hem": 26,
    "waist": 28,
    "neck": "v",
    "sleeve": 1,
    "flare": 1.1,
    "decor": "double",
    "cut": "rounded",
    "art": "M -25 -87 Q -13 -60 -4 -48 M 25 -87 Q 13 -60 4 -48"
  },
  "mandarin_formal": {
    "label": "mandarin formal",
    "category": "formal",
    "base": "shirt",
    "hem": 28,
    "waist": 27,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.12,
    "decor": "panels",
    "cut": "straight",
    "art": "M -9 -77 H 9 M -9 -59 H 9 M -9 -41 H 9"
  },
  "empire_gown": {
    "label": "empire gown",
    "category": "formal",
    "base": "dress",
    "hem": 16,
    "waist": 24,
    "neck": "square",
    "sleeve": 0.72,
    "flare": 1.35,
    "decor": "panels",
    "cut": "rounded",
    "art": "M -23 -57 Q 0 -46 23 -57 M -17 -44 L -23 15 M 17 -44 L 23 15",
    "skirt": {
      "kind": "skirt",
      "length": 1.04,
      "flare": 24
    }
  },
  "tiered_gown": {
    "label": "tiered gown",
    "category": "formal",
    "base": "dress",
    "hem": 18,
    "waist": 25,
    "neck": "round",
    "sleeve": 0.81,
    "flare": 1.24,
    "decor": "panels",
    "cut": "straight",
    "art": "M -24 -49 Q 0 -40 24 -49 M -25 -19 Q 0 -10 25 -19",
    "skirt": {
      "kind": "skirt",
      "length": 1.04,
      "flare": 24
    }
  },
  "offside_evening": {
    "label": "offside evening",
    "category": "formal",
    "base": "dress",
    "hem": 14,
    "waist": 23,
    "neck": "wrap",
    "sleeve": 0.71,
    "flare": 1.19,
    "decor": "wrap",
    "cut": "asymmetric",
    "art": "M -24 -83 L 19 -49 L -20 -11",
    "skirt": {
      "kind": "skirt",
      "length": 1.04,
      "flare": 24
    }
  },
  "brocade_bodice": {
    "label": "brocade bodice",
    "category": "formal",
    "base": "dress",
    "hem": 13,
    "waist": 24,
    "neck": "square",
    "sleeve": 0.94,
    "flare": 1.13,
    "decor": "panels",
    "cut": "pointed",
    "art": "M -20 -70 L 0 -52 L 20 -70 L 0 -34 Z M -16 -24 L 0 -10 L 16 -24",
    "skirt": {
      "kind": "skirt",
      "length": 1.04,
      "flare": 24
    }
  },
  "antique_chiton": {
    "label": "antique chiton",
    "category": "historical",
    "base": "dress",
    "hem": 24,
    "waist": 30,
    "neck": "wrap",
    "sleeve": 0.66,
    "flare": 1.31,
    "decor": "wrap",
    "cut": "rounded",
    "art": "M -24 -82 L -10 -55 M -25 -12 Q 0 -4 25 -12",
    "skirt": {
      "kind": "skirt",
      "length": 1.04,
      "flare": 18
    }
  },
  "archive_peplos": {
    "label": "archive peplos",
    "category": "historical",
    "base": "dress",
    "hem": 23,
    "waist": 29,
    "neck": "square",
    "sleeve": 0.58,
    "flare": 1.25,
    "decor": "panels",
    "cut": "straight",
    "art": "M -22 -74 H 22 M -24 -26 H 24 M -19 -19 V 17 M 19 -19 V 17",
    "skirt": {
      "kind": "skirt",
      "length": 1.04,
      "flare": 18
    }
  },
  "scribe_tunic": {
    "label": "scribe tunic",
    "category": "historical",
    "base": "shirt",
    "hem": 38,
    "waist": 32,
    "neck": "round",
    "sleeve": 0.87,
    "flare": 1.35,
    "decor": "wrap",
    "cut": "split",
    "art": "M -22 -70 L -11 -30 M 22 -70 L 11 -30 M -26 -12 H 26"
  },
  "caravan_robe": {
    "label": "caravan robe",
    "category": "historical",
    "base": "coat",
    "hem": 44,
    "waist": 33,
    "neck": "v",
    "sleeve": 1,
    "flare": 1.58,
    "decor": "wrap",
    "cut": "asymmetric",
    "art": "M -24 -85 L 22 -26 L 18 39"
  },
  "market_kirtle": {
    "label": "market kirtle",
    "category": "historical",
    "base": "dress",
    "hem": 21,
    "waist": 26,
    "neck": "square",
    "sleeve": 0.91,
    "flare": 1.15,
    "decor": "panels",
    "cut": "pointed",
    "art": "M -16 -74 L 16 -48 M 16 -74 L -16 -48 M -15 -34 L 15 -8 M 15 -34 L -15 -8",
    "skirt": {
      "kind": "skirt",
      "length": 1.04,
      "flare": 18
    }
  },
  "craft_doublet": {
    "label": "craft doublet",
    "category": "historical",
    "base": "shirt",
    "hem": 25,
    "waist": 26,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.22,
    "decor": "double",
    "cut": "pointed",
    "art": "M -20 -65 L 0 -47 L 20 -65 M -20 -33 L 0 -15 L 20 -33"
  },
  "merchant_waistcoat": {
    "label": "merchant waistcoat",
    "category": "historical",
    "base": "shirt",
    "hem": 21,
    "waist": 29,
    "neck": "v",
    "sleeve": 0.77,
    "flare": 1.16,
    "decor": "double",
    "cut": "straight",
    "art": "M -21 -44 H -8 V -28 H -21 Z M 8 -44 H 21 V -28 H 8 Z"
  },
  "court_jerkin": {
    "label": "court jerkin",
    "category": "historical",
    "base": "shirt",
    "hem": 23,
    "waist": 27,
    "neck": "stand",
    "sleeve": 0.8,
    "flare": 1.3,
    "decor": "panels",
    "cut": "pointed",
    "art": "M -23 -70 L 0 -48 L 23 -70 M -20 -31 H 20"
  },
  "pilgrim_mantle": {
    "label": "pilgrim mantle",
    "category": "historical",
    "base": "coat",
    "hem": 40,
    "waist": 34,
    "neck": "round",
    "sleeve": 1,
    "flare": 1.48,
    "decor": "wrap",
    "cut": "rounded",
    "art": "M -32 -86 Q 0 -49 32 -86 M -30 -23 Q 0 0 30 -23"
  },
  "monastic_robe": {
    "label": "monastic robe",
    "category": "historical",
    "base": "coat",
    "hem": 46,
    "waist": 34,
    "neck": "v",
    "sleeve": 1,
    "flare": 1.52,
    "decor": "wrap",
    "cut": "straight",
    "art": "M -25 -5 H 25 M -5 -5 V 36 M 5 -5 V 36"
  },
  "lantern_robe": {
    "label": "lantern robe",
    "category": "fantasy",
    "base": "coat",
    "hem": 43,
    "waist": 30,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.45,
    "decor": "panels",
    "cut": "pointed",
    "art": "M -22 -63 L 0 -81 L 22 -63 L 0 -40 Z M 0 -40 V 30"
  },
  "forest_traveler": {
    "label": "forest traveler",
    "category": "fantasy",
    "base": "plainCoat",
    "hem": 34,
    "waist": 32,
    "neck": "wrap",
    "sleeve": 0.96,
    "flare": 1.31,
    "decor": "utility",
    "cut": "asymmetric",
    "art": "M -26 -65 L 22 -38 M -22 -22 L 18 10"
  },
  "moon_weaver": {
    "label": "moon weaver",
    "category": "fantasy",
    "base": "dress",
    "hem": 20,
    "waist": 24,
    "neck": "v",
    "sleeve": 0.92,
    "flare": 1.37,
    "decor": "panels",
    "cut": "rounded",
    "art": "M -18 -60 Q 0 -35 18 -60 Q 0 -47 -18 -60 M -24 -18 Q 0 -7 24 -18",
    "skirt": {
      "kind": "skirt",
      "length": 1.04,
      "flare": 18
    }
  },
  "crystal_scholar": {
    "label": "crystal scholar",
    "category": "fantasy",
    "base": "coat",
    "hem": 39,
    "waist": 29,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.23,
    "decor": "double",
    "cut": "pointed",
    "art": "M 0 -75 L 13 -58 L 0 -41 L -13 -58 Z M -20 -12 H 20"
  },
  "sky_courier_vest": {
    "label": "sky courier vest",
    "category": "fantasy",
    "base": "shirt",
    "hem": 25,
    "waist": 29,
    "neck": "lapel",
    "sleeve": 0.76,
    "flare": 1.22,
    "decor": "utility",
    "cut": "split",
    "art": "M -22 -70 L 22 -42 M -25 -15 H 25"
  },
  "rune_tabard": {
    "label": "rune tabard",
    "category": "fantasy",
    "base": "shirt",
    "hem": 38,
    "waist": 30,
    "neck": "square",
    "sleeve": 0.86,
    "flare": 1.15,
    "decor": "panels",
    "cut": "straight",
    "art": "M 0 -70 L 12 -55 L 0 -40 L -12 -55 Z M -20 -25 L 0 -7 L 20 -25"
  },
  "stargazer_gown": {
    "label": "stargazer gown",
    "category": "fantasy",
    "base": "dress",
    "hem": 18,
    "waist": 25,
    "neck": "round",
    "sleeve": 0.94,
    "flare": 1.33,
    "decor": "panels",
    "cut": "asymmetric",
    "art": "M 0 -72 L 4 -60 L 17 -60 L 7 -52 L 12 -39 L 0 -47 L -12 -39 L -7 -52 L -17 -60 L -4 -60 Z",
    "skirt": {
      "kind": "skirt",
      "length": 1.04,
      "flare": 18
    }
  },
  "moss_keeper": {
    "label": "moss keeper",
    "category": "fantasy",
    "base": "shirt",
    "hem": 30,
    "waist": 33,
    "neck": "round",
    "sleeve": 0.79,
    "flare": 1.34,
    "decor": "quilt",
    "cut": "rounded",
    "art": "M -24 -45 Q -13 -64 -2 -45 Q 9 -64 20 -45 M -22 -12 Q 0 -5 22 -12"
  },
  "ember_coat": {
    "label": "ember coat",
    "category": "fantasy",
    "base": "coat",
    "hem": 40,
    "waist": 31,
    "neck": "lapel",
    "sleeve": 1,
    "flare": 1.4,
    "decor": "double",
    "cut": "pointed",
    "art": "M -21 -63 Q -2 -40 0 -65 Q 2 -40 21 -63 M 0 -38 Q -12 -14 0 7 Q 12 -14 0 -38"
  },
  "cloud_cape": {
    "label": "cloud cape",
    "category": "fantasy",
    "base": "plainCoat",
    "hem": 35,
    "waist": 33,
    "neck": "round",
    "sleeve": 1,
    "flare": 1.55,
    "decor": "wrap",
    "cut": "rounded",
    "art": "M -28 -73 Q -14 -93 0 -73 Q 14 -93 28 -73 M -25 4 Q 0 16 25 4"
  },
  "orbital_flight_suit": {
    "label": "orbital flight suit",
    "category": "science-fiction",
    "base": "suit",
    "hem": 20,
    "waist": 30,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.11,
    "decor": "panels",
    "cut": "straight",
    "art": "M -26 -70 H -10 L -6 -53 H 6 L 10 -70 H 26 M -27 -15 H 27"
  },
  "habitat_workwear": {
    "label": "habitat workwear",
    "category": "science-fiction",
    "base": "shirt",
    "hem": 27,
    "waist": 32,
    "neck": "stand",
    "sleeve": 0.92,
    "flare": 1.14,
    "decor": "utility",
    "cut": "gathered",
    "art": "M -25 -64 H -8 V -46 H -25 Z M 8 -64 H 25 V -46 H 8 Z M -22 5 H 22"
  },
  "survey_pressure_jacket": {
    "label": "survey pressure jacket",
    "category": "science-fiction",
    "base": "coat",
    "hem": 32,
    "waist": 34,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.32,
    "decor": "quilt",
    "cut": "straight",
    "art": "M -25 -84 H 25 M -23 -15 V 15 M 23 -15 V 15"
  },
  "signal_operator": {
    "label": "signal operator",
    "category": "science-fiction",
    "base": "shirt",
    "hem": 24,
    "waist": 28,
    "neck": "v",
    "sleeve": 0.95,
    "flare": 1.07,
    "decor": "panels",
    "cut": "rounded",
    "art": "M -24 -51 L -12 -64 L 0 -42 L 12 -69 L 24 -51"
  },
  "robotics_coverall": {
    "label": "robotics coverall",
    "category": "science-fiction",
    "base": "shirt",
    "hem": 21,
    "waist": 33,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.15,
    "decor": "bib",
    "cut": "split",
    "art": "M -22 -43 H 22 V -16 H -22 Z M -14 -35 H 14 M -14 -25 H 14"
  },
  "mission_formal": {
    "label": "mission formal",
    "category": "science-fiction",
    "base": "suit",
    "hem": 27,
    "waist": 27,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.06,
    "decor": "double",
    "cut": "pointed",
    "art": "M -24 -70 L -8 -58 L 8 -70 L 24 -58 M -24 -18 H 24"
  },
  "lunar_smock": {
    "label": "lunar smock",
    "category": "science-fiction",
    "base": "plainCoat",
    "hem": 35,
    "waist": 32,
    "neck": "square",
    "sleeve": 0.97,
    "flare": 1.24,
    "decor": "utility",
    "cut": "rounded",
    "art": "M -24 -68 H 24 V -48 H -24 Z M 0 -48 V -28"
  },
  "zero_g_training": {
    "label": "zero g training",
    "category": "science-fiction",
    "base": "tee",
    "hem": 17,
    "waist": 29,
    "neck": "round",
    "sleeve": 0.66,
    "flare": 1.08,
    "decor": "panels",
    "cut": "gathered",
    "art": "M -26 -58 L -13 -42 L 0 -58 L 13 -42 L 26 -58"
  },
  "hydroponic_tunic": {
    "label": "hydroponic tunic",
    "category": "science-fiction",
    "base": "scrubs",
    "hem": 26,
    "waist": 30,
    "neck": "wrap",
    "sleeve": 0.78,
    "flare": 1.18,
    "decor": "wrap",
    "cut": "straight",
    "art": "M -20 -66 Q 0 -45 20 -66 M -25 -20 H 25"
  },
  "orbital_thermal": {
    "label": "orbital thermal",
    "category": "science-fiction",
    "base": "hoodie",
    "hem": 30,
    "waist": 33,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.26,
    "decor": "quilt",
    "cut": "gathered",
    "art": "M -27 -50 Q 0 -33 27 -50 M -27 -10 Q 0 8 27 -10"
  },
  "track_jacket": {
    "label": "track jacket",
    "category": "sport",
    "base": "shirt",
    "hem": 22,
    "waist": 30,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.13,
    "decor": "panels",
    "cut": "gathered",
    "art": "M -26 -81 L -19 17 M 26 -81 L 19 17"
  },
  "cycling_jersey": {
    "label": "cycling jersey",
    "category": "sport",
    "base": "tee",
    "hem": 19,
    "waist": 26,
    "neck": "stand",
    "sleeve": 0.55,
    "flare": 1.01,
    "decor": "panels",
    "cut": "rounded",
    "art": "M -26 -64 H 26 M -20 -20 L 0 -8 L 20 -20"
  },
  "warmup_sweater": {
    "label": "warmup sweater",
    "category": "sport",
    "base": "hoodie",
    "hem": 27,
    "waist": 32,
    "neck": "round",
    "sleeve": 1,
    "flare": 1.3,
    "decor": "knit",
    "cut": "gathered",
    "art": "M -24 -56 L 0 -40 L 24 -56"
  },
  "tennis_polo": {
    "label": "tennis polo",
    "category": "sport",
    "base": "tee",
    "hem": 16,
    "waist": 27,
    "neck": "lapel",
    "sleeve": 0.55,
    "flare": 1.05,
    "decor": "sailor",
    "cut": "straight",
    "art": "M -21 -24 H 21 M -21 -17 H 21"
  },
  "dojo_wrap": {
    "label": "dojo wrap",
    "category": "sport",
    "base": "shirt",
    "hem": 31,
    "waist": 32,
    "neck": "wrap",
    "sleeve": 0.85,
    "flare": 1.45,
    "decor": "wrap",
    "cut": "split",
    "art": "M -27 -6 H 27 M 0 -6 L 15 19 M 0 -6 L -12 17"
  },
  "dance_leotard": {
    "label": "dance leotard",
    "category": "sport",
    "base": "tee",
    "hem": 11,
    "waist": 23,
    "neck": "round",
    "sleeve": 0.65,
    "flare": 1.03,
    "decor": "panels",
    "cut": "pointed",
    "art": "M -22 -55 Q 0 -27 22 -55 M -18 -15 L 0 4 L 18 -15"
  },
  "winter_training": {
    "label": "winter training",
    "category": "sport",
    "base": "shirt",
    "hem": 26,
    "waist": 30,
    "neck": "stand",
    "sleeve": 1,
    "flare": 1.17,
    "decor": "quilt",
    "cut": "straight",
    "art": "M -23 -77 L -23 -18 M 23 -77 L 23 -18"
  },
  "swim_warmup": {
    "label": "swim warmup",
    "category": "sport",
    "base": "hoodie",
    "hem": 28,
    "waist": 31,
    "neck": "round",
    "sleeve": 0.94,
    "flare": 1.22,
    "decor": "utility",
    "cut": "rounded",
    "art": "M -25 -18 Q 0 -6 25 -18"
  },
  "stage_tunic": {
    "label": "stage tunic",
    "category": "performance",
    "base": "shirt",
    "hem": 26,
    "waist": 27,
    "neck": "square",
    "sleeve": 0.86,
    "flare": 1.29,
    "decor": "panels",
    "cut": "asymmetric",
    "art": "M -25 -70 Q 0 -48 25 -70 M -23 -15 L 23 6"
  },
  "conductor_coat": {
    "label": "conductor coat",
    "category": "performance",
    "base": "suit",
    "hem": 42,
    "waist": 28,
    "neck": "lapel",
    "sleeve": 1,
    "flare": 1.1,
    "decor": "double",
    "cut": "split",
    "art": "M -20 -64 L -10 -41 M 20 -64 L 10 -41 M -25 15 H 25"
  },
  "costume_jester": {
    "label": "costume jester",
    "category": "performance",
    "base": "shirt",
    "hem": 24,
    "waist": 30,
    "neck": "sailor",
    "sleeve": 0.86,
    "flare": 1.35,
    "decor": "panels",
    "cut": "pointed",
    "art": "M -26 -50 L -13 -65 L 0 -50 L 13 -65 L 26 -50 M -20 -20 L 0 0 L 20 -20"
  },
  "choral_robe": {
    "label": "choral robe",
    "category": "performance",
    "base": "coat",
    "hem": 45,
    "waist": 34,
    "neck": "square",
    "sleeve": 1,
    "flare": 1.45,
    "decor": "panels",
    "cut": "straight",
    "art": "M -21 -83 L -21 38 M 21 -83 L 21 38 M -23 -24 H 23"
  }
});
Object.assign(data.accessory,{
  "round_wire": {
    "label": "round wire",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -10 0 a 10 8 0 1 0 20 0 a 10 8 0 1 0 -20 0"
  },
  "rectangular": {
    "label": "rectangular",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -12 -7 H 12 V 7 H -12 Z"
  },
  "soft_square": {
    "label": "soft square",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -12 -5 Q -12 -8 -8 -8 H 8 Q 12 -8 12 -5 V 5 Q 12 8 8 8 H -8 Q -12 8 -12 5 Z"
  },
  "cat_eye": {
    "label": "cat eye",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -13 -9 L -5 -5 Q 5 -9 12 -5 Q 10 9 0 8 Q -10 8 -13 -9 Z"
  },
  "aviator": {
    "label": "aviator",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -12 -5 Q 0 -12 12 -5 L 8 8 Q 0 14 -8 8 Z"
  },
  "hex_wire": {
    "label": "hex wire",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -12 -2 L -6 -9 H 6 L 12 -2 L 7 8 H -7 Z"
  },
  "octagon": {
    "label": "octagon",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -12 -4 L -7 -9 H 7 L 12 -4 V 4 L 7 9 H -7 L -12 4 Z"
  },
  "oval_reader": {
    "label": "oval reader",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -13 0 Q -13 -8 0 -8 Q 13 -8 13 0 Q 13 8 0 8 Q -13 8 -13 0 Z"
  },
  "browline": {
    "label": "browline",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -13 -6 Q 0 -12 13 -6 L 10 6 Q 0 11 -10 6 Z M -12 -6 Q 0 -9 12 -6"
  },
  "rimless": {
    "label": "rimless",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -11 -6 Q 0 -9 11 -6 L 9 6 Q 0 9 -9 6 Z M -11 -2 H -8 M 8 -2 H 11"
  },
  "pilot_goggle": {
    "label": "pilot goggle",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -13 -8 H 13 L 11 8 H -11 Z M -9 -5 H 9 V 5 H -9 Z"
  },
  "shield_visor": {
    "label": "shield visor",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -14 -8 Q 0 -11 14 -8 L 12 6 Q 0 10 -12 6 Z M -12 -4 H 12"
  },
  "reading_halfmoon": {
    "label": "reading halfmoon",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -12 -2 H 12 Q 10 10 0 10 Q -10 10 -12 -2 Z"
  },
  "geometric_trapezoid": {
    "label": "geometric trapezoid",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -13 -7 H 13 L 8 8 H -8 Z"
  },
  "bamboo_frames": {
    "label": "bamboo frames",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -12 -6 Q 0 -10 12 -6 V 7 Q 0 10 -12 7 Z M -11 -3 H -8 M 8 -3 H 11"
  },
  "steampunk_lens": {
    "label": "steampunk lens",
    "slot": "eyewear",
    "anchor": "face",
    "style": "authored",
    "art": "M -11 0 a 11 9 0 1 0 22 0 a 11 9 0 1 0 -22 0 M -8 0 a 8 6 0 1 0 16 0 a 8 6 0 1 0 -16 0"
  },
  "teardrop_pendant": {
    "label": "teardrop pendant",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -2 Q -8 8 0 15 Q 8 8 0 -2 Z"
  },
  "diamond_stud": {
    "label": "diamond stud",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -4 L 5 1 L 0 6 L -5 1 Z"
  },
  "square_stud": {
    "label": "square stud",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M -4 -4 H 4 V 4 H -4 Z"
  },
  "triangle_stud": {
    "label": "triangle stud",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -5 L 5 5 H -5 Z"
  },
  "star_stud": {
    "label": "star stud",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -6 L 2 -2 L 6 -2 L 3 1 L 4 6 L 0 3 L -4 6 L -3 1 L -6 -2 L -2 -2 Z"
  },
  "moon_drop": {
    "label": "moon drop",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 3 -3 Q -8 0 -4 11 Q 1 17 6 8 Q -1 10 -1 4 Q -1 0 3 -3 Z"
  },
  "bar_drop": {
    "label": "bar drop",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M -2 -2 H 2 V 15 H -2 Z"
  },
  "chain_drop": {
    "label": "chain drop",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -3 q -4 3 0 6 q 4 3 0 6 q -4 3 0 6"
  },
  "double_ring": {
    "label": "double ring",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -3 a 5 5 0 1 0 0 10 a 5 5 0 1 0 0 -10 M 0 7 a 4 4 0 1 0 0 8 a 4 4 0 1 0 0 -8"
  },
  "flower_stud": {
    "label": "flower stud",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -6 Q 4 -8 4 -3 Q 10 -3 6 2 Q 9 7 3 7 Q 0 12 -3 7 Q -9 7 -6 2 Q -10 -3 -4 -3 Q -4 -8 0 -6 Z"
  },
  "shell_drop": {
    "label": "shell drop",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -3 Q -8 0 -7 8 L 0 14 L 7 8 Q 8 0 0 -3 Z M 0 0 V 11 M -4 3 L 0 11 M 4 3 L 0 11"
  },
  "feather_drop": {
    "label": "feather drop",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -2 Q 7 4 3 15 L -2 17 Q -4 6 0 -2 Z M 0 0 L 0 15"
  },
  "leaf_drop": {
    "label": "leaf drop",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -2 Q 10 3 0 17 Q -10 3 0 -2 Z M 0 0 V 15"
  },
  "ribbon_drop": {
    "label": "ribbon drop",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -2 L 6 4 L 1 8 L 5 15 L 0 12 L -5 15 L -1 8 L -6 4 Z"
  },
  "geometric_dangle": {
    "label": "geometric dangle",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M -5 -2 H 5 L 0 6 Z M 0 6 L 6 12 L 0 18 L -6 12 Z"
  },
  "bell_drop": {
    "label": "bell drop",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -3 Q -6 0 -5 8 L -7 12 H 7 L 5 8 Q 6 0 0 -3 Z M -2 15 H 2"
  },
  "key_drop": {
    "label": "key drop",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -3 a 4 4 0 1 0 0 8 a 4 4 0 1 0 0 -8 M 0 5 V 17 H 4 V 13 H 0"
  },
  "beaded_drop": {
    "label": "beaded drop",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -3 a 3 3 0 1 0 0 6 a 3 3 0 1 0 0 -6 M 0 4 a 4 4 0 1 0 0 8 a 4 4 0 1 0 0 -8"
  },
  "sunburst_stud": {
    "label": "sunburst stud",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -6 V 6 M -6 0 H 6 M -4 -4 L 4 4 M 4 -4 L -4 4 M 0 -3 a 3 3 0 1 0 0 6 a 3 3 0 1 0 0 -6"
  },
  "spiral_drop": {
    "label": "spiral drop",
    "slot": "ear",
    "anchor": "face",
    "style": "authored",
    "art": "M 0 -3 Q 8 -4 8 6 Q 8 16 -2 15 Q -10 14 -8 5 Q -6 0 0 2 Q 5 4 1 8"
  },
  "oak_pin": {
    "label": "oak pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M 0 -9 Q 7 -12 8 -5 Q 12 -3 7 2 Q 10 8 1 9 Q -8 8 -7 2 Q -12 -3 -8 -5 Q -7 -12 0 -9 Z M 0 -7 V 8"
  },
  "feather_pin": {
    "label": "feather pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -8 8 Q -9 -8 9 -10 Q 9 5 -8 8 Z M -7 7 L 7 -8 M -3 3 L -7 -2 M 1 -1 L 6 0"
  },
  "star_pin": {
    "label": "star pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M 0 -10 L 3 -3 L 10 -3 L 4 2 L 6 10 L 0 5 L -6 10 L -4 2 L -10 -3 L -3 -3 Z"
  },
  "anchor_pin": {
    "label": "anchor pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M 0 -9 a 3 3 0 1 0 0 6 a 3 3 0 1 0 0 -6 M 0 -3 V 8 M -8 1 Q -8 9 0 9 Q 8 9 8 1 M -10 4 L -8 1 L -5 4 M 5 4 L 8 1 L 10 4"
  },
  "book_pin": {
    "label": "book pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -9 -7 Q -4 -9 0 -5 Q 4 -9 9 -7 V 7 Q 4 5 0 9 Q -4 5 -9 7 Z M 0 -5 V 9"
  },
  "hourglass_pin": {
    "label": "hourglass pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -7 -9 H 7 L 2 -2 L 2 2 L 7 9 H -7 L -2 2 V -2 Z M -5 7 H 5"
  },
  "mountain_pin": {
    "label": "mountain pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -10 8 L -3 -8 L 2 1 L 6 -5 L 10 8 Z M -6 -1 L -3 -8 L 0 -1"
  },
  "wave_pin": {
    "label": "wave pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -10 4 Q -3 -12 4 -3 Q 6 1 10 -1 Q 7 8 0 7 Q -6 2 -10 4 Z"
  },
  "planet_pin": {
    "label": "planet pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M 0 -7 a 7 7 0 1 0 0 14 a 7 7 0 1 0 0 -14 M -10 5 Q -15 -1 0 -5 Q 15 -9 10 -3 Q 5 3 -10 5"
  },
  "comet_pin": {
    "label": "comet pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M 6 -8 a 5 5 0 1 0 0 10 a 5 5 0 1 0 0 -10 M 2 -1 L -10 8 M 0 -5 L -10 2 M 4 1 L -5 10"
  },
  "lantern_pin": {
    "label": "lantern pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -5 -6 H 5 L 8 5 L 5 9 H -5 L -8 5 Z M -4 -7 Q 0 -13 4 -7 M -3 -3 H 3 V 5 H -3 Z"
  },
  "gear_pin": {
    "label": "gear pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -2 -10 H 2 L 3 -7 L 6 -8 L 9 -5 L 7 -2 L 10 0 L 8 4 L 5 4 L 4 9 H 0 L -2 6 L -6 8 L -9 4 L -7 1 L -10 -2 L -8 -6 L -4 -6 Z M 0 -3 a 3 3 0 1 0 0 6 a 3 3 0 1 0 0 -6"
  },
  "quill_pin": {
    "label": "quill pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -9 9 L 8 -9 M -7 6 Q -10 -6 8 -9 Q 9 3 -7 6 Z M -1 -1 L 5 -2"
  },
  "lyre_pin": {
    "label": "lyre pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -6 -9 Q -10 0 -5 6 Q 0 12 5 6 Q 10 0 6 -9 M -6 -5 H 6 M -3 -5 V 6 M 0 -5 V 8 M 3 -5 V 6"
  },
  "moon_pin": {
    "label": "moon pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M 5 -9 Q -12 -8 -9 4 Q -5 14 7 7 Q -3 7 -3 -1 Q -3 -6 5 -9 Z"
  },
  "sun_pin": {
    "label": "sun pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M 0 -6 a 6 6 0 1 0 0 12 a 6 6 0 1 0 0 -12 M 0 -11 V -7 M 0 7 V 11 M -11 0 H -7 M 7 0 H 11 M -8 -8 L -5 -5 M 5 5 L 8 8 M -8 8 L -5 5 M 5 -5 L 8 -8"
  },
  "butterfly_pin": {
    "label": "butterfly pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M 0 1 Q -13 -13 -10 1 Q -9 10 0 4 Q 9 10 10 1 Q 13 -13 0 1 Z M 0 -5 V 7"
  },
  "bee_pin": {
    "label": "bee pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M 0 -4 Q -12 -10 -9 1 Q -5 5 0 0 Q 5 5 9 1 Q 12 -10 0 -4 Z M -4 -1 Q -8 8 0 10 Q 8 8 4 -1 Z M -4 3 H 4 M -3 6 H 3"
  },
  "key_pin": {
    "label": "key pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -5 -9 a 5 5 0 1 0 0 10 a 5 5 0 1 0 0 -10 M -1 -1 L 9 9 L 6 11 L 3 8 L 5 6"
  },
  "camera_pin": {
    "label": "camera pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -10 -5 H -5 L -3 -9 H 3 L 5 -5 H 10 V 8 H -10 Z M 0 -3 a 5 5 0 1 0 0 10 a 5 5 0 1 0 0 -10"
  },
  "music_note_pin": {
    "label": "music note pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -3 6 V -8 L 8 -10 V 3 M -3 -8 L 8 -10 V -6 L -3 -4 M -3 6 q -6 -4 -7 1 q 1 5 7 -1 M 8 3 q -6 -4 -7 1 q 1 5 7 -1"
  },
  "lotus_pin": {
    "label": "lotus pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M 0 8 Q -12 8 -10 -3 Q -4 -2 0 8 Q -5 -3 0 -10 Q 5 -3 0 8 Q 4 -2 10 -3 Q 12 8 0 8 Z"
  },
  "snowflake_pin": {
    "label": "snowflake pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M 0 -10 V 10 M -9 -5 L 9 5 M -9 5 L 9 -5 M -3 -7 L 0 -4 L 3 -7 M -3 7 L 0 4 L 3 7"
  },
  "shield_pin": {
    "label": "shield pin",
    "slot": "chest_pin",
    "anchor": "torso",
    "style": "authored",
    "art": "M -8 -8 H 8 V 1 Q 7 7 0 11 Q -7 7 -8 1 Z M 0 -6 V 6 M -5 -1 H 5"
  },
  "bow_tie": {
    "label": "bow tie",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -4 -3 L -18 -8 V 8 L -4 3 Z M 4 -3 L 18 -8 V 8 L 4 3 Z M -4 -4 H 4 V 4 H -4 Z"
  },
  "narrow_tie": {
    "label": "narrow tie",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -4 -3 H 4 L 6 5 L 2 9 L 5 29 L 0 35 L -5 29 L -2 9 L -6 5 Z"
  },
  "ascot": {
    "label": "ascot",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -16 -4 Q 0 4 16 -4 L 10 7 L 13 25 L 0 31 L -13 25 L -10 7 Z M -9 8 L 9 24"
  },
  "silk_square": {
    "label": "silk square",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -17 -5 Q 0 5 17 -5 L 14 8 L 0 25 L -14 8 Z M -11 8 L 0 18 L 11 8"
  },
  "long_scarf": {
    "label": "long scarf",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -18 -5 Q 0 5 18 -5 L 15 9 L 5 10 L 15 43 L 2 39 L -1 10 L -15 9 Z"
  },
  "knotted_scarf": {
    "label": "knotted scarf",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -16 -4 Q 0 5 16 -4 L 13 9 L 4 12 L 14 23 L 4 32 L -4 18 L -12 28 L -17 17 L -6 11 L -13 9 Z"
  },
  "lace_collar": {
    "label": "lace collar",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -19 -6 Q 0 10 19 -6 L 18 8 Q 13 18 7 11 Q 0 20 -7 11 Q -13 18 -18 8 Z"
  },
  "medallion_chain": {
    "label": "medallion chain",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -16 -6 Q -12 13 0 20 Q 12 13 16 -6 M 0 19 a 6 6 0 1 0 0 12 a 6 6 0 1 0 0 -12"
  },
  "bead_necklace": {
    "label": "bead necklace",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -17 -5 Q -15 13 0 19 Q 15 13 17 -5 M -13 7 a 3 3 0 1 0 0 6 a 3 3 0 1 0 0 -6 M 0 16 a 3 3 0 1 0 0 6 a 3 3 0 1 0 0 -6 M 13 7 a 3 3 0 1 0 0 6 a 3 3 0 1 0 0 -6"
  },
  "pendant_leaf": {
    "label": "pendant leaf",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -16 -5 Q -10 18 0 20 Q 10 18 16 -5 M 0 20 Q 12 26 0 39 Q -12 26 0 20 Z"
  },
  "ribbon_choker": {
    "label": "ribbon choker",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -15 -5 Q 0 0 15 -5 V 1 Q 0 7 -15 1 Z M -3 1 L -10 13 L 0 7 L 10 13 L 3 1"
  },
  "tassel_necklace": {
    "label": "tassel necklace",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -17 -5 Q -10 13 0 17 Q 10 13 17 -5 M 0 17 V 29 M -5 29 H 5 M -4 29 L -7 39 M 0 29 V 40 M 4 29 L 7 39"
  },
  "loop_scarf": {
    "label": "loop scarf",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -17 -5 Q 0 3 17 -5 L 16 9 Q 0 17 -16 9 Z M -13 10 Q 0 24 13 10 L 10 21 Q 0 29 -10 21 Z"
  },
  "cravat": {
    "label": "cravat",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -15 -5 Q 0 2 15 -5 L 11 9 L 8 28 H -8 L -11 9 Z M -10 9 L 10 18 M -8 15 L 8 24"
  },
  "sailor_knot": {
    "label": "sailor knot",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -18 -6 L -4 7 H 4 L 18 -6 L 10 13 L 5 12 L 11 32 L 0 24 L -11 32 L -5 12 L -10 13 Z"
  },
  "neck_brooch": {
    "label": "neck brooch",
    "slot": "neckwear",
    "anchor": "torso",
    "style": "authored",
    "art": "M -17 -5 Q 0 5 17 -5 L 14 7 Q 0 13 -14 7 Z M 0 3 L 7 10 L 0 17 L -7 10 Z"
  },
  "round_buckle": {
    "label": "round buckle",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -27 -5 H 27 V 5 H -27 Z M 0 -9 a 9 9 0 1 0 0 18 a 9 9 0 1 0 0 -18 M 0 -5 H 5 V 5 H 0"
  },
  "oval_buckle": {
    "label": "oval buckle",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 -4 H 28 V 4 H -28 Z M -12 0 Q -12 -8 0 -8 Q 12 -8 12 0 Q 12 8 0 8 Q -12 8 -12 0 Z"
  },
  "double_buckle": {
    "label": "double buckle",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 -5 H 28 V 5 H -28 Z M -14 -8 H -2 V 8 H -14 Z M 2 -8 H 14 V 8 H 2 Z"
  },
  "woven_sash": {
    "label": "woven sash",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -27 -7 Q 0 0 27 -7 V 7 Q 0 14 -27 7 Z M -23 -4 L -14 8 M -9 -2 L 0 11 M 5 -2 L 14 8"
  },
  "wrap_sash": {
    "label": "wrap sash",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 -6 H 28 V 6 H -28 Z M 5 -6 L 14 1 L 9 8 L 18 22 L 8 17 L 2 7 L -5 15 L -9 6 Z"
  },
  "cord_belt": {
    "label": "cord belt",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 -2 Q 0 3 28 -2 M -28 2 Q 0 7 28 2 M -4 3 Q -10 11 0 12 Q 10 11 4 3 M 0 12 L -6 23 M 0 12 L 6 23"
  },
  "chain_belt": {
    "label": "chain belt",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 0 Q -21 -7 -14 0 Q -7 7 0 0 Q 7 -7 14 0 Q 21 7 28 0 M -28 4 Q -21 11 -14 4 Q -7 -3 0 4 Q 7 11 14 4 Q 21 -3 28 4"
  },
  "tool_loop_belt": {
    "label": "tool loop belt",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 -5 H 28 V 5 H -28 Z M -24 5 V 17 H -14 V 5 M 14 5 V 17 H 24 V 5 M -6 -7 H 6 V 7 H -6 Z"
  },
  "pouch_belt": {
    "label": "pouch belt",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 -5 H 28 V 5 H -28 Z M -24 4 H -9 V 20 Q -16 25 -24 20 Z M 10 4 H 24 V 18 H 10 Z"
  },
  "ceremonial_belt": {
    "label": "ceremonial belt",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 -6 H 28 V 6 H -28 Z M 0 -10 L 10 0 L 0 10 L -10 0 Z M -21 -4 L -16 0 L -21 4 M 21 -4 L 16 0 L 21 4"
  },
  "laced_corset_belt": {
    "label": "laced corset belt",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -26 -10 Q 0 -5 26 -10 V 11 Q 0 5 -26 11 Z M -9 -6 L 9 6 M 9 -6 L -9 6 M -9 -1 L 9 11 M 9 -1 L -9 11"
  },
  "braided_belt": {
    "label": "braided belt",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 -5 H 28 V 5 H -28 Z M -26 -4 L -18 4 L -10 -4 L -2 4 L 6 -4 L 14 4 L 22 -4 L 28 2"
  },
  "asymmetric_clasp": {
    "label": "asymmetric clasp",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 -5 H 28 V 5 H -28 Z M 8 -9 L 21 -5 V 5 L 8 9 L 1 0 Z"
  },
  "plate_belt": {
    "label": "plate belt",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 -6 H 28 V 6 H -28 Z M -12 -8 H 12 L 16 0 L 12 8 H -12 L -16 0 Z M -8 -4 H 8 V 4 H -8 Z"
  },
  "ribbon_waist": {
    "label": "ribbon waist",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 -4 H 28 V 4 H -28 Z M -3 0 L -18 -9 V 9 L -3 3 Z M 3 0 L 18 -9 V 9 L 3 3 Z M -3 3 L -11 18 M 3 3 L 11 18"
  },
  "segmented_belt": {
    "label": "segmented belt",
    "slot": "waist",
    "anchor": "torso",
    "style": "authored",
    "art": "M -28 -5 H 28 V 5 H -28 Z M -23 -5 V 5 M -15 -5 V 5 M -7 -5 V 5 M 7 -5 V 5 M 15 -5 V 5 M 23 -5 V 5 M -7 -8 H 7 V 8 H -7 Z"
  }
});
export const ASSET_SCHEMA=1;
function asset(kind,id){
  if(typeof id!=='string'||!own(data,kind)||!own(data[kind],id))throw Error('unknown '+kind+' asset: '+String(id));
  return data[kind][id];
}
function buildCatalog(){
  return Object.entries(data).flatMap(([kind,entries])=>Object.entries(entries).map(([id,spec])=>({
    id,kind,label:spec.label,category:spec.category||spec.anchor||spec.slot||'acting',
    slot:spec.slot||kind,skeleton:'biped',license:'MIT',provenance:'Aether authored SVG or acting profile on existing MIT rig',
    variationLimits:'Fixed reviewed geometry; palette and validated base morphology only',
    digest:sha256(canonical({kind,id,spec})),status:'candidate'
  })));
}
const catalogue=buildCatalog(),catalogueByKey=new Map(catalogue.map(x=>[x.kind+':'+x.id,x]));
export function catalog(){return cleanData(catalogue);}
function ref(kind,id){asset(kind,id);return catalogueByKey.get(kind+':'+id);}
function checkRef(kind,r){if(r===null)return null;if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).sort().join(',')!=='digest,id')throw Error('invalid '+kind+' reference');const a=ref(kind,r.id);if(r.digest!==a.digest)throw Error('asset digest mismatch: '+r.id);return a.id;}
export function selectAssets({hair=null,clothing=null,face=null,accessories=[],expression=null}={}){
  const rr=(k,id)=>id===null?null:(({id,digest})=>({id,digest}))(ref(k,id));
  return validateSelection({schemaVersion:1,hair:rr('hair',hair),clothing:rr('clothing',clothing),face:rr('face',face),accessories:accessories.map(id=>rr('accessory',id)),expression:rr('expression',expression)});
}
export function validateSelection(input){
  const s=cleanData(input);
  if(!s||typeof s!=='object'||Array.isArray(s)||Object.keys(s).sort().join(',')!=='accessories,clothing,expression,face,hair,schemaVersion'||s.schemaVersion!==1||!Array.isArray(s.accessories)||s.accessories.length>4)throw Error('invalid B7.2 selection');
  for(const k of ['hair','clothing','face','expression'])checkRef(k,s[k]);
  const slots=new Set();
  for(const r of s.accessories){const id=checkRef('accessory',r);if(id===null)throw Error('null accessory');const slot=asset('accessory',id).slot;if(slots.has(slot))throw Error('accessory slot conflict: '+slot);slots.add(slot);}
  s.accessories.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);return s;
}
function makeHair(spec,d){
  const w=d.morphology.faceShape.halfWidth??50,h=d.morphology.faceShape.crownHeight??56;
  return (p,c)=>{
    const fill=hairColor(c),highlight=shine(c);
    let extra=spec.bun?path(spec.bun,fill)+stroke('M -23 -77 Q 0 -89 23 -77',highlight,2.1):'';
    if(spec.coils)for(const x of [-39,39])extra+=ellipse(x,-61,24,23,fill)+stroke('M '+(x-12)+' -61 q 12 -17 24 0 q -10 12 -18 3',highlight,2);
    if(spec.braid){extra+=path('M 42 -16 Q 62 -7 66 13 L 74 75 L 66 91 L 56 77 L 51 26 Z',fill);for(let y=5;y<=68;y+=12)extra+=stroke('M 57 '+y+' l 11 8 M 67 '+(y+2)+' l -8 10',highlight,2);extra+=path('M 56 74 L 72 74 L 72 79 L 56 79 Z',accent(c));}
    return '<g id="'+p+'-hair-front"><g transform="scale('+(w/50).toFixed(4)+' '+(h/56).toFixed(4)+')">'+(extra?'<g id="'+p+'-hair-bun">'+extra+'</g>':'')+path(spec.shape,fill)+spec.detail.map(x=>stroke(x,highlight,2.3)).join('')+'</g></g>';
  };
}
function collar(spec,c){
  const l=ink(c),s=shadow(c),a=accent(c),k=skin(c),t=topColor(c);
  const shapes={
    stand:path('M -15 -108 Q 0 -99 15 -108 L 18 -94 L 0 -90 L -18 -94 Z',s)+stroke('M 0 -99 V -89',l),
    sailor:path('M -32 -96 L -12 -104 L 0 -84 L 12 -104 L 32 -96 L 18 -72 L 0 -80 L -18 -72 Z',s)+stroke('M -27 -94 L -16 -78 L 0 -85 L 16 -78 L 27 -94',a,1.8),
    wrap:path('M -15 -103 L 14 -103 L 4 -84 Z',k)+stroke('M -16 -103 L 18 -74 M 14 -103 L -5 -90',s,3),
    round:path('M -13 -103 Q 0 -84 13 -103 Z',k)+stroke('M -15 -103 Q 0 -80 15 -103',s,3),
    square:path('M -14 -104 H 14 V -88 H -14 Z',k)+stroke('M -16 -104 V -86 H 16 V -104',s,2.4),
    v:path('M -14 -104 L 14 -104 L 0 -78 Z',k)+stroke('M -15 -103 L 0 -76 L 15 -103',s,3),
    lapel:path('M -18 -103 L -4 -84 L -13 -67 L -27 -88 Z M 18 -103 L 4 -84 L 13 -67 L 27 -88 Z',s)+stroke('M -18 -103 L -4 -84 L -13 -67 M 18 -103 L 4 -84 L 13 -67',l)
  };
  return shapes[spec.neck];
}
function decoration(spec,c){
  const l=ink(c),s=shadow(c),a=accent(c),t=topColor(c);let o='';
  const seam=d=>stroke(d,l,1.1), trim=d=>stroke(d,a,1.9);
  switch(spec.decor){
    case 'utility': o=seam('M 0 -89 V 24 M -26 -62 H -8 V -44 H -26 Z M 8 -62 H 26 V -44 H 8 Z M -28 -20 H -7 V 2 H -28 M 7 -20 H 28 V 2 H 7')+trim('M -26 -58 H -8 M 8 -58 H 26');break;
    case 'sailor':o=trim('M -23 -28 H 23 M -24 -20 H 24 M -25 -12 H 25')+path('M -5 -82 L 5 -82 L 0 -52 Z',a);break;
    case 'wrap':o=stroke('M -18 -91 L 23 -11 L 17 30',s,3)+trim('M -26 -12 Q 0 -4 26 -12')+path('M 19 -13 l 9 5 -10 6 Z',a);break;
    case 'quilt':for(let y=-72;y<=12;y+=18)o+=seam('M -26 '+y+' L 26 '+(y+12)+' M 26 '+y+' L -26 '+(y+12));o+=stroke('M 0 -88 V 23',s,3);break;
    case 'bib':o=path('M -16 -70 H 16 L 26 -18 V 19 H -26 V -18 Z',s)+stroke('M -17 -70 L -23 -96 M 17 -70 L 23 -96',s,6)+seam('M -12 -54 H 12 V -39 H -12 Z')+ellipse(-16,-69,2.5,2.5,a)+ellipse(16,-69,2.5,2.5,a);break;
    case 'panels':o=trim('M -12 -84 L -22 14 M 12 -84 L 22 14 M -24 -14 H 24')+seam('M 0 -84 V 15');break;
    case 'knit':o=stroke('M -3 -77 V 27 M 3 -77 V 27',s,2);for(let x=-25;x<=25;x+=10)o+=seam('M '+x+' 16 v 10');for(let y=-57;y<=13;y+=14)o+=ellipse(0,y,2,2,a);break;
    case 'double':o=seam('M -9 -66 L -9 38 M 12 -68 V 38 M -27 -18 H -13 M 13 -18 H 27');for(const x of [-8,12])for(const y of [-54,-34,-14,6])o+=ellipse(x,y,2.3,2.3,a);break;
  }
  if(spec.art)o+=stroke(spec.art,a,1.8);
  return o;
}
function garment(spec,kit){
  const old=kit.outfits[spec.base];if(!old)throw Error('missing outfit base '+spec.base);
  const w=spec.waist,h=spec.hem;
  const edge=spec.cut==='straight'?' H '+(w+2):spec.cut==='pointed'?' L 0 '+(h+10)+' L '+(w+2)+' '+h:spec.cut==='split'?' H -5 L 0 '+(h-10)+' L 5 '+h+' H '+(w+2):spec.cut==='asymmetric'?' L '+(w+2)+' '+(h-9)+' L '+(w+2)+' '+h:spec.cut==='gathered'?' Q 0 '+(h-4)+' '+(w+2)+' '+h:' Q 0 '+(h+5)+' '+(w+2)+' '+h;
  const outline='M -'+(w+2)+' '+h+edge+' L '+w+' -38 Q 29 -70 35 -88 Q 30 -98 17 -102 Q 0 -109 -17 -102 Q -30 -98 -35 -88 Q -29 -70 -'+w+' -38 Z';
  const sides=[-1,1].map(g=>'M '+g*35+' -88 L '+g*29+' -70 L '+g*w+' -38 L '+g*(w+2)+' '+h+' L '+g*(w-3)+' '+h+' L '+g*(w-5)+' -38 L '+g*24+' -70 L '+g*30+' -88 Z').join(' ');
  return {...old,top:()=>outline,sideShading:sides,sideShadingOpacity:.22,collar:(p,c)=>collar(spec,c),accessories:(p,c)=>'<g id="'+p+'-accessories">'+decoration(spec,c)+'</g>',shoulderAccessories:()=>'',longSleeves:spec.sleeve>=.95,sleeveLength:spec.sleeve,sleeveFlare:spec.flare,sleeveHemWidth:1.3,sleeveCornerRadius:4,skirt:spec.skirt||null};
}
function facial(spec,d,c){
  const w=d.morphology.faceShape.halfWidth??50,y=d.morphology.features.eyeY??2,x=d.morphology.features.eyeSpacing??20,m=d.morphology.features.mouthY??30,l=skinShade(c);
  if(spec.style==='freckles')return [-1,1].map(g=>[0,1,2,3].map(i=>ellipse(g*(x+3+i*2.7),y+11+(i%2)*3,1.05,1,l)).join('')).join('');
  if(spec.style==='scar')return stroke('M '+(w*.61)+' '+(y+13)+' l -5 9 l 1 4',l,1.6);
  if(spec.style==='dimples')return [-1,1].map(g=>stroke('M '+g*18+' '+(m+1)+' q '+g*3+' 2 0 5',l,1.6)).join('');
  return [-1,1].map(g=>stroke('M '+g*13+' '+(m-12)+' q '+g*9+' 5 '+g*7+' 14',l,1.2)).join('');
}
function accessory(spec,d,c){
  const x=d.morphology.features.eyeSpacing??20,y=d.morphology.features.eyeY??2,w=d.morphology.faceShape.halfWidth??50,l=ink(c),a=accent(c),s=shadow(c);
  if(spec.style==='authored'){
    const group=(dx,dy,scale=1,body=stroke(spec.art,a,1.9))=>'<g transform="translate('+dx+' '+dy+') scale('+scale+')">'+body+'</g>';
    if(spec.slot==='eyewear'){const scale=Math.min(1,(x-4)/14);return [-1,1].map(sign=>group(sign*x,y,scale,stroke(spec.art,l,2))).join('')+stroke('M '+(-x+12*scale)+' '+y+' Q 0 '+(y-5)+' '+(x-12*scale)+' '+y,l,1.5);}
    if(spec.slot==='ear')return [-1,1].map(sign=>group(sign*(w-1),y+17,.72,stroke(spec.art,a,2.1))).join('');
    if(spec.slot==='chest_pin')return group(-20,-66,.8,stroke(spec.art,a,2));
    if(spec.slot==='neckwear')return group(0,-95,1,stroke(spec.art,a,2.4));
    if(spec.slot==='waist')return group(0,-4,1,stroke(spec.art,a,2.6));
    throw Error('unsupported authored slot');
  }
  if(spec.style==='navigator'||spec.style==='half_rim'){
    const r=Math.min(13,x-4),g=spec.style==='navigator'?'M -'+r+' -7 Q 0 -12 '+r+' -7 L '+(r-2)+' 7 Q 0 12 -'+(r-2)+' 7 Z':'M -'+r+' -5 Q 0 -10 '+r+' -5 M -'+r+' -5 v 6 M '+r+' -5 v 6';
    return [-1,1].map(sign=>'<g transform="translate('+sign*x+' '+y+')">'+stroke(g,l,2.1)+'</g>').join('')+stroke('M '+(-x+r)+' '+(y-3)+' Q 0 '+(y-7)+' '+(x-r)+' '+(y-3),l,1.7)+stroke('M '+(-x-r)+' '+(y-3)+' L '+(-w)+' '+(y-5)+' M '+(x+r)+' '+(y-3)+' L '+w+' '+(y-5),l,1.5);
  }
  if(spec.style==='studs')return [-1,1].map(g=>ellipse(g*(w-1),y+20,3.2,3.2,'#efe8d8')+ellipse(g*(w-2),y+19,1,1,'#ffffff')).join('');
  if(spec.style==='hoops')return [-1,1].map(g=>stroke('M '+g*(w-2)+' '+(y+15)+' q '+g*12+' 13 '+g*2+' 19 q '+g*-9+' -2 0 -12','#c9a35a',2.7)).join('');
  if(spec.style==='leaf')return path('M -24 -72 Q -7 -78 -13 -61 Q -24 -54 -24 -72 Z',a)+stroke('M -24 -57 L -14 -71',l,1.2);
  if(spec.style==='compass')return ellipse(20,-68,7,7,a)+ellipse(20,-68,5.6,5.6,s)+path('M 20 -73 L 23 -66 L 20 -68 L 17 -63 Z','#f2e7d0');
  if(spec.style==='scarf')return path('M -15 -99 Q 0 -91 15 -99 L 19 -87 Q 0 -78 -19 -87 Z',a)+path('M 4 -87 L 13 -84 L 18 -60 L 7 -64 Z',a)+stroke('M 8 -83 L 12 -65',s,1.4);
  return path('M -28 -8 H 28 V 0 H -28 Z',s)+path('M -6 -10 H 6 V 2 H -6 Z',a)+path('M -3 -7 H 3 V -1 H -3 Z',s);
}
export function createVisualAdapter(foundry,runtime,baseAdapter=createRuntimeAdapter(foundry,runtime)){
  const registered=new Map();
  function prepare(definition,selection){
    const d=foundry.validate(definition),s=validateSelection(selection);
    if(d.family!=='human')throw Error('B7.2 assets support biped humans only');
    const slots=new Set(s.accessories.map(r=>asset('accessory',r.id).slot));
    if((slots.has('eyewear')&&d.morphology.faceDetail==='roundGlasses')||(s.face&&d.morphology.faceDetail==='wrinkles')||(s.hair&&d.wardrobe.accessories.some(a=>a.slot==='head_wear')))throw Error('existing rig asset slot conflict');
    const base=baseAdapter.prepare(d);
    const identity=sha256(canonical({base:d.visualFingerprint,hair:s.hair,face:s.face}));
    const registryId=d.characterId+'_v72_'+sha256(canonical({base:base.registryId,appearance:s.hair,face:s.face,clothing:s.clothing,accessories:s.accessories}));
    const signature=canonical({definition:d,hair:s.hair,face:s.face,clothing:s.clothing,accessories:s.accessories});
    if(registered.has(registryId)){if(registered.get(registryId)!==signature)throw Error('registration conflict');}
    else{
      if(own(runtime.list().people,registryId))throw Error('occupied visual registry ID');
      runtime.registerCharacter({id:registryId,base:base.registryId,define:(b,kit)=>{
        const patch={...b};
        if(s.clothing){const g=garment(asset('clothing',s.clothing.id),kit);Object.assign(patch,g,{colors:{...b.colors,...d.wardrobe.colors}});if(d.wardrobe.shoes==='closed')patch.shoes=kit.closedShoes();}
        if(s.hair){const spec=asset('hair',s.hair.id);patch.hair=makeHair(spec,d);patch.backHair=spec.back;patch.backSkullColor='hair';}
        const faceParts=s.accessories.filter(r=>asset('accessory',r.id).anchor==='face');
        if(s.face||faceParts.length){patch.faceExtras=(p,c,n)=>(b.faceExtras?b.faceExtras(p,c,n):'')+(s.face?facial(asset('face',s.face.id),d,c):'')+faceParts.map(r=>accessory(asset('accessory',r.id),d,c)).join('');}
        const torsoParts=s.accessories.filter(r=>asset('accessory',r.id).anchor==='torso');
        if(torsoParts.length){const prior=patch.accessories;patch.accessories=(p,c,n)=>'<g id="'+p+'-accessories">'+(prior?prior(p,c,n).replace(new RegExp(' id="'+p+'-(?:accessories|phuKien)"','g'),''):'')+torsoParts.map(r=>accessory(asset('accessory',r.id),d,c)).join('')+'</g>';}
        return patch;
      }});
      registered.set(registryId,signature);
    }
    return {definition:d,selection:s,registryId,visualFingerprint:identity,baseFingerprint:d.visualFingerprint,wear:base.wear};
  }
  function create(host,definition,selection){const p=prepare(definition,selection);return {...runtime.createCharacter(host,{id:p.registryId,config:null,wear:p.wear}),...p};}
  return Object.freeze({prepare,create});
}
export function expressionTrack(actor,id){
  const {target}=asset('expression',id);
  if(!actor?.rig?.state||typeof actor.rig.reset!=='function')throw Error('actor rig required');
  actor.rig.reset();const state=actor.rig.state,initial=Object.fromEntries(Object.keys(target).map(k=>[k,state[k]]));
  if(Object.values(initial).some(v=>typeof v!=='number'||!Number.isFinite(v)))throw Error('unsupported expression state');
  return Object.freeze({seek(f){if(typeof f!=='number'||!Number.isFinite(f)||f<0||f>1)throw Error('invalid expression progress');const x=Math.min(f*3,1,(1-f)*3),mix=x*x*(3-2*x);for(const [k,v] of Object.entries(target))state[k]=initial[k]+(v-initial[k])*mix;actor.rig.render();return Object.fromEntries(Object.keys(target).map(k=>[k,state[k]]));}});
}

export function expressionTarget(id){return cleanData(asset('expression',id).target);}
