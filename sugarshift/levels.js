/*
 * Sweet Tooth levels, written by tools/tune_levels.js from tools/levels_design.js (edit that, not this).
 * STAGES: 5 levels each; the 5th is the challenge. TRAIL lists the level ids on Sweet Tooth Trail,
 * in order; every level is in Sweet Tooth Beta. firstTry: the player bot's chance of 1, 2 and 3 stars on a first try.
 */
(function (root) {
  var STAGES = [
    { name: "First Bites", hint: "swap", levels: [
      {"id":"fb1","sweets":"cookie donut mint cupcake","moves":12,"seed":1000,"goals":[{"t":"score","n":5800}],"stars":[5800,10100,15900],"teach":"match","teachMove":{"a":2,"b":3},"firstTry":[0.95,0.81,0.6]},
      {"id":"fb2","sweets":"cookie donut mint cupcake","moves":18,"seed":1097,"goals":[{"t":"collect","k":"donut","n":75}],"stars":[0,3,5],"firstTry":[0.7,0.49,0.31]},
      {"id":"fb3","sweets":"cookie donut mint cupcake","moves":18,"seed":1194,"goals":[{"t":"collect","k":"cupcake","n":80},{"t":"collect","k":"mint","n":80}],"stars":[0,4,7],"firstTry":[0.78,0.5,0.27]},
      {"id":"fb4","sweets":"cookie donut mint cupcake","moves":18,"seed":1291,"goals":[{"t":"collect","k":"cookie","n":65},{"t":"collect","k":"donut","n":65}],"stars":[0,3,6],"firstTry":[0.74,0.54,0.31]},
      {"id":"fb5","sweets":"cookie donut gumdrop cupcake","moves":22,"seed":1388,"goals":[{"t":"collect","k":"cookie","n":110},{"t":"collect","k":"gumdrop","n":110},{"t":"collect","k":"donut","n":110}],"stars":[0,4,8],"firstTry":[0.4,0.18,0.05]}
    ] },
    { name: "Zip Drops", hint: "stick", levels: [
      {"id":"ts1","sweets":"donut mint cotton bear","moves":12,"seed":1485,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,4,7],"teach":"stick","teachMove":{"a":26,"b":34},"firstTry":[0.95,0.83,0.55]},
      {"id":"ts2","sweets":"donut mint cotton bear","moves":20,"seed":1582,"goals":[{"t":"collect","k":"bear","n":85},{"t":"use","s":"stick","n":7}],"stars":[0,3,6],"start":["stick","stick"],"firstTry":[0.69,0.5,0.32]},
      {"id":"ts3","sweets":"donut mint cotton bear","moves":20,"seed":1679,"goals":[{"t":"make","s":"stick","n":9},{"t":"collect","k":"cotton","n":55}],"stars":[0,4,7],"start":["stick","stick"],"firstTry":[0.73,0.49,0.3]},
      {"id":"ts4","sweets":"donut mint cotton bear","moves":20,"seed":1776,"goals":[{"t":"score","n":26900}],"stars":[26900,35400,45900],"specials":[{"i":35,"s":"row"},{"i":36,"s":"col"}],"start":["stick"],"hint":"combo","boost":["stick"],"teach":"combo","teachMove":{"a":35,"b":36},"firstTry":[0.7,0.5,0.3]},
      {"id":"ts5","sweets":"donut mint cotton bear","moves":24,"seed":1873,"goals":[{"t":"make","s":"stick","n":14},{"t":"collect","k":"donut","n":125}],"stars":[0,5,8],"start":["stick","stick","stick"],"firstTry":[0.45,0.18,0.07]}
    ] },
    { name: "Flame Drops & Crystals", hint: "bomb", levels: [
      {"id":"fc1","sweets":"cookie cupcake cotton bear","moves":22,"seed":1970,"goals":[{"t":"make","s":"bomb","n":3}],"stars":[0,9,13],"teach":"bomb","teachMove":{"a":39,"b":47},"firstTry":[0.95,0.8,0.62]},
      {"id":"fc2","sweets":"cookie cupcake cotton bear","moves":20,"seed":2077,"goals":[{"t":"use","s":"crystal","n":2}],"stars":[0,7,11],"teach":"crystal","teachMove":{"a":29,"b":30},"firstTry":[0.71,0.49,0.32]},
      {"id":"fc3","sweets":"cookie cupcake cotton bear","moves":20,"seed":2164,"goals":[{"t":"score","n":25800}],"stars":[25800,32900,40900],"start":["bomb","bomb","crystal"],"boost":["bomb","crystal"],"firstTry":[0.7,0.51,0.3]},
      {"id":"fc4","sweets":"cookie gumdrop cupcake bear","moves":20,"seed":2261,"goals":[{"t":"make","s":"bomb","n":6},{"t":"collect","k":"cupcake","n":85}],"stars":[0,4,7],"specials":[{"i":35,"s":"row"},{"i":36,"s":"bomb"}],"start":["bomb"],"hint":"combo2","teach":"combo","teachMove":{"a":35,"b":36},"firstTry":[0.79,0.53,0.31]},
      {"id":"fc5","sweets":"cookie cupcake cotton bear","moves":24,"seed":2358,"goals":[{"t":"make","s":"bomb","n":10},{"t":"make","s":"crystal","n":3},{"t":"collect","k":"cotton","n":130}],"stars":[0,6,11],"start":["bomb","bomb","crystal"],"firstTry":[0.41,0.19,0.06]}
    ] },
    { name: "Shaped Boards", hint: "shape", levels: [
      {"id":"sb1","sweets":"cookie donut mint cupcake","moves":16,"seed":2455,"goals":[{"t":"collect","k":"mint","n":10}],"stars":[0,5,7],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"firstTry":[1,0.84,0.58]},
      {"id":"sb2","sweets":"cookie donut mint cupcake","moves":18,"seed":2552,"goals":[{"t":"score","n":6100}],"stars":[6100,7600,9400],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"firstTry":[0.71,0.51,0.3]},
      {"id":"sb3","sweets":"donut mint cotton bear","moves":18,"seed":2649,"goals":[{"t":"collect","k":"cotton","n":20},{"t":"make","s":"stick","n":1}],"stars":[0,4,5],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.83,0.47,0.33]},
      {"id":"sb4","sweets":"cookie gumdrop cupcake bear","moves":20,"seed":2746,"goals":[{"t":"collect","k":"gumdrop","n":70},{"t":"collect","k":"cupcake","n":70}],"stars":[0,2,5],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"firstTry":[0.64,0.49,0.28]},
      {"id":"sb5","sweets":"cookie donut mint cupcake","moves":24,"seed":2843,"goals":[{"t":"collect","k":"donut","n":70},{"t":"make","s":"bomb","n":4}],"stars":[0,4,8],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"start":["crystal"],"firstTry":[0.42,0.19,0.05]}
    ] },
    { name: "Sugar Dust", hint: "dust", levels: [
      {"id":"sd1","sweets":"cookie donut mint cupcake","moves":25,"seed":2940,"goals":[{"t":"dust"}],"stars":[0,10,14],"dust":["00000000","00000000","00000000","00000000","00000000","11111111","11111111","00000000"],"firstTry":[0.96,0.8,0.58]},
      {"id":"sd2","sweets":"donut mint cotton bear","moves":26,"seed":3037,"goals":[{"t":"score","n":27000},{"t":"dust"}],"stars":[27000,35300,47000],"dust":["11000011","11000011","00000000","00000000","00000000","00000000","11000011","11000011"],"firstTry":[0.71,0.5,0.3]},
      {"id":"sd3","sweets":"cookie cupcake cotton bear","moves":14,"seed":3134,"goals":[{"t":"dust"},{"t":"collect","k":"bear","n":30}],"stars":[0,3,5],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"firstTry":[0.7,0.47,0.3]},
      {"id":"sd4","sweets":"donut mint cotton bear","moves":18,"seed":3231,"goals":[{"t":"dust"}],"stars":[0,4,8],"dust":["00000000","00000000","00000000","00000000","00000000","00000000","11111111","12222221"],"start":["stick","stick"],"firstTry":[0.69,0.5,0.3]},
      {"id":"sd5","sweets":"cookie donut cupcake cotton","moves":14,"seed":3328,"goals":[{"t":"dust"}],"stars":[0,4,8],"dust":["10101010","01010101","10101010","01010101","10101010","01010101","10101010","01010101"],"firstTry":[0.4,0.18,0.05]}
    ] },
    { name: "Mix 1", levels: [
      {"id":"m1a","sweets":"donut mint cotton bear","moves":21,"seed":3425,"goals":[{"t":"dust"}],"stars":[0,6,9],"shape":["####....","#####...","######..","#######.","########","########","########","########"],"dust":["00000000","01111110","01000010","01000010","01000010","01000010","01111110","00000000"],"firstTry":[0.95,0.79,0.63]},
      {"id":"m1b","sweets":"cookie donut mint cupcake","moves":22,"seed":3522,"goals":[{"t":"score","n":8700}],"stars":[8700,10600,12500],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"start":["stick","bomb"],"boost":["stick","bomb","crystal"],"firstTry":[0.71,0.5,0.3]},
      {"id":"m1c","sweets":"cookie cupcake cotton bear","moves":25,"seed":3619,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":5}],"stars":[0,7,11],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"firstTry":[0.72,0.49,0.3]},
      {"id":"m1d","sweets":"donut mint cotton bear","moves":20,"seed":3716,"goals":[{"t":"collect","k":"cotton","n":20},{"t":"collect","k":"mint","n":20}],"stars":[0,4,6],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"start":["stick","bomb"],"firstTry":[0.87,0.51,0.28]},
      {"id":"m1e","sweets":"cookie donut mint gumdrop cupcake","moves":26,"seed":3813,"goals":[{"t":"dust"},{"t":"collect","k":"cupcake","n":25}],"stars":[0,4,8],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"firstTry":[0.41,0.19,0.04]}
    ] }
  ];
  var TRAIL = [];
  var Levels = { stages: STAGES, trail: TRAIL };
  if (typeof module !== 'undefined' && module.exports) module.exports = Levels; else root.Levels = Levels;
})(this);
