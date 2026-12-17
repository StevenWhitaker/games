/*
 * Sweet Tooth levels, written by tools/tune_levels.js from tools/levels_design.js (edit that, not this).
 * STAGES: 5 levels each; the 5th is the challenge. TRAIL lists the level ids on Sweet Tooth Trail,
 * in order; Sweet Tooth Beta has the rest. firstTry: the player bot's chance of 1, 2 and 3 stars on a first try.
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
    ] },
    { name: "Big Combos", hint: "combo3", levels: [
      {"id":"bc1","sweets":"cookie donut gumdrop cupcake","moves":18,"seed":3910,"goals":[{"t":"score","n":12300}],"stars":[12300,18200,24800],"specials":[{"i":35,"s":"bomb"},{"i":36,"s":"bomb"}],"start":["bomb"],"boost":["bomb"],"teach":"combo","teachMove":{"a":35,"b":36},"firstTry":[0.95,0.81,0.6]},
      {"id":"bc2","sweets":"cookie gumdrop cupcake bear","moves":20,"seed":4007,"goals":[{"t":"collect","k":"bear","n":115},{"t":"use","s":"crystal","n":3}],"stars":[0,5,7],"specials":[{"i":35,"s":"crystal"},{"i":36,"s":"row"}],"hint":"combo4","teach":"combo","teachMove":{"a":35,"b":36},"firstTry":[0.72,0.49,0.33]},
      {"id":"bc3","sweets":"cookie donut cupcake cotton","moves":22,"seed":4104,"goals":[{"t":"make","s":"crystal","n":2},{"t":"collect","k":"cotton","n":50}],"stars":[0,8,12],"start":["stick","bomb"],"firstTry":[0.73,0.51,0.32]},
      {"id":"bc4","sweets":"donut mint cotton bear","moves":20,"seed":4201,"goals":[{"t":"score","n":33100}],"stars":[33100,40300,48500],"specials":[{"i":35,"s":"crystal"},{"i":36,"s":"crystal"}],"start":["crystal"],"boost":["crystal"],"teach":"combo","teachMove":{"a":35,"b":36},"firstTry":[0.7,0.5,0.3]},
      {"id":"bc5","sweets":"cookie cupcake cotton bear","moves":24,"seed":4298,"goals":[{"t":"make","s":"bomb","n":10},{"t":"use","s":"crystal","n":5},{"t":"collect","k":"bear","n":100}],"stars":[0,7,14],"start":["bomb","bomb","crystal"],"firstTry":[0.41,0.21,0.05]}
    ] },
    { name: "Sugar Sweep", hint: "sweep", levels: [
      {"id":"td1","sweets":"cookie donut mint cupcake","moves":19,"seed":4395,"goals":[{"t":"dust"}],"stars":[0,5,9],"dust":["00000000","00100100","00100100","00100100","00200200","00200200","00200200","00000000"],"specials":[{"i":58,"s":"col"},{"i":61,"s":"col"}],"firstTry":[0.95,0.8,0.58]},
      {"id":"td2","sweets":"cookie donut gumdrop cupcake","moves":17,"seed":4492,"goals":[{"t":"score","n":16900},{"t":"dust"}],"stars":[16900,24000,30700],"dust":["00000000","00000000","00000000","00000000","22222222","22222222","00000000","00000000"],"specials":[{"i":32,"s":"row"},{"i":47,"s":"row"}],"firstTry":[0.7,0.5,0.3]},
      {"id":"td3","sweets":"cookie gumdrop cupcake bear","moves":21,"seed":4589,"goals":[{"t":"dust"},{"t":"collect","k":"cupcake","n":30}],"stars":[0,4,8],"dust":["20000002","02000020","00200200","00022000","00022000","00200200","02000020","20000002"],"start":["bomb","bomb"],"firstTry":[0.66,0.52,0.31]},
      {"id":"td4","sweets":"donut mint cotton bear","moves":19,"seed":4686,"goals":[{"t":"dust"}],"stars":[0,4,7],"dust":["22222222","11111111","00000000","00000000","00000000","00000000","00000000","00000000"],"start":["stick","stick","stick"],"firstTry":[0.71,0.53,0.33]},
      {"id":"td5","sweets":"cookie cupcake cotton bear","moves":23,"seed":4783,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":3}],"stars":[0,6,12],"dust":["22222222","20000002","20000002","20000002","20000002","20000002","20000002","22222222"],"firstTry":[0.46,0.21,0.06]}
    ] },
    { name: "Tricky Shapes", levels: [
      {"id":"sh1","sweets":"cookie donut mint cupcake","moves":18,"seed":4880,"goals":[{"t":"collect","k":"donut","n":30}],"stars":[0,4,6],"shape":["########","########","########","###..###","##....##","##....##","##....##","##....##"],"firstTry":[0.97,0.78,0.61]},
      {"id":"sh2","sweets":"cookie donut cupcake cotton","moves":20,"seed":4977,"goals":[{"t":"score","n":5100}],"stars":[5100,6100,7500],"shape":["########","#..##..#","#..##..#","########","########","#..##..#","#..##..#","########"],"firstTry":[0.71,0.52,0.31]},
      {"id":"sh3","sweets":"donut mint cotton bear","moves":20,"seed":5074,"goals":[{"t":"collect","k":"mint","n":25},{"t":"make","s":"stick","n":3}],"stars":[0,5,8],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"firstTry":[0.8,0.5,0.26]},
      {"id":"sh4","sweets":"cookie donut gumdrop cupcake","moves":20,"seed":5171,"goals":[{"t":"dust"}],"stars":[0,5,8],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"dust":["00000000","00000000","00000000","00000000","00111100","00111100","00222200","00222200"],"firstTry":[0.69,0.48,0.32]},
      {"id":"sh5","sweets":"cookie gumdrop cupcake bear","moves":24,"seed":5268,"goals":[{"t":"collect","k":"gumdrop","n":65},{"t":"collect","k":"cookie","n":65},{"t":"use","s":"bomb","n":4}],"stars":[0,4,8],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"start":["bomb","bomb"],"firstTry":[0.42,0.18,0.05]}
    ] },
    { name: "Bakery Finale", levels: [
      {"id":"bf1","sweets":"cookie donut mint cupcake","moves":20,"seed":5365,"goals":[{"t":"score","n":8000}],"stars":[8000,10900,14100],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"start":["stick","bomb","crystal"],"boost":["stick","bomb","crystal"],"firstTry":[0.95,0.81,0.6]},
      {"id":"bf2","sweets":"cookie cupcake cotton bear","moves":15,"seed":5462,"goals":[{"t":"dust"},{"t":"collect","k":"cotton","n":25}],"stars":[0,4,6],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","01111110","01000010","01000010","01000010","01000010","01111110","00000000"],"firstTry":[0.74,0.49,0.33]},
      {"id":"bf3","sweets":"cookie donut gumdrop cupcake","moves":24,"seed":5559,"goals":[{"t":"collect","k":"cookie","n":45},{"t":"collect","k":"donut","n":45},{"t":"collect","k":"cupcake","n":45},{"t":"make","s":"crystal","n":1}],"stars":[0,9,12],"shape":["####....","#####...","######..","#######.","########","########","########","########"],"firstTry":[0.79,0.48,0.28]},
      {"id":"bf4","sweets":"donut mint cotton bear","moves":29,"seed":5656,"goals":[{"t":"score","n":7800},{"t":"dust"}],"stars":[7800,9600,11500],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"dust":["00000000","00000000","00000000","11111111","12222221","00000000","00000000","00000000"],"firstTry":[0.7,0.5,0.31]},
      {"id":"bf5","sweets":"cookie donut mint gumdrop cupcake","moves":22,"seed":5753,"goals":[{"t":"dust"},{"t":"collect","k":"cupcake","n":25},{"t":"use","s":"crystal","n":1}],"stars":[0,4,8],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"dust":["00000000","00000000","00222200","00211200","00211200","00222200","00000000","00000000"],"start":["crystal"],"firstTry":[0.48,0.2,0.04]}
    ] }
  ];
  var TRAIL = ["fb1","fb2","fb3","fb4","fb5","ts1","ts2","ts3","ts4","ts5","fc1","fc2","fc3","fc4","fc5","sb1","sb2","sb3","sb4","sb5","sd1","sd2","sd3","sd4","sd5","m1a","m1b","m1c","m1d","m1e","bc1","bc2","bc3","bc4","bc5","td1","td2","td3","td4","td5","sh1","sh2","sh3","sh4","sh5","bf1","bf2","bf3","bf4","bf5"];
  var Levels = { stages: STAGES, trail: TRAIL };
  if (typeof module !== 'undefined' && module.exports) module.exports = Levels; else root.Levels = Levels;
})(this);
