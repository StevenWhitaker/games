/*
 * Sweet Tooth levels, written by tools/tune_levels.js from tools/levels_design.js (edit that, not this).
 * STAGES: 5 levels each; the 5th is the challenge. TRAIL lists the level ids on Sweet Tooth Trail,
 * in order; every level is in Sweet Tooth Beta. firstTry: the player bot's chance of 1, 2 and 3 stars on a first try.
 */
(function (root) {
  var STAGES = [
    { name: "First Bites", hint: "swap", levels: [
      {"id":"fb1","sweets":"cookie donut mint cupcake","moves":12,"seed":1000,"goals":[{"t":"score","n":6000}],"stars":[6000,10400,15600],"teach":"match","teachMove":{"a":2,"b":3},"firstTry":[0.96,0.8,0.6]},
      {"id":"fb2","sweets":"cookie donut mint cupcake","moves":18,"seed":1097,"goals":[{"t":"collect","k":"donut","n":75}],"stars":[0,3,5],"firstTry":[0.67,0.48,0.31]},
      {"id":"fb3","sweets":"cookie donut mint cupcake","moves":18,"seed":1194,"goals":[{"t":"collect","k":"cupcake","n":85},{"t":"collect","k":"mint","n":85}],"stars":[0,3,5],"firstTry":[0.7,0.48,0.33]},
      {"id":"fb4","sweets":"cookie donut mint cupcake","moves":18,"seed":1291,"goals":[{"t":"collect","k":"cookie","n":65},{"t":"collect","k":"donut","n":65}],"stars":[0,3,6],"firstTry":[0.74,0.52,0.28]},
      {"id":"fb5","sweets":"cookie donut gumdrop cupcake","moves":22,"seed":1388,"goals":[{"t":"collect","k":"cookie","n":115},{"t":"collect","k":"gumdrop","n":115},{"t":"collect","k":"donut","n":115}],"stars":[0,3,8],"firstTry":[0.36,0.22,0.04]}
    ] },
    { name: "Zip Drops", hint: "stick", levels: [
      {"id":"ts1","sweets":"donut mint cotton bear","moves":12,"seed":1485,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,4,7],"teach":"stick","teachMove":{"a":26,"b":34},"firstTry":[0.95,0.83,0.55]},
      {"id":"ts2","sweets":"donut mint cotton bear","moves":20,"seed":1582,"goals":[{"t":"collect","k":"bear","n":80},{"t":"use","s":"stick","n":7}],"stars":[0,4,6],"start":["stick","stick"],"firstTry":[0.77,0.49,0.33]},
      {"id":"ts3","sweets":"donut mint cotton bear","moves":20,"seed":1679,"goals":[{"t":"make","s":"stick","n":9},{"t":"collect","k":"cotton","n":55}],"stars":[0,4,7],"start":["stick","stick"],"firstTry":[0.74,0.54,0.31]},
      {"id":"ts4","sweets":"donut mint cotton bear","moves":20,"seed":1776,"goals":[{"t":"score","n":27900}],"stars":[27900,37500,49000],"specials":[{"i":35,"s":"row"},{"i":36,"s":"col"}],"start":["stick"],"hint":"combo","boost":["stick"],"teach":"combo","teachMove":{"a":35,"b":36},"firstTry":[0.7,0.5,0.3]},
      {"id":"ts5","sweets":"donut mint cotton bear","moves":24,"seed":1873,"goals":[{"t":"make","s":"stick","n":14},{"t":"collect","k":"donut","n":125}],"stars":[0,5,10],"start":["stick","stick","stick"],"firstTry":[0.44,0.22,0.04]}
    ] },
    { name: "Flame Drops & Crystals", hint: "bomb", levels: [
      {"id":"fc1","sweets":"cookie cupcake cotton bear","moves":21,"seed":1970,"goals":[{"t":"make","s":"bomb","n":3}],"stars":[0,8,12],"teach":"bomb","teachMove":{"a":39,"b":47},"firstTry":[0.96,0.8,0.64]},
      {"id":"fc2","sweets":"cookie cupcake cotton bear","moves":20,"seed":2077,"goals":[{"t":"use","s":"crystal","n":2}],"stars":[0,7,12],"teach":"crystal","teachMove":{"a":29,"b":30},"firstTry":[0.7,0.48,0.28]},
      {"id":"fc3","sweets":"cookie cupcake cotton bear","moves":20,"seed":2164,"goals":[{"t":"score","n":26700}],"stars":[26700,32800,41100],"start":["bomb","bomb","crystal"],"boost":["bomb","crystal"],"firstTry":[0.7,0.5,0.3]},
      {"id":"fc4","sweets":"cookie gumdrop cupcake bear","moves":20,"seed":2261,"goals":[{"t":"make","s":"bomb","n":7},{"t":"collect","k":"cupcake","n":90}],"stars":[0,3,6],"specials":[{"i":35,"s":"row"},{"i":36,"s":"bomb"}],"start":["bomb"],"hint":"combo2","teach":"combo","teachMove":{"a":35,"b":36},"firstTry":[0.66,0.51,0.32]},
      {"id":"fc5","sweets":"cookie cupcake cotton bear","moves":24,"seed":2358,"goals":[{"t":"make","s":"bomb","n":7},{"t":"make","s":"crystal","n":2},{"t":"collect","k":"cotton","n":100}],"stars":[0,9,15],"start":["bomb","bomb","crystal"],"firstTry":[0.68,0.32,0.09]}
    ] },
    { name: "Shaped Boards", hint: "shape", levels: [
      {"id":"sb1","sweets":"cookie donut mint cupcake","moves":16,"seed":2455,"goals":[{"t":"collect","k":"mint","n":10}],"stars":[0,5,7],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"place":[{"i":27,"k":"mint"}],"firstTry":[1,0.84,0.58]},
      {"id":"sb2","sweets":"cookie donut mint cupcake","moves":18,"seed":2552,"goals":[{"t":"score","n":6000}],"stars":[6000,7300,9300],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"firstTry":[0.7,0.51,0.31]},
      {"id":"sb3","sweets":"donut mint cotton bear","moves":18,"seed":2649,"goals":[{"t":"collect","k":"cotton","n":20},{"t":"make","s":"stick","n":1}],"stars":[0,4,6],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.85,0.45,0.26]},
      {"id":"sb4","sweets":"cookie gumdrop cupcake bear","moves":20,"seed":2746,"goals":[{"t":"collect","k":"gumdrop","n":70},{"t":"collect","k":"cupcake","n":70}],"stars":[0,2,5],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"firstTry":[0.68,0.51,0.31]},
      {"id":"sb5","sweets":"cookie donut mint cupcake","moves":24,"seed":2843,"goals":[{"t":"collect","k":"donut","n":65},{"t":"make","s":"bomb","n":3}],"stars":[0,5,10],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"start":["crystal"],"firstTry":[0.51,0.2,0.05]}
    ] },
    { name: "Sugar Dust", hint: "dust", levels: [
      {"id":"sd1","sweets":"cookie donut mint cupcake","moves":25,"seed":2940,"goals":[{"t":"dust"}],"stars":[0,9,13],"dust":["00000000","00000000","00000000","00000000","00000000","11111111","11111111","00000000"],"firstTry":[0.96,0.79,0.59]},
      {"id":"sd2","sweets":"donut mint cotton bear","moves":25,"seed":3037,"goals":[{"t":"score","n":23900},{"t":"dust"}],"stars":[23900,33500,44400],"dust":["11000011","11000011","00000000","00000000","00000000","00000000","11000011","11000011"],"firstTry":[0.71,0.51,0.3]},
      {"id":"sd3","sweets":"cookie cupcake cotton bear","moves":14,"seed":3134,"goals":[{"t":"dust"},{"t":"collect","k":"bear","n":30}],"stars":[0,3,5],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"firstTry":[0.74,0.48,0.29]},
      {"id":"sd4","sweets":"donut mint cotton bear","moves":20,"seed":3231,"goals":[{"t":"dust"}],"stars":[0,7,11],"dust":["00000000","00000000","00000000","00000000","00000000","00000000","11111111","12222221"],"start":["stick","stick"],"firstTry":[0.77,0.5,0.3]},
      {"id":"sd5","sweets":"cookie donut cupcake cotton","moves":16,"seed":3328,"goals":[{"t":"dust"}],"stars":[0,5,9],"dust":["10101010","01010101","10101010","01010101","10101010","01010101","10101010","01010101"],"firstTry":[0.54,0.21,0.05]}
    ] },
    { name: "Mix 1", levels: [
      {"id":"m1a","sweets":"donut mint cotton bear","moves":22,"seed":3425,"goals":[{"t":"dust"}],"stars":[0,6,10],"shape":["####....","#####...","######..","#######.","########","########","########","########"],"dust":["00000000","01111110","01000010","01000010","01000010","01000010","01111110","00000000"],"firstTry":[0.96,0.82,0.64]},
      {"id":"m1b","sweets":"cookie donut mint cupcake","moves":22,"seed":3522,"goals":[{"t":"score","n":8700}],"stars":[8700,10200,12500],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"start":["stick","bomb"],"boost":["stick","bomb","crystal"],"firstTry":[0.71,0.51,0.3]},
      {"id":"m1c","sweets":"cookie cupcake cotton bear","moves":24,"seed":3619,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":5}],"stars":[0,6,11],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"firstTry":[0.75,0.51,0.29]},
      {"id":"m1d","sweets":"donut mint cotton bear","moves":20,"seed":3716,"goals":[{"t":"collect","k":"cotton","n":20},{"t":"collect","k":"mint","n":20}],"stars":[0,4,6],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"start":["stick","bomb"],"firstTry":[0.88,0.55,0.32]},
      {"id":"m1e","sweets":"cookie donut mint gumdrop cupcake","moves":26,"seed":3813,"goals":[{"t":"dust"},{"t":"collect","k":"cupcake","n":25}],"stars":[0,4,8],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"firstTry":[0.4,0.19,0.06]}
    ] }
  ];
  var TRAIL = [];
  var Levels = { stages: STAGES, trail: TRAIL };
  if (typeof module !== 'undefined' && module.exports) module.exports = Levels; else root.Levels = Levels;
})(this);
