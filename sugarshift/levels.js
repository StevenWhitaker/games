/*
 * Sweet Tooth levels, written by tools/tune_levels.js from tools/levels_design.js (edit that, not this).
 * STAGES: 5 levels each; the 5th is the challenge. TRAIL lists the level ids on Sweet Tooth Trail,
 * in order; every level is in Sweet Tooth Beta. botWin: how often the tuning bot won.
 */
(function (root) {
  var STAGES = [
    { name: "First Bites", hint: "swap", levels: [
      {"id":"fb1","sweets":"cookie donut mint gumdrop cupcake","moves":12,"seed":1000,"goals":[{"t":"score","n":9700}],"stars":[9700,18900,26500],"teach":"match","teachMove":{"a":1,"b":9},"botWin":0.94},
      {"id":"fb2","sweets":"cookie donut mint gumdrop cupcake","moves":13,"seed":1097,"goals":[{"t":"collect","k":"donut","n":30}],"stars":[0,3,5],"botWin":0.93},
      {"id":"fb3","sweets":"cookie donut mint gumdrop cupcake","moves":10,"seed":1194,"goals":[{"t":"collect","k":"cupcake","n":35},{"t":"collect","k":"mint","n":35}],"stars":[0,3,5],"botWin":0.85},
      {"id":"fb4","sweets":"cookie donut mint gumdrop cupcake","moves":15,"seed":1291,"goals":[{"t":"score","n":12000}],"stars":[12000,21500,29100],"botWin":0.8},
      {"id":"fb5","sweets":"cookie donut mint gumdrop cupcake","moves":16,"seed":1388,"goals":[{"t":"collect","k":"cookie","n":45},{"t":"collect","k":"gumdrop","n":45},{"t":"collect","k":"donut","n":45}],"stars":[0,1,5],"botWin":0.6}
    ] },
    { name: "Twist Sticks", hint: "stick", levels: [
      {"id":"ts1","sweets":"donut mint cupcake cotton bear","moves":7,"seed":1486,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,4,5],"teach":"stick","teachMove":{"a":13,"b":14},"botWin":0.98},
      {"id":"ts2","sweets":"donut mint cupcake cotton bear","moves":15,"seed":1582,"goals":[{"t":"collect","k":"bear","n":35}],"stars":[0,2,5],"botWin":0.76},
      {"id":"ts3","sweets":"donut mint cupcake cotton bear","moves":13,"seed":1679,"goals":[{"t":"make","s":"stick","n":5},{"t":"collect","k":"cotton","n":30}],"stars":[0,3,5],"botWin":0.84},
      {"id":"ts4","sweets":"donut mint cupcake cotton bear","moves":18,"seed":1776,"goals":[{"t":"score","n":10400}],"stars":[10400,19300,26100],"botWin":0.74},
      {"id":"ts5","sweets":"donut mint cupcake cotton bear","moves":13,"seed":1873,"goals":[{"t":"make","s":"stick","n":7},{"t":"collect","k":"donut","n":60}],"stars":[0,2,3],"botWin":0.52}
    ] },
    { name: "Flames & Crystals", hint: "bomb", levels: [
      {"id":"fc1","sweets":"cookie gumdrop cupcake cotton bear","moves":13,"seed":1971,"goals":[{"t":"make","s":"bomb","n":3}],"stars":[0,7,9],"teach":"bomb","teachMove":{"a":49,"b":57},"botWin":0.93},
      {"id":"fc2","sweets":"cookie gumdrop cupcake cotton bear","moves":14,"seed":2073,"goals":[{"t":"make","s":"crystal","n":2}],"stars":[0,11,12],"teach":"crystal","teachMove":{"a":5,"b":13},"botWin":0.94},
      {"id":"fc3","sweets":"cookie gumdrop cupcake cotton bear","moves":16,"seed":2164,"goals":[{"t":"collect","k":"cookie","n":50},{"t":"collect","k":"bear","n":50}],"stars":[0,4,6],"botWin":0.86},
      {"id":"fc4","sweets":"cookie donut mint gumdrop cupcake cotton","moves":20,"seed":2261,"goals":[{"t":"score","n":8300}],"stars":[8300,11700,15400],"botWin":0.7},
      {"id":"fc5","sweets":"cookie gumdrop cupcake cotton bear","moves":15,"seed":2358,"goals":[{"t":"make","s":"bomb","n":3},{"t":"make","s":"crystal","n":1},{"t":"collect","k":"cotton","n":40}],"stars":[0,3,6],"botWin":0.57}
    ] },
    { name: "Shaped Boards", hint: "shape", levels: [
      {"id":"sb1","sweets":"cookie donut mint gumdrop cupcake","moves":18,"seed":2455,"goals":[{"t":"collect","k":"mint","n":12}],"stars":[0,4,9],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"botWin":0.8},
      {"id":"sb2","sweets":"cookie donut mint gumdrop cupcake","moves":18,"seed":2552,"goals":[{"t":"score","n":3400}],"stars":[3400,5700,8300],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"botWin":0.76},
      {"id":"sb3","sweets":"donut mint cupcake cotton bear","moves":20,"seed":2649,"goals":[{"t":"collect","k":"cotton","n":25},{"t":"make","s":"stick","n":2}],"stars":[0,5,9],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"botWin":0.78},
      {"id":"sb4","sweets":"cookie gumdrop cupcake cotton bear","moves":19,"seed":2746,"goals":[{"t":"collect","k":"gumdrop","n":45},{"t":"collect","k":"cupcake","n":45}],"stars":[0,2,6],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"botWin":0.74},
      {"id":"sb5","sweets":"cookie donut mint gumdrop cupcake cotton","moves":26,"seed":2843,"goals":[{"t":"collect","k":"donut","n":20},{"t":"make","s":"bomb","n":1}],"stars":[0,5,10],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"botWin":0.52}
    ] },
    { name: "Sugar Dust", hint: "dust", levels: [
      {"id":"sd1","sweets":"cookie donut mint gumdrop cupcake","moves":14,"seed":2940,"goals":[{"t":"dust"}],"stars":[0,7,8],"dust":["00000000","00000000","00000000","00000000","00000000","11111111","11111111","00000000"],"botWin":0.85},
      {"id":"sd2","sweets":"donut mint cupcake cotton bear","moves":15,"seed":3037,"goals":[{"t":"dust"}],"stars":[0,5,7],"dust":["11000011","11000011","00000000","00000000","00000000","00000000","11000011","11000011"],"botWin":0.85},
      {"id":"sd3","sweets":"cookie gumdrop cupcake cotton bear","moves":14,"seed":3134,"goals":[{"t":"dust"},{"t":"collect","k":"bear","n":30}],"stars":[0,3,5],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"botWin":0.75},
      {"id":"sd4","sweets":"donut mint cupcake cotton bear","moves":19,"seed":3231,"goals":[{"t":"dust"}],"stars":[0,4,7],"dust":["00000000","00000000","00000000","00000000","00000000","00000000","11111111","12222221"],"botWin":0.75},
      {"id":"sd5","sweets":"cookie donut mint cupcake cotton bear","moves":26,"seed":3328,"goals":[{"t":"dust"}],"stars":[0,6,12],"dust":["10101010","01010101","10101010","01010101","10101010","01010101","10101010","01010101"],"botWin":0.43}
    ] },
    { name: "Mix 1", hint: "combo", levels: [
      {"id":"m1a","sweets":"donut mint cupcake cotton bear","moves":13,"seed":3425,"goals":[{"t":"dust"}],"stars":[0,4,8],"shape":["####....","#####...","######..","#######.","########","########","########","########"],"dust":["00000000","01111110","01000010","01000010","01000010","01000010","01111110","00000000"],"specials":[{"i":35,"s":"row"},{"i":36,"s":"bomb"}],"teach":"combo","teachMove":{"a":35,"b":36},"botWin":0.76},
      {"id":"m1b","sweets":"cookie donut mint gumdrop cupcake cotton","moves":22,"seed":3522,"goals":[{"t":"score","n":3100}],"stars":[3100,4000,5500],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"botWin":0.64},
      {"id":"m1c","sweets":"cookie gumdrop cupcake cotton bear","moves":9,"seed":3619,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":5}],"stars":[0,4,5],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"botWin":0.58},
      {"id":"m1d","sweets":"cookie donut mint cupcake cotton bear","moves":27,"seed":3716,"goals":[{"t":"collect","k":"cotton","n":14},{"t":"collect","k":"mint","n":14}],"stars":[0,3,7],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"botWin":0.68},
      {"id":"m1e","sweets":"cookie donut mint gumdrop cupcake cotton","moves":29,"seed":3813,"goals":[{"t":"dust"},{"t":"collect","k":"cupcake","n":25}],"stars":[0,4,9],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"dust":["00000000","00000000","00111100","00122100","00122100","00111100","00000000","00000000"],"botWin":0.5}
    ] }
  ];
  var TRAIL = [];
  var Levels = { stages: STAGES, trail: TRAIL };
  if (typeof module !== 'undefined' && module.exports) module.exports = Levels; else root.Levels = Levels;
})(this);
