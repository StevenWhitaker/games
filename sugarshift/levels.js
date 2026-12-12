/*
 * Sweet Tooth levels, written by tools/tune_levels.js from tools/levels_design.js (edit that, not this).
 * STAGES: 5 levels each; the 5th is the challenge. TRAIL lists the level ids on Sweet Tooth Trail,
 * in order; every level is in Sweet Tooth Beta. firstTry: the player bot's chance of 1, 2 and 3 stars on a first try.
 */
(function (root) {
  var STAGES = [
    { name: "First Bites", hint: "swap", levels: [
      {"id":"fb1","sweets":"cookie donut mint cupcake","moves":12,"seed":1000,"goals":[{"t":"score","n":6000}],"stars":[6000,10400,14600],"teach":"match","teachMove":{"a":2,"b":3},"firstTry":[0.95,0.81,0.6]},
      {"id":"fb2","sweets":"cookie donut mint cupcake","moves":18,"seed":1097,"goals":[{"t":"collect","k":"donut","n":70}],"stars":[0,3,5],"firstTry":[0.68,0.47,0.32]},
      {"id":"fb3","sweets":"cookie donut mint cupcake","moves":18,"seed":1194,"goals":[{"t":"collect","k":"cupcake","n":80},{"t":"collect","k":"mint","n":80}],"stars":[0,3,5],"firstTry":[0.72,0.49,0.32]},
      {"id":"fb4","sweets":"cookie donut mint cupcake","moves":18,"seed":1291,"goals":[{"t":"collect","k":"cookie","n":60},{"t":"collect","k":"donut","n":60}],"stars":[0,3,5],"firstTry":[0.68,0.5,0.31]},
      {"id":"fb5","sweets":"cookie donut gumdrop cupcake","moves":22,"seed":1388,"goals":[{"t":"collect","k":"cookie","n":105},{"t":"collect","k":"gumdrop","n":105},{"t":"collect","k":"donut","n":105}],"stars":[0,3,8],"firstTry":[0.37,0.21,0.04]}
    ] },
    { name: "Zip Drops", hint: "stick", levels: [
      {"id":"ts1","sweets":"donut mint cotton bear","moves":12,"seed":1485,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,4,7],"teach":"stick","teachMove":{"a":26,"b":34},"firstTry":[0.97,0.83,0.55]},
      {"id":"ts2","sweets":"donut mint cotton bear","moves":20,"seed":1582,"goals":[{"t":"collect","k":"bear","n":75}],"stars":[0,3,6],"firstTry":[0.71,0.5,0.26]},
      {"id":"ts3","sweets":"donut mint cotton bear","moves":20,"seed":1679,"goals":[{"t":"make","s":"stick","n":9},{"t":"collect","k":"cotton","n":50}],"stars":[0,4,7],"firstTry":[0.68,0.48,0.28]},
      {"id":"ts4","sweets":"donut mint cotton bear","moves":20,"seed":1776,"goals":[{"t":"score","n":19800}],"stars":[19800,28100,37800],"firstTry":[0.7,0.5,0.3]},
      {"id":"ts5","sweets":"donut mint cotton bear","moves":24,"seed":1873,"goals":[{"t":"make","s":"stick","n":14},{"t":"collect","k":"donut","n":115}],"stars":[0,3,8],"firstTry":[0.38,0.21,0.05]}
    ] },
    { name: "Flame Drops & Crystals", hint: "bomb", levels: [
      {"id":"fc1","sweets":"cookie cupcake cotton bear","moves":21,"seed":1970,"goals":[{"t":"make","s":"bomb","n":3}],"stars":[0,8,12],"teach":"bomb","teachMove":{"a":39,"b":47},"firstTry":[0.96,0.81,0.61]},
      {"id":"fc2","sweets":"cookie cupcake cotton bear","moves":18,"seed":2077,"goals":[{"t":"make","s":"crystal","n":2}],"stars":[0,7,11],"teach":"crystal","teachMove":{"a":29,"b":30},"firstTry":[0.73,0.51,0.3]},
      {"id":"fc3","sweets":"cookie cupcake cotton bear","moves":20,"seed":2164,"goals":[{"t":"score","n":16700}],"stars":[16700,23000,28300],"firstTry":[0.7,0.5,0.31]},
      {"id":"fc4","sweets":"cookie gumdrop cupcake bear","moves":20,"seed":2261,"goals":[{"t":"make","s":"bomb","n":6},{"t":"collect","k":"cupcake","n":80}],"stars":[0,2,5],"firstTry":[0.63,0.49,0.29]},
      {"id":"fc5","sweets":"cookie cupcake cotton bear","moves":24,"seed":2358,"goals":[{"t":"make","s":"bomb","n":7},{"t":"make","s":"crystal","n":2},{"t":"collect","k":"cotton","n":100}],"stars":[0,8,12],"firstTry":[0.51,0.19,0.06]}
    ] },
    { name: "Shaped Boards", hint: "shape", levels: [
      {"id":"sb1","sweets":"cookie donut mint cupcake","moves":16,"seed":2455,"goals":[{"t":"collect","k":"mint","n":10}],"stars":[0,5,7],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"firstTry":[1,0.84,0.59]},
      {"id":"sb2","sweets":"cookie donut mint cupcake","moves":18,"seed":2552,"goals":[{"t":"score","n":5900}],"stars":[5900,7500,9000],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"firstTry":[0.7,0.5,0.32]},
      {"id":"sb3","sweets":"donut mint cotton bear","moves":18,"seed":2649,"goals":[{"t":"collect","k":"cotton","n":20},{"t":"make","s":"stick","n":1}],"stars":[0,4,6],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.84,0.47,0.27]},
      {"id":"sb4","sweets":"cookie gumdrop cupcake bear","moves":20,"seed":2746,"goals":[{"t":"collect","k":"gumdrop","n":65},{"t":"collect","k":"cupcake","n":65}],"stars":[0,4,7],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"firstTry":[0.76,0.48,0.28]},
      {"id":"sb5","sweets":"cookie donut mint cupcake","moves":24,"seed":2843,"goals":[{"t":"collect","k":"donut","n":65},{"t":"make","s":"bomb","n":3}],"stars":[0,3,7],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"firstTry":[0.4,0.21,0.05]}
    ] },
    { name: "Sugar Dust", hint: "dust", levels: [
      {"id":"sd1","sweets":"cookie donut mint cupcake","moves":25,"seed":2940,"goals":[{"t":"dust"}],"stars":[0,10,13],"dust":["00000000","00000000","00000000","00000000","00000000","11111111","11111111","00000000"],"firstTry":[0.97,0.8,0.6]},
      {"id":"sd2","sweets":"donut mint cotton bear","moves":18,"seed":3037,"goals":[{"t":"score","n":19300}],"stars":[19300,23500,30600],"dust":["11000011","11000011","00000000","00000000","00000000","00000000","11000011","11000011"],"firstTry":[0.71,0.51,0.3]},
      {"id":"sd3","sweets":"cookie cupcake cotton bear","moves":15,"seed":3134,"goals":[{"t":"dust"},{"t":"collect","k":"bear","n":30}],"stars":[0,4,6],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"firstTry":[0.8,0.48,0.31]},
      {"id":"sd4","sweets":"donut mint cotton bear","moves":21,"seed":3231,"goals":[{"t":"dust"}],"stars":[0,4,8],"dust":["00000000","00000000","00000000","00000000","00000000","00000000","11111111","12222221"],"firstTry":[0.7,0.5,0.28]},
      {"id":"sd5","sweets":"cookie donut cupcake cotton","moves":16,"seed":3328,"goals":[{"t":"dust"}],"stars":[0,5,9],"dust":["10101010","01010101","10101010","01010101","10101010","01010101","10101010","01010101"],"firstTry":[0.47,0.21,0.05]}
    ] },
    { name: "Mix 1", hint: "combo", levels: [
      {"id":"m1a","sweets":"donut mint cotton bear","moves":17,"seed":3425,"goals":[{"t":"dust"}],"stars":[0,4,7],"shape":["####....","#####...","######..","#######.","########","########","########","########"],"dust":["00000000","01111110","01000010","01000010","01000010","01000010","01111110","00000000"],"specials":[{"i":35,"s":"row"},{"i":36,"s":"bomb"}],"teach":"combo","teachMove":{"a":35,"b":36},"firstTry":[0.93,0.82,0.63]},
      {"id":"m1b","sweets":"cookie donut mint cupcake","moves":22,"seed":3522,"goals":[{"t":"score","n":8000}],"stars":[8000,9700,11300],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.71,0.5,0.3]},
      {"id":"m1c","sweets":"cookie cupcake cotton bear","moves":25,"seed":3619,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":5}],"stars":[0,6,11],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"firstTry":[0.72,0.51,0.31]},
      {"id":"m1d","sweets":"donut mint cotton bear","moves":20,"seed":3716,"goals":[{"t":"collect","k":"cotton","n":20},{"t":"collect","k":"mint","n":20}],"stars":[0,3,5],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"firstTry":[0.8,0.51,0.29]},
      {"id":"m1e","sweets":"cookie donut mint gumdrop cupcake","moves":26,"seed":3813,"goals":[{"t":"dust"},{"t":"collect","k":"cupcake","n":25}],"stars":[0,4,8],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"firstTry":[0.45,0.2,0.04]}
    ] }
  ];
  var TRAIL = [];
  var Levels = { stages: STAGES, trail: TRAIL };
  if (typeof module !== 'undefined' && module.exports) module.exports = Levels; else root.Levels = Levels;
})(this);
