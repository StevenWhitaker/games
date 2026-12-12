/*
 * Sweet Tooth levels, written by tools/tune_levels.js from tools/levels_design.js (edit that, not this).
 * STAGES: 5 levels each; the 5th is the challenge. TRAIL lists the level ids on Sweet Tooth Trail,
 * in order; every level is in Sweet Tooth Beta. botWin: how often the casual tuning bot won.
 */
(function (root) {
  var STAGES = [
    { name: "First Bites", hint: "swap", levels: [
      {"id":"fb1","sweets":"cookie donut mint cupcake","moves":12,"seed":1000,"goals":[{"t":"score","n":3400}],"stars":[3400,13700,26600],"teach":"match","teachMove":{"a":2,"b":3},"botWin":0.97},
      {"id":"fb2","sweets":"cookie donut mint cupcake","moves":14,"seed":1097,"goals":[{"t":"collect","k":"donut","n":25}],"stars":[0,5,9],"botWin":0.97},
      {"id":"fb3","sweets":"cookie donut mint cupcake","moves":14,"seed":1194,"goals":[{"t":"collect","k":"cupcake","n":40},{"t":"collect","k":"mint","n":40}],"stars":[0,4,8],"botWin":0.88},
      {"id":"fb4","sweets":"cookie donut mint cupcake","moves":15,"seed":1291,"goals":[{"t":"score","n":5800}],"stars":[5800,12100,20100],"botWin":0.84},
      {"id":"fb5","sweets":"cookie donut gumdrop cupcake","moves":18,"seed":1388,"goals":[{"t":"collect","k":"cookie","n":50},{"t":"collect","k":"gumdrop","n":50},{"t":"collect","k":"donut","n":50}],"stars":[0,3,6],"botWin":0.56}
    ] },
    { name: "Twist Sticks", hint: "stick", levels: [
      {"id":"ts1","sweets":"donut mint cotton bear","moves":6,"seed":1485,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,4,5],"teach":"stick","teachMove":{"a":26,"b":34},"botWin":0.96},
      {"id":"ts2","sweets":"donut mint cotton bear","moves":15,"seed":1582,"goals":[{"t":"collect","k":"bear","n":105}],"stars":[0,4,6],"botWin":0.8},
      {"id":"ts3","sweets":"donut mint cotton bear","moves":15,"seed":1679,"goals":[{"t":"make","s":"stick","n":13},{"t":"collect","k":"cotton","n":80}],"stars":[0,4,7],"botWin":0.84},
      {"id":"ts4","sweets":"donut mint cotton bear","moves":18,"seed":1776,"goals":[{"t":"score","n":64200}],"stars":[64200,97900,133400],"botWin":0.8},
      {"id":"ts5","sweets":"donut mint cotton bear","moves":18,"seed":1873,"goals":[{"t":"make","s":"stick","n":20},{"t":"collect","k":"donut","n":175}],"stars":[0,3,6],"botWin":0.46}
    ] },
    { name: "Flames & Crystals", hint: "bomb", levels: [
      {"id":"fc1","sweets":"cookie cupcake cotton bear","moves":8,"seed":1970,"goals":[{"t":"make","s":"bomb","n":3}],"stars":[0,5,6],"teach":"bomb","teachMove":{"a":39,"b":47},"botWin":0.95},
      {"id":"fc2","sweets":"cookie cupcake cotton bear","moves":13,"seed":2077,"goals":[{"t":"make","s":"crystal","n":2}],"stars":[0,9,10],"teach":"crystal","teachMove":{"a":29,"b":30},"botWin":0.95},
      {"id":"fc3","sweets":"cookie cupcake cotton bear","moves":16,"seed":2164,"goals":[{"t":"collect","k":"cookie","n":85},{"t":"collect","k":"bear","n":85}],"stars":[0,3,6],"botWin":0.77},
      {"id":"fc4","sweets":"cookie gumdrop cupcake bear","moves":20,"seed":2261,"goals":[{"t":"score","n":57300}],"stars":[57300,76400,103500],"botWin":0.78},
      {"id":"fc5","sweets":"cookie cupcake cotton bear","moves":18,"seed":2358,"goals":[{"t":"make","s":"bomb","n":12},{"t":"make","s":"crystal","n":4},{"t":"collect","k":"cotton","n":160}],"stars":[0,4,7],"botWin":0.6}
    ] },
    { name: "Shaped Boards", hint: "shape", levels: [
      {"id":"sb1","sweets":"cookie donut mint cupcake","moves":16,"seed":2455,"goals":[{"t":"collect","k":"mint","n":15}],"stars":[0,5,8],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"botWin":0.99},
      {"id":"sb2","sweets":"cookie donut mint cupcake","moves":18,"seed":2552,"goals":[{"t":"score","n":9400}],"stars":[9400,13800,19200],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"botWin":0.82},
      {"id":"sb3","sweets":"donut mint cotton bear","moves":18,"seed":2649,"goals":[{"t":"collect","k":"cotton","n":30},{"t":"make","s":"stick","n":2}],"stars":[0,4,6],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"botWin":0.85},
      {"id":"sb4","sweets":"cookie gumdrop cupcake bear","moves":18,"seed":2746,"goals":[{"t":"collect","k":"gumdrop","n":100},{"t":"collect","k":"cupcake","n":100}],"stars":[0,3,6],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"botWin":0.74},
      {"id":"sb5","sweets":"cookie donut mint cupcake","moves":20,"seed":2843,"goals":[{"t":"collect","k":"donut","n":80},{"t":"make","s":"bomb","n":4}],"stars":[0,2,6],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"botWin":0.58}
    ] },
    { name: "Sugar Dust", hint: "dust", levels: [
      {"id":"sd1","sweets":"cookie donut mint cupcake","moves":10,"seed":2940,"goals":[{"t":"dust"}],"stars":[0,5,8],"dust":["00000000","00000000","00000000","00000000","00000000","11111111","11111111","00000000"],"botWin":0.92},
      {"id":"sd2","sweets":"donut mint cotton bear","moves":12,"seed":3037,"goals":[{"t":"dust"}],"stars":[0,5,7],"dust":["11000011","11000011","00000000","00000000","00000000","00000000","11000011","11000011"],"botWin":0.88},
      {"id":"sd3","sweets":"cookie cupcake cotton bear","moves":10,"seed":3134,"goals":[{"t":"dust"},{"t":"collect","k":"bear","n":30}],"stars":[0,3,5],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"botWin":0.88},
      {"id":"sd4","sweets":"donut mint cotton bear","moves":11,"seed":3231,"goals":[{"t":"dust"}],"stars":[0,4,7],"dust":["00000000","00000000","00000000","00000000","00000000","00000000","11111111","12222221"],"botWin":0.72},
      {"id":"sd5","sweets":"cookie donut cupcake cotton","moves":9,"seed":3328,"goals":[{"t":"dust"}],"stars":[0,2,4],"dust":["10101010","01010101","10101010","01010101","10101010","01010101","10101010","01010101"],"botWin":0.47}
    ] },
    { name: "Mix 1", hint: "combo", levels: [
      {"id":"m1a","sweets":"donut mint cotton bear","moves":7,"seed":3425,"goals":[{"t":"dust"}],"stars":[0,3,4],"shape":["####....","#####...","######..","#######.","########","########","########","########"],"dust":["00000000","01111110","01000010","01000010","01000010","01000010","01111110","00000000"],"specials":[{"i":35,"s":"row"},{"i":36,"s":"bomb"}],"teach":"combo","teachMove":{"a":35,"b":36},"botWin":0.85},
      {"id":"m1b","sweets":"cookie donut mint cupcake","moves":22,"seed":3522,"goals":[{"t":"score","n":13200}],"stars":[13200,17200,23200],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"botWin":0.75},
      {"id":"m1c","sweets":"cookie cupcake cotton bear","moves":13,"seed":3619,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":5}],"stars":[0,4,7],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"botWin":0.78},
      {"id":"m1d","sweets":"donut mint cotton bear","moves":20,"seed":3716,"goals":[{"t":"collect","k":"cotton","n":25},{"t":"collect","k":"mint","n":25}],"stars":[0,5,8],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"botWin":0.83},
      {"id":"m1e","sweets":"cookie donut mint gumdrop cupcake","moves":22,"seed":3813,"goals":[{"t":"dust"},{"t":"collect","k":"cupcake","n":25}],"stars":[0,2,6],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"botWin":0.48}
    ] }
  ];
  var TRAIL = [];
  var Levels = { stages: STAGES, trail: TRAIL };
  if (typeof module !== 'undefined' && module.exports) module.exports = Levels; else root.Levels = Levels;
})(this);
