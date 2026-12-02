// Native set3d composition adapter: no replacement camera, actor or lighting engine.
import {getEnvironment,getEnvironmentProp,validateEnvironmentSelection,environmentCamera} from './b9-catalog.mjs';
const R9=(()=>{
const rect=(x,y,w,h,f,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'"/>';
const line=(x,y,x2,y2,f,w=2)=>'<path d="M '+x+' '+y+' L '+x2+' '+y2+'" fill="none" stroke="'+f+'" stroke-width="'+w+'" stroke-linecap="round"/>';
const circle=(x,y,r,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>';
const path=(d,f)=>'<path d="'+d+'" fill="'+f+'"/>';
function propSvg(id){
 const p=getEnvironmentProp(id),[c,d,a]=p.palette,w=p.w,h=p.h;
 // Normalized art is mapped into a tight local world-size viewBox; every base reaches y=h.
 let g='';
 const R=(x,y,W,H,f,r=0)=>rect(x,y,W,H,f,r),L=(x,y,X,Y,f=d,n=2)=>line(x,y,X,Y,f,n);
 switch(p.kind){
 case 'bench':
   g=R(5,13,90,43,c,4)+R(7,58,86,9,a,2)+R(8,66,8,34,d)+R(84,66,8,34,d);
   for(let y=21;y<=45;y+=12)g+=L(9,y,91,y,d,2);
   g+=R(4,49,92,9,d,3)+R(5,46,90,8,a,2);break;
 case 'desk':
   g=R(4,17,92,10,a,3)+R(8,27,84,38,c,2)+R(9,65,8,35,d)+R(82,65,8,35,d);
   for(const x of [13,53])g+=R(x,31,34,28,d,2)+R(x+2,33,30,24,c,2)+L(x+12,45,x+22,45,a,3);break;
 case 'shelf':
   g=R(3,0,94,100,d,3)+R(8,4,84,92,c);
   for(let y=5;y<80;y+=24){for(let i=0;i<9;i++){let H=11+((i*7+y)%10);g+=R(11+i*8,y+20-H,5,H,[a,'#7d8f81','#8f5557','#b8a8a0'][i%4],1);}g+=R(7,Math.min(y+20,96),86,4,d);}g+=R(4,96,92,4,a);break;
 case 'kiosk':
   g=R(10,15,80,85,d,3)+R(15,28,70,65,c)+R(21,37,58,36,'#e1d8bd')+R(13,73,74,8,a);
   for(let i=0;i<6;i++)g+=R(24+i*9,45-(i%2)*3,7,23,i%2?d:'#f1e7d4');
   g+=path('M 3 12 H 97 L 87 28 H 13 Z',a);
   for(let i=0;i<5;i++)g+=path('M '+(7+i*19)+' 12 h 9 l -2 16 h -7 Z',c);break;
 case 'counter':
   g=R(5,25,90,75,d,4)+R(9,30,82,66,c)+R(0,20,100,10,a,3)+R(13,2,74,18,'#d7e5df',3);
   for(const x of [22,42,62,82])g+=path('M '+(x-8)+' 16 q 8 -20 16 0 Z','#cc935b');
   for(let x=14;x<90;x+=15)g+=L(x,36,x,93,d,1);break;
 case 'planter':
   g=R(10,57,80,43,a,4)+R(4,53,92,12,d,3)+R(20,66,60,25,c,2);
   for(let i=0;i<9;i++){let x=10+i*10,y=20+(i*13)%26;g+=L(50,56,x,y,d,3)+path('M '+x+' '+y+' q -13 -14 -7 -18 q 18 2 7 18 Z',i%2?c:'#8eac79');}break;
 case 'lab':
   g=R(5,23,90,8,a,2)+R(9,31,82,37,c,2)+R(10,68,8,32,d)+R(82,68,8,32,d)+R(13,37,32,26,d,2)+R(53,37,32,26,d,2);
   for(let x=18;x<80;x+=17)g+=R(x,2,11,21,iColor(x),2)+R(x+2,8,7,13,a,1);
   g+=L(8,70,92,70,d,4);break;
 case 'rack':
   g=R(5,0,90,100,d,2)+R(10,3,80,89,c);
   for(let y=9;y<80;y+=17)for(let x=16;x<88;x+=16)g+=circle(x,y,1.3,d);
   for(let i=0;i<5;i++){const x=17+i*16;g+=L(x,17,x+5,57,a,4)+circle(x+5,59,5,d)+R(x-4,10,9,13,d,2);}
   g+=R(9,74,82,9,a)+R(9,92,82,8,d);break;
 case 'column':
   g=R(10,0,80,8,a)+R(18,8,64,7,d)+R(23,15,54,76,c)+R(15,91,70,5,d)+R(6,96,88,4,a);
   for(let x=30;x<76;x+=9)g+=L(x,16,x,90,d,2);break;
 case 'console':
   g=path('M 18 30 L 82 30 L 96 100 H 4 Z',d)+path('M 11 0 H 89 L 96 31 H 4 Z',c)+R(16,6,68,17,d,4);
   g+=path('M 21 19 L 32 12 L 46 16 L 59 9 L 77 17 L 77 19 Z',a);
   for(let i=0;i<5;i++)g+=R(17+i*14,40,9,5,a,2);
   g+=R(28,57,44,32,c,6)+R(39,65,22,17,d,3);break;
 case 'lantern':
   g=R(36,38,28,56,d,3)+R(12,93,76,7,d,2)+path('M 13 0 H 87 L 76 41 H 24 Z',c)+path('M 24 6 H 76 L 68 35 H 32 Z',a);
   g+=L(36,7,42,34,d,4)+L(64,7,58,34,d,4);break;
 case 'chest':
   g=R(4,15,92,85,d,5)+R(8,25,84,68,c,3)+R(2,0,96,30,a,5);
   for(const x of [12,54])g+=R(x,39,34,42,d,3)+R(x+4,43,26,34,c,2);
   g+=R(44,23,12,17,d,2)+circle(50,34,2,a);break;
 default:throw Error('unknown prop drawing');
 }
 function iColor(x){return x%2?d:'#ccd9d6'}
 // Inner normalized geometry only. Public data never enters markup unvalidated.
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="100%" height="100%" role="img" aria-label="'+p.label+'"><g transform="scale('+(w/100)+' '+(h/100)+')">'+g+'</g></svg>';
}
function floorPaint(s){
 const c=s.floor;
 if(s.pattern==='wood')return 'background:repeating-linear-gradient(90deg,transparent 0 84px,#66574633 85px 87px),repeating-linear-gradient(0deg,transparent 0 175px,#66574633 176px 178px),'+c;
 if(s.pattern==='paving')return 'background:repeating-linear-gradient(90deg,transparent 0 105px,#53625944 106px 109px),repeating-linear-gradient(0deg,transparent 0 70px,#53625944 71px 74px),'+c;
 if(s.pattern==='grid')return 'background:repeating-linear-gradient(90deg,transparent 0 115px,#364b5c55 116px 119px),repeating-linear-gradient(0deg,transparent 0 115px,#364b5c55 116px 119px),'+c;
 return 'background:repeating-linear-gradient(90deg,transparent 0 95px,#6a6b6944 96px 98px),repeating-linear-gradient(0deg,transparent 0 95px,#6a6b6944 96px 98px),'+c;
}
function panelPaint(p){
 const ellipse=(x,y,rx,ry,fill)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'"/>';
 let g=rect(0,0,100,100,p.color,1);
 switch(p.motif){
 case 'window':g+=rect(3,3,94,94,'#e4ded0')+rect(7,7,86,86,'#9bbdc5')+path('M 7 67 Q 27 47 45 67 Q 67 34 93 66 V 93 H 7 Z','#72927e')+rect(47,4,5,92,'#e4ded0')+rect(4,48,92,5,'#e4ded0');break;
 case 'art':g+=rect(4,4,92,92,'#e8d7ba')+circle(69,26,12,'#d2a260')+path('M 8 83 L 35 33 L 53 67 L 72 43 L 92 83 Z','#637e73');break;
 case 'board':g+=rect(2,3,96,94,'#344f49')+line(9,25,50,25,'#dbe6ca',2)+line(9,42,64,42,'#dbe6ca',2)+line(9,59,36,59,'#dbe6ca',2)+path('M 73 70 L 86 31 L 95 70 Z','#aac5a1');break;
 case 'chart':g+=rect(4,4,92,92,'#e8dfc7');for(let i=0;i<5;i++)g+=rect(12+i*16,80-((i*17+12)%60),10,(i*17+12)%60,'#648b83');break;
 case 'menu':g+=rect(4,4,92,92,'#314b45');for(let i=0;i<4;i++){g+=line(10,20+i*20,60,20+i*20,'#e6d8b8',2)+line(75,20+i*20,89,20+i*20,'#e6d8b8',2);}break;
 case 'arch':g+=path('M 14 100 V 38 Q 50 -11 86 38 V 100 Z','#777d73')+path('M 21 100 V 40 Q 50 0 79 40 V 100 Z','#b8c2ac');break;
 case 'facade':g+=rect(0,0,100,7,'#e3d1ba');for(const x of [12,42,72])for(const y of [17,49])g+=rect(x,y,17,22,'#647b7e',1)+rect(x+7,y,2,22,'#e3d1ba');g+=rect(41,76,18,24,'#69554b');break;
 case 'trees':g='';for(let i=0;i<5;i++){let x=9+i*21,y=22+(i*11)%22;g+=rect(x-2,y,4,100-y,'#8b8064')+circle(x,y,15,p.color)+circle(x+5,y-7,11,'#8ca986');}break;
 case 'display':g+=rect(2,3,96,94,'#243b4c')+path('M 7 73 L 23 50 L 39 61 L 55 27 L 69 44 L 92 17 L 92 80 H 7 Z','#4b8790')+line(7,80,93,80,'#8ed0c8',1);for(let i=0;i<6;i++)g+=circle(10+i*15,10,1.6,'#a4d8c8');break;
 case 'pegboard':for(let x=7;x<100;x+=12)for(let y=8;y<100;y+=14)g+=circle(x,y,1.5,'#55483f');for(let i=0;i<4;i++)g+=line(15+i*22,20,20+i*22,70,'#4e585c',4);break;
 case 'trim':g+=rect(0,10,100,12,'#e1c8a9')+rect(0,75,100,12,'#7d6a56');break;

 case 'railway':g+=path('M 2 98 V 42 Q 50 -30 98 42 V 98 Z','#3a515c')+path('M 8 98 V 44 Q 50 -15 92 44 V 98 Z','#afc6c8');for(const x of [25,50,75])g+=line(x,29,x,100,'#586e73',2);g+=line(8,70,92,70,'#586e73',3);break;
 case 'clock':g+=circle(50,47,37,'#665949')+circle(50,47,32,'#eee4c7');for(let i=0;i<12;i++){const a=i*Math.PI/6;g+=line(50+25*Math.sin(a),47-25*Math.cos(a),50+29*Math.sin(a),47-29*Math.cos(a),'#655945',1.8);}g+=line(50,47,50,25,'#494c4a',3)+line(50,47,67,54,'#494c4a',2)+circle(50,47,2,'#ac8253');break;
 case 'harbor':g+=rect(0,57,100,43,'#5d899e')+path('M 3 55 L 3 40 L 20 40 L 20 29 L 32 29 V 55 Z','#b3ac9d')+path('M 39 69 H 80 L 69 84 H 50 Z','#795d4d')+line(58,69,58,14,'#5c6872',2)+path('M 61 19 L 77 63 H 61 Z','#e3dcc7');for(let y=87;y<100;y+=5)g+=line(5,y,95,y,'#b3cbd1',1);break;
 case 'bakery':g+=rect(4,8,92,84,'#735541');for(const y of [34,62,90]){g+=rect(5,y,90,4,'#c99764');for(const x of [15,34,53,72])g+=path('M '+x+' '+y+' q -6 -18 6 -20 q 12 3 6 20 Z','#e8b16b')+line(x+2,y-14,x+8,y-9,'#a87548',1.6);}break;
 case 'music':for(const y of [20,26,32,38,44,58,64,70,76,82])g+=line(7,y,93,y,'#584b62',.9);for(const [x,y] of [[15,39],[35,28],[55,38],[76,66],[47,78]])g+=circle(x,y,3,'#493f55')+line(x+3,y,x+3,y-17,'#493f55',1.8);break;
 case 'stars':g+=rect(0,0,100,100,'#162b45');for(const [x,y,r] of [[7,12,1],[19,41,2],[29,7,1],[42,23,1],[65,11,2],[81,37,1],[91,14,1],[12,78,1],[33,59,1],[59,82,2],[76,69,1],[93,92,1]])g+=circle(x,y,r,'#e4e6d4');g+=circle(71,27,12,'#9bb2ce')+path('M 53 24 Q 71 8 89 26 Q 76 41 53 24 Z','none')+line(19,41,42,23,'#68889d',.8)+line(42,23,65,11,'#68889d',.8);break;
 case 'museum':g+=rect(2,2,96,96,'#e5dac0')+rect(18,76,64,17,'#b0a18a')+path('M 42 73 Q 24 52 40 29 L 48 13 H 52 L 60 29 Q 76 52 58 73 Z','#8f9c95')+line(39,44,61,44,'#e4d9b8',1.3);break;
 case 'medical':g+=rect(5,5,90,90,'#e2eee4')+rect(41,15,18,44,'#6b9b8e')+rect(28,28,44,18,'#6b9b8e')+line(10,78,90,78,'#abc3b5',1)+path('M 10 73 H 27 L 35 60 L 43 90 L 54 68 L 62 73 H 90','none')+line(15,86,85,86,'#7ca49a',1);break;
 case 'greenhouse':g+=rect(2,2,96,96,'#b9d8c6');for(const x of [24,50,76])g+=line(x,0,x,100,'#e4ead8',3);g+=line(0,34,100,34,'#e4ead8',3)+line(0,70,100,70,'#e4ead8',3);for(const x of [12,37,63,88])g+=path('M '+x+' 100 q -18 -28 0 -43 q 18 15 0 43 Z','#70976f');break;
 case 'books':g+=rect(4,3,92,94,'#664d3d');for(const y of [29,59,89]){for(let i=0;i<10;i++){let x=8+i*8.5,h=12+(i*7+y)%13;g+=rect(x,y-h,6,h,['#9da395','#bd896c','#cdb889','#819a9d'][i%4]);}g+=rect(4,y,92,4,'#a8896a');}break;
 case 'curtain':for(let x=0;x<100;x+=15)g+=path('M '+x+' 0 q -8 50 0 100 h 7 q 7 -50 0 -100 Z','#b2727a');g+=path('M 0 0 H 100 Q 50 40 0 0 Z','#69404f');break;
 case 'stage':g+=rect(8,8,84,78,'#594e67')+path('M 0 85 H 100 V 100 H 0 Z','#957c68');for(const x of [14,50,86])g+=path('M '+x+' 5 l -10 12 20 0 Z','#f0d2a2');break;
 case 'market':g+=rect(7,28,86,72,'#b39a79')+rect(16,54,68,31,'#695b4d');for(let i=0;i<8;i++)g+=path('M '+i*12.5+' 15 h 12.5 l 4 25 h -20 Z',i%2?'#e4d3b1':'#a66e5e');g+=rect(10,87,80,7,'#e1b68a');break;
 case 'mountains':g+=rect(0,0,100,100,'#b7d0de')+path('M 0 100 V 68 L 28 20 L 53 66 L 72 8 L 100 59 V 100 Z','#7f96a4')+path('M 13 46 L 28 20 L 40 43 L 28 39 Z M 59 40 L 72 8 L 88 36 L 73 28 Z','#eef0e9')+path('M 0 83 L 20 70 L 56 85 L 100 71 V 100 H 0 Z','#899f8e');break;
 case 'fireplace':g+=rect(10,20,80,80,'#8f7664')+rect(20,36,60,64,'#3f3937')+path('M 36 94 Q 19 75 40 57 Q 40 76 51 65 Q 55 42 64 69 Q 82 88 64 94 Z','#d38b4e')+path('M 47 94 Q 40 80 54 70 Q 68 84 60 94 Z','#f1cb79')+rect(7,14,86,10,'#b39b82');break;
 case 'dunes':g+=circle(72,20,12,'#f1deb2')+path('M 0 75 Q 20 25 55 60 Q 75 82 100 46 V 100 H 0 Z','#bb986b')+path('M 0 88 Q 50 55 100 80 V 100 H 0 Z','#e2c493');break;
 case 'palms':for(const x of [20,52,84]){g+=path('M '+(x-2)+' 100 q -3 -48 3 -60 h 5 q -6 22 0 60 Z','#887858');for(const a of [-1,1])g+=path('M '+x+' 42 q '+a*18+' -33 '+a*25+' -10 q '+a*-17+' -7 '+a*-25+' 10 Z','#718e65');}break;
 case 'barn':g+=path('M 4 100 V 43 L 50 8 L 96 43 V 100 Z','#aa8a6e')+path('M 1 43 L 50 4 L 99 43 L 96 49 L 50 14 L 4 49 Z','#705d50')+rect(35,58,30,42,'#69594a')+line(35,58,65,100,'#bd9b78',2)+line(65,58,35,100,'#bd9b78',2);break;
 case 'aquarium':g+=rect(2,2,96,96,'#377b91');for(const [x,y] of [[18,24],[63,18],[45,55],[75,75],[18,82]])g+=ellipse(x,y,9,4,'#d7c3a0')+path('M '+(x-7)+' '+y+' l -9 -5 v 10 Z','#a7c5c0');for(const x of [12,48,88])g+=path('M '+x+' 100 q -18 -24 0 -45 q 14 29 0 45 Z','#769e80');break;
 case 'skyline':for(const [x,w,h] of [[0,18,40],[19,20,65],[40,14,48],[55,28,78],[84,16,56]]){g+=rect(x,100-h,w,h,'#667a90');for(let y=105-h;y<94;y+=13)g+=rect(x+4,y,w-8,5,'#c4cbd0');}break;
 case 'pottery':g+=rect(4,4,92,92,'#8b6f5c');for(const y of [42,88]){for(const [x,w] of [[19,9],[48,13],[78,8]])g+=path('M '+(x-w)+' '+y+' Q '+(x-w-5)+' '+(y-20)+' '+(x-4)+' '+(y-24)+' V '+(y-32)+' H '+(x+4)+' V '+(y-24)+' Q '+(x+w+5)+' '+(y-20)+' '+(x+w)+' '+y+' Z','#c69779');g+=rect(4,y,92,4,'#d3b08a');}break;
 case 'tent':g+=path('M 3 90 L 40 9 H 60 L 97 90 Z','#b6a37f')+path('M 38 90 L 50 18 L 62 90 Z','#5d6556')+line(5,90,0,100,'#665f4e',2)+line(95,90,100,100,'#665f4e',2);break;
 case 'hangar':g+=rect(2,3,96,97,'#536879');for(const x of [12,34,56,78])g+=rect(x,6,4,94,'#8397a2');g+=path('M 12 92 L 23 52 L 39 44 L 50 17 L 61 44 L 77 52 L 88 92 L 50 78 Z','#bac9cf')+path('M 40 44 L 50 29 L 60 44 Z','#3b596c');break;
 case 'river':g+=path('M 0 48 Q 20 75 50 45 Q 80 20 100 45 V 100 H 0 Z','#6699a2');for(let y=67;y<100;y+=7)g+=line(5,y,95,y,'#acc8c4',1.5);break;
 case 'bridge':g+=path('M 0 75 Q 50 0 100 75 V 84 Q 50 17 0 84 Z','#9c907b')+rect(0,30,100,6,'#ab9b83');for(let x=6;x<100;x+=13)g+=line(x,30,x,51,'#776f63',2);break;
 case 'sports':g+=rect(5,5,90,90,'#557e73')+rect(12,12,76,76,'#719a88')+line(50,12,50,88,'#e0dfbf',1.8)+circle(50,50,13,'none')+line(12,26,88,26,'#d9debe',2)+line(12,74,88,74,'#d9debe',2);break;
 case 'sound':g+=rect(2,2,96,96,'#3d4d62');for(let i=0;i<16;i++){let h=12+Math.sin(i*1.1)**2*64;g+=rect(5+i*5.7,50-h/2,3.8,h,'#9bb1bd');}break;
 case 'castle':g+=path('M 0 100 V 25 H 12 V 12 H 25 V 25 H 37 V 12 H 50 V 25 H 62 V 12 H 75 V 25 H 88 V 12 H 100 V 100 Z','#899596')+path('M 38 100 V 65 Q 50 37 62 65 V 100 Z','#4b5960');for(const x of [16,78])g+=rect(x,38,8,17,'#5d6c6d');break;
 case 'moon':g+=rect(0,0,100,100,'#1c314b')+circle(72,27,20,'#b6c8d3')+circle(66,21,5,'#96acbb')+circle(81,31,6,'#8da5b3')+path('M 0 78 Q 32 55 57 77 Q 75 58 100 65 V 100 H 0 Z','#7f8e9c');break;
 case 'lattice':g+=rect(4,4,92,92,'#e2d8b2');for(let x=8;x<100;x+=12)g+=line(x,4,x,96,'#8f9675',2);for(let y=8;y<100;y+=16)g+=line(4,y,96,y,'#8f9675',2);break;
 case 'garden':g+=path('M 0 100 V 57 Q 10 30 24 60 Q 45 14 65 62 Q 88 25 100 52 V 100 Z','#74976c');for(const [x,y] of [[14,64],[34,44],[60,67],[80,46],[92,73]])g+=circle(x,y,4,'#e9c7aa')+circle(x,y,1.2,'#d8a268');break;
 case 'orbits':g+=rect(0,0,100,100,'#253955');for(const r of [12,22,32,43])g+=ellipse(50,50,r,r*.75,'none')+line(50-r,50,50+r,50,'#647b93',.6);g+=circle(50,50,7,'#e4c387')+circle(71,43,4,'#a5bacd')+circle(20,66,5,'#87a2a3')+circle(84,23,3,'#d2a48b');break;
 case 'crystal':for(const [x,y,h,w] of [[8,100,69,22],[38,100,92,25],[74,100,58,19]])g+=path('M '+x+' '+y+' v -'+(h-15)+' l '+w/2+' -15 '+w/2+' 15 V '+y+' Z','#aebbd7')+path('M '+(x+w/2)+' '+(y-h)+' l '+w/2+' 15 V '+y+' H '+(x+w/2)+' Z','#7187a9');break;
 case 'clouds':g+=rect(0,0,100,100,'#acc8df');for(const [x,y] of [[10,35],[46,68],[85,27]])g+=ellipse(x,y,24,8,'#e8edf0')+ellipse(x-4,y-5,13,9,'#e8edf0');break;
 case 'mosaic':for(let y=5;y<95;y+=10)for(let x=5;x<95;x+=10)g+=path('M '+x+' '+(y-4)+' l 4 4 -4 4 -4 -4 Z',['#7e978c','#b2a18c','#d6c3a0'][(x+y)%3]);break;
 default:throw Error('unsupported panel motif');
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">'+g+'</svg>';
 return 'background-image:url("data:image/svg+xml,'+encodeURIComponent(svg)+'");background-size:100% 100%;background-repeat:no-repeat';
}
function create(view,runtime,selection){
 const selected=validateEnvironmentSelection(selection),s=getEnvironment(selected.id);
 if(!view?.ownerDocument||!runtime||typeof runtime.createSet!=='function'||typeof runtime.createProp!=='function')throw Error('native set runtime required');
 const doc=view.ownerDocument,props=new Map();
 view.style.background=s.sky;view.style.overflow='hidden';
 // The native projection is scaled to the actual frame width, preserving the
 // same world framing in portrait. No custom perspective implementation.
 const scale=view.clientWidth/(selected.aspect==='9:16'?540:960);if(!Number.isFinite(scale)||scale<=0)throw Error('visible sized viewport required');
 const baseZoom=selected.aspect==='9:16'?.58:.84;
 const cam=patch=>{const c=environmentCamera(s,patch);return {...c,y:selected.aspect==='9:16'?190:c.y,zoom:c.zoom*baseZoom*scale};};
 const set=runtime.createSet(view,{camera:cam({})});
 set.floor({x:s.bounds.x,z:s.bounds.z,y:0,style:floorPaint(s)});
 if(s.indoors){
   set.wall({from:[-1100,-1050],to:[1100,-1050],height:620,style:s.wall});
   set.wall({from:[1100,-1050],to:[1100,250],height:620,style:s.wall});
   set.wall({from:[-1100,250],to:[-1100,-1050],height:620,style:s.wall});
 }
 for(const p of s.panels)set.panel({at:[p.x,p.y,-1048],size:[p.w,p.h],style:panelPaint(p)});
 function placeProp(id,profileId,x,z){
   if(typeof id!=='string'||!/^[a-z][a-z0-9_]{0,60}$/.test(id)||props.has(id)||!Number.isFinite(x)||!Number.isFinite(z))throw Error('invalid or duplicate prop placement');
   const p=getEnvironmentProp(profileId);
   if(x-p.w/2<s.bounds.x[0]||x+p.w/2>s.bounds.x[1]||z-p.depth/2<s.bounds.z[0]||z+p.depth/2>s.bounds.z[1])throw Error('prop placement outside environment bounds');
   const o={id,prop:profileId,x,z},host=doc.createElement('div');host.dataset.b9Prop=o.id;
   Object.assign(host.style,{width:p.w+'px',height:p.h+'px',aspectRatio:p.w+'/'+p.h});host.innerHTML=propSvg(p.id);
   view.append(host);const spot=set.stand(host,{x:o.x,z:o.z,y:0,height:p.h,ground:1,shadow:true});
   const placed={host,spot,profile:p,anchor:[o.x+p.anchor[0],p.anchor[1],o.z+p.anchor[2]]};
   props.set(o.id,placed);return placed;
 }
 for(const o of s.objects)placeProp(o.id,o.prop,o.x,o.z);
 // Native lighting and native 3D foreground occluder. Lighting variants never
 // alter the logical identity or geometry of the environment.
 set.light({mood:selected.lighting,lamps:s.indoors?[{name:'key',x:0,y:510,z:-590,color:'#ffe0b0',range:1100,power:.65}]:[],grain:false,clouds:false,lens:true});
 set.update();
 const getMark=id=>{const m=s.marks.find(m=>m.id===id);if(!m)throw Error('unknown actor mark');return {...m,y:0};};
 return Object.freeze({set,selection:selected,definition:s,props,placeProp,mark:getMark,camera:cam,look(p){set.look(cam(p));return set.camera;},project(p){if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))throw Error('invalid world point');return set.project(...p);}});
}
return Object.freeze({propSvg,create});
})();
export const renderEnvironmentProp=R9.propSvg;
export const createEnvironmentSet=R9.create;
