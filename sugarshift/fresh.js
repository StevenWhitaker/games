/*
 * Fresh Batch levels, written by tools/make_fresh.js (made at random and tuned; run that to change them).
 * BATCHES: 122 batches of 6 (5 regular levels and a challenge), DOZENS: 61 baker's dozens, a two-year cycle
 * counted from START (day 0). firstTry: the player bot's chance of 1, 2 and 3 stars on a first try (at 30% skill).
 */
(function (root) {
  var BATCHES = [
    [
      {"sweets":"mint cupcake cotton bear","moves":16,"seed":200000,"goals":[{"t":"collect","k":"cupcake","n":30}],"stars":[0,4,7],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"firstTry":[0.74,0.36,0.18]},
      {"sweets":"cookie donut mint cupcake bear","moves":16,"seed":305738,"goals":[{"t":"score","n":2300},{"t":"collect","k":"mint","n":20}],"stars":[2300,2800,3300],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.56,0.31,0.17]},
      {"sweets":"donut cupcake cotton bear","moves":20,"seed":202018,"goals":[{"t":"score","n":27500}],"stars":[27500,35100,42700],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"cookie donut mint cupcake bear","moves":33,"seed":307756,"goals":[{"t":"dust"}],"stars":[0,10,16],"dust":["11100000","11100000","11100000","00000000","00000000","00000000","11111111","11111111"],"start":["bomb","stick"],"firstTry":[0.67,0.4,0.2]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":16,"seed":204036,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,6,9],"firstTry":[0.71,0.4,0.19]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":24,"seed":205045,"goals":[{"t":"make","s":"stick","n":10}],"stars":[0,4,9],"start":["bomb","stick"],"firstTry":[0.42,0.22,0.05]}
    ],
    [
      {"sweets":"mint gumdrop cupcake cotton bear","moves":18,"seed":310783,"goals":[{"t":"make","s":"bomb","n":2}],"stars":[0,7,11],"firstTry":[0.72,0.42,0.17]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":20,"seed":311792,"goals":[{"t":"collect","k":"mint","n":20}],"stars":[0,4,7],"shape":["########","########","########","###..###","###..###","########","########","########"],"start":["bomb","stick"],"firstTry":[0.79,0.51,0.28]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":19,"seed":312801,"goals":[{"t":"score","n":6300},{"t":"dust"}],"stars":[6300,9500,13000],"dust":["00000000","01000010","01000010","01000010","01000010","00000000","00000000","00000000"],"boost":["stick","bomb","crystal"],"firstTry":[0.66,0.41,0.2]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":32,"seed":209081,"goals":[{"t":"score","n":4600},{"t":"collect","k":"gumdrop","n":20}],"stars":[4600,5300,6200],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"firstTry":[0.65,0.41,0.21]},
      {"sweets":"cookie mint gumdrop cotton","moves":16,"seed":314819,"goals":[{"t":"collect","k":"mint","n":75}],"stars":[0,3,5],"start":["stick","stick"],"firstTry":[0.59,0.31,0.15]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":26,"seed":525286,"goals":[{"t":"collect","k":"cotton","n":35},{"t":"make","s":"stick","n":5}],"stars":[0,5,8],"firstTry":[0.52,0.22,0.07]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":35,"seed":316837,"goals":[{"t":"score","n":6600},{"t":"dust"}],"stars":[6600,8300,9900],"dust":["11111111","11111111","00000000","00000000","00000000","00000000","00000000","00000000"],"firstTry":[0.56,0.32,0.15]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":22,"seed":317846,"goals":[{"t":"make","s":"bomb","n":3}],"stars":[0,10,15],"start":["crystal","stick"],"firstTry":[0.79,0.49,0.28]},
      {"sweets":"cookie donut mint cupcake cotton","moves":30,"seed":318855,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":3}],"stars":[0,10,14],"dust":["00000001","00000010","00000100","00001000","00010000","00100000","01000000","10000000"],"firstTry":[0.71,0.39,0.22]},
      {"sweets":"mint gumdrop cupcake cotton","moves":18,"seed":215135,"goals":[{"t":"score","n":12000}],"stars":[12000,16700,22200],"shape":["########","########","########","###..###","###..###","########","########","########"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":20,"seed":530331,"goals":[{"t":"collect","k":"mint","n":40}],"stars":[0,3,6],"firstTry":[0.66,0.41,0.17]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":23,"seed":321882,"goals":[{"t":"score","n":7200},{"t":"collect","k":"cotton","n":30}],"stars":[7200,8800,10800],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"start":["crystal"],"firstTry":[0.41,0.2,0.06]}
    ],
    [
      {"sweets":"donut mint gumdrop cotton bear","moves":17,"seed":218162,"goals":[{"t":"score","n":7100}],"stars":[7100,9100,11000],"firstTry":[0.55,0.32,0.15]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":21,"seed":219171,"goals":[{"t":"collect","k":"bear","n":15}],"stars":[0,5,8],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.75,0.39,0.21]},
      {"sweets":"cookie donut mint bear","moves":10,"seed":220180,"goals":[{"t":"dust"}],"stars":[0,4,6],"dust":["10000001","01000010","00100100","00011000","00011000","00100100","01000010","10000001"],"firstTry":[0.72,0.42,0.23]},
      {"sweets":"cookie mint gumdrop bear","moves":10,"seed":221189,"goals":[{"t":"score","n":13800},{"t":"collect","k":"cookie","n":30}],"stars":[13800,21300,28700],"boost":["crystal"],"firstTry":[0.65,0.41,0.2]},
      {"sweets":"cookie donut gumdrop cotton","moves":18,"seed":326927,"goals":[{"t":"make","s":"bomb","n":9}],"stars":[0,6,9],"firstTry":[0.82,0.5,0.28]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":20,"seed":223207,"goals":[{"t":"dust"}],"stars":[0,6,12],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"dust":["11111100","10000000","00000000","00000000","00000000","00000000","00000000","00000000"],"start":["bomb"],"firstTry":[0.45,0.21,0.05]}
    ],
    [
      {"sweets":"cookie mint cupcake cotton","moves":19,"seed":224216,"goals":[{"t":"score","n":4600}],"stars":[4600,6000,7400],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"firstTry":[0.56,0.31,0.15]},
      {"sweets":"cookie donut cupcake cotton bear","moves":34,"seed":329954,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":3}],"stars":[0,9,15],"dust":["00000000","00000000","00220000","00220000","00000000","00000000","11000000","11000000"],"start":["bomb","stick"],"firstTry":[0.69,0.41,0.21]},
      {"sweets":"cookie donut cupcake bear","moves":20,"seed":226234,"goals":[{"t":"collect","k":"cupcake","n":100}],"stars":[0,4,7],"firstTry":[0.67,0.4,0.22]},
      {"sweets":"cookie donut mint cotton","moves":25,"seed":227243,"goals":[{"t":"score","n":7800},{"t":"make","s":"bomb","n":2}],"stars":[7800,10200,12600],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.67,0.41,0.2]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":19,"seed":228252,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,6,9],"start":["stick"],"firstTry":[0.75,0.51,0.33]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":17,"seed":229261,"goals":[{"t":"make","s":"stick","n":5},{"t":"collect","k":"cupcake","n":30},{"t":"dust"}],"stars":[0,3,7],"dust":["11000000","11000000","00000000","00000000","00000000","00000000","11000000","11000000"],"start":["crystal","bomb","crystal"],"firstTry":[0.42,0.19,0.04]}
    ],
    [
      {"sweets":"cookie donut mint cupcake","moves":18,"seed":230270,"goals":[{"t":"score","n":27600}],"stars":[27600,36500,45000],"boost":["stick"],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"donut gumdrop cotton bear","moves":12,"seed":231279,"goals":[{"t":"score","n":5200},{"t":"collect","k":"gumdrop","n":20}],"stars":[5200,7200,10700],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"boost":["crystal"],"firstTry":[0.65,0.41,0.2]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":18,"seed":232288,"goals":[{"t":"make","s":"stick","n":5}],"stars":[0,5,8],"shape":["####....","#####...","######..","#######.","########","########","########","########"],"firstTry":[0.64,0.33,0.14]},
      {"sweets":"cookie donut mint cupcake bear","moves":18,"seed":338026,"goals":[{"t":"collect","k":"cookie","n":45},{"t":"collect","k":"bear","n":45}],"stars":[0,4,6],"start":["bomb","bomb"],"firstTry":[0.72,0.4,0.23]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":36,"seed":234306,"goals":[{"t":"dust"}],"stars":[0,12,17],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"dust":["00000000","00000000","01101000","01011001","01001001","01001100","00000000","00000000"],"start":["stick","stick"],"firstTry":[0.69,0.39,0.21]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":17,"seed":235315,"goals":[{"t":"dust"},{"t":"collect","k":"gumdrop","n":30},{"t":"collect","k":"mint","n":30}],"stars":[0,3,7],"dust":["00000000","00000000","10010010","10010010","10010010","10010010","00000000","00000000"],"start":["crystal"],"firstTry":[0.35,0.19,0.05]}
    ],
    [
      {"sweets":"cookie mint cupcake bear","moves":14,"seed":445782,"goals":[{"t":"dust"}],"stars":[0,5,7],"dust":["00000000","00002200","02200000","00022000","00000000","00000000","00000000","22000000"],"firstTry":[0.6,0.28,0.14]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":23,"seed":342062,"goals":[{"t":"make","s":"bomb","n":3},{"t":"collect","k":"mint","n":35}],"stars":[0,9,14],"start":["stick","stick"],"firstTry":[0.71,0.43,0.18]},
      {"sweets":"cookie donut mint cotton bear","moves":18,"seed":238342,"goals":[{"t":"collect","k":"bear","n":30}],"stars":[0,4,6],"start":["stick","stick"],"firstTry":[0.73,0.37,0.21]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":21,"seed":344080,"goals":[{"t":"make","s":"stick","n":6}],"stars":[0,7,11],"firstTry":[0.84,0.52,0.31]},
      {"sweets":"donut mint gumdrop cotton","moves":18,"seed":240360,"goals":[{"t":"score","n":10200}],"stars":[10200,14100,16700],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"donut gumdrop cupcake bear","moves":23,"seed":346098,"goals":[{"t":"score","n":12200},{"t":"make","s":"bomb","n":3}],"stars":[12200,15200,19200],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"firstTry":[0.4,0.2,0.06]}
    ],
    [
      {"sweets":"cookie mint gumdrop cupcake bear","moves":17,"seed":347107,"goals":[{"t":"dust"}],"stars":[0,8,11],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00000000","00000000","00000000","00002220","00002220","00002220","00000000","00000000"],"firstTry":[0.65,0.3,0.15]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":21,"seed":243387,"goals":[{"t":"score","n":3400}],"stars":[3400,4200,5200],"start":["bomb","stick"],"firstTry":[0.67,0.41,0.21]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":22,"seed":453854,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,7,10],"shape":["########","########",".######.","########","########",".######.","########","########"],"firstTry":[0.67,0.39,0.22]},
      {"sweets":"donut mint gumdrop cotton bear","moves":13,"seed":245405,"goals":[{"t":"score","n":4500},{"t":"collect","k":"mint","n":25}],"stars":[4500,6300,7200],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"start":["bomb"],"firstTry":[0.75,0.51,0.32]},
      {"sweets":"donut gumdrop cupcake cotton","moves":20,"seed":246414,"goals":[{"t":"collect","k":"cupcake","n":115},{"t":"collect","k":"gumdrop","n":115}],"stars":[0,3,5],"firstTry":[0.59,0.39,0.23]},
      {"sweets":"donut mint gumdrop cupcake","moves":18,"seed":247423,"goals":[{"t":"collect","k":"donut","n":145}],"stars":[0,3,7],"start":["bomb","bomb","crystal"],"firstTry":[0.39,0.23,0.04]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop","moves":21,"seed":248432,"goals":[{"t":"make","s":"crystal","n":3}],"stars":[0,9,13],"start":["bomb"],"firstTry":[0.77,0.51,0.31]},
      {"sweets":"cookie donut mint cotton bear","moves":18,"seed":249441,"goals":[{"t":"collect","k":"donut","n":20},{"t":"collect","k":"cotton","n":20}],"stars":[0,4,6],"shape":["..####..","..####..","..####..","..####..",".######.",".######.","########","########"],"firstTry":[0.75,0.38,0.2]},
      {"sweets":"cookie donut mint gumdrop bear","moves":24,"seed":564637,"goals":[{"t":"make","s":"bomb","n":3},{"t":"collect","k":"mint","n":30}],"stars":[0,5,9],"firstTry":[0.61,0.4,0.21]},
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":26,"seed":356188,"goals":[{"t":"score","n":6300},{"t":"make","s":"stick","n":4}],"stars":[6300,8200,9700],"shape":["########","########","########","###..###","###..###","########","########","########"],"firstTry":[0.56,0.3,0.15]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":11,"seed":252468,"goals":[{"t":"dust"}],"stars":[0,4,5],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"dust":["00000000","00000000","00000000","00011100","00011100","00011100","00000000","00000000"],"firstTry":[0.71,0.36,0.25]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":28,"seed":253477,"goals":[{"t":"score","n":15600},{"t":"make","s":"crystal","n":1}],"stars":[15600,20400,27400],"firstTry":[0.41,0.2,0.05]}
    ],
    [
      {"sweets":"donut mint cotton bear","moves":11,"seed":254486,"goals":[{"t":"score","n":13300},{"t":"make","s":"bomb","n":3}],"stars":[13300,21200,31000],"start":["bomb","stick"],"firstTry":[0.75,0.51,0.3]},
      {"sweets":"donut mint gumdrop cotton","moves":16,"seed":255495,"goals":[{"t":"score","n":25400}],"stars":[25400,34800,47500],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"mint gumdrop cotton bear","moves":21,"seed":256504,"goals":[{"t":"score","n":42500}],"stars":[42500,53100,65000],"boost":["stick"],"firstTry":[0.56,0.3,0.15]},
      {"sweets":"donut gumdrop cupcake bear","moves":14,"seed":362242,"goals":[{"t":"dust"},{"t":"collect","k":"cupcake","n":30}],"stars":[0,4,6],"dust":["00011111","00000001","00000001","00000001","00000001","00000000","00000000","00000000"],"firstTry":[0.73,0.43,0.23]},
      {"sweets":"donut mint cupcake bear","moves":17,"seed":258522,"goals":[{"t":"collect","k":"bear","n":100}],"stars":[0,3,5],"firstTry":[0.61,0.4,0.23]},
      {"sweets":"cookie donut gumdrop cotton","moves":27,"seed":364260,"goals":[{"t":"score","n":44600},{"t":"make","s":"stick","n":3},{"t":"dust"}],"stars":[44600,54300,75600],"shape":["########","########",".######.","########","########",".######.","########","########"],"dust":["22000000","22000000","02000000","22000000","22000000","02000000","22222222","22222222"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie mint gumdrop bear","moves":18,"seed":260540,"goals":[{"t":"score","n":34100}],"stars":[34100,45200,51900],"start":["bomb","bomb"],"firstTry":[0.56,0.3,0.15]},
      {"sweets":"donut gumdrop cupcake cotton","moves":11,"seed":261549,"goals":[{"t":"score","n":10900},{"t":"make","s":"bomb","n":3}],"stars":[10900,16900,21700],"firstTry":[0.75,0.51,0.31]},
      {"sweets":"donut mint gumdrop cupcake","moves":21,"seed":472016,"goals":[{"t":"collect","k":"gumdrop","n":60},{"t":"make","s":"stick","n":9}],"stars":[0,4,6],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"firstTry":[0.68,0.36,0.21]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":35,"seed":263567,"goals":[{"t":"score","n":6600},{"t":"collect","k":"donut","n":35}],"stars":[6600,8000,9600],"start":["stick","bomb"],"firstTry":[0.66,0.41,0.2]},
      {"sweets":"mint gumdrop cotton bear","moves":14,"seed":264576,"goals":[{"t":"dust"}],"stars":[0,3,6],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00000000","00000000","00000000","02000020","02000020","02000020","02000020","00000000"],"start":["bomb"],"firstTry":[0.64,0.41,0.17]},
      {"sweets":"donut mint gumdrop cupcake","moves":21,"seed":265585,"goals":[{"t":"collect","k":"mint","n":150},{"t":"collect","k":"cupcake","n":150}],"stars":[0,4,8],"firstTry":[0.44,0.19,0.05]}
    ],
    [
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":38,"seed":266594,"goals":[{"t":"score","n":6200},{"t":"collect","k":"cotton","n":35}],"stars":[6200,7200,8500],"shape":["..####..","..####..","..####..","..####..","..####..","########","########","########"],"boost":["stick","bomb","crystal"],"firstTry":[0.65,0.41,0.21]},
      {"sweets":"cookie gumdrop cupcake bear","moves":18,"seed":477061,"goals":[{"t":"make","s":"stick","n":12},{"t":"collect","k":"cupcake","n":80}],"stars":[0,4,6],"firstTry":[0.66,0.37,0.21]},
      {"sweets":"cookie donut mint gumdrop","moves":12,"seed":268612,"goals":[{"t":"score","n":17100},{"t":"dust"}],"stars":[17100,25100,34000],"dust":["00000001","00000010","00000100","00001000","00010000","00100000","01000000","10000000"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"donut mint cupcake cotton bear","moves":27,"seed":374350,"goals":[{"t":"score","n":7900},{"t":"make","s":"stick","n":5}],"stars":[7900,10500,12300],"shape":["########","########","########","########",".#######","..######","...#####","....####"],"firstTry":[0.56,0.31,0.16]},
      {"sweets":"cookie donut mint cupcake bear","moves":13,"seed":270630,"goals":[{"t":"score","n":3400},{"t":"collect","k":"cookie","n":20}],"stars":[3400,4600,6000],"shape":["########","########","########","########","#######.","######..","#####...","####...."],"start":["bomb"],"firstTry":[0.76,0.52,0.31]},
      {"sweets":"cookie donut mint gumdrop cupcake","moves":23,"seed":271639,"goals":[{"t":"collect","k":"gumdrop","n":60},{"t":"collect","k":"mint","n":60}],"stars":[0,2,7],"start":["stick","bomb","stick"],"firstTry":[0.37,0.22,0.04]}
    ],
    [
      {"sweets":"cookie mint gumdrop bear","moves":23,"seed":272648,"goals":[{"t":"collect","k":"cookie","n":100},{"t":"make","s":"bomb","n":10}],"stars":[0,4,7],"start":["stick","stick"],"firstTry":[0.61,0.39,0.22]},
      {"sweets":"cookie donut mint gumdrop cupcake","moves":17,"seed":273657,"goals":[{"t":"score","n":7100}],"stars":[7100,8800,10500],"shape":["#####...","######..",".######.","..######","..######",".######.","######..","#####..."],"firstTry":[0.55,0.3,0.15]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":19,"seed":379395,"goals":[{"t":"dust"}],"stars":[0,4,7],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00222200","00222200","00222200","00222200","00000000","00000000"],"start":["stick","stick"],"firstTry":[0.8,0.53,0.3]},
      {"sweets":"mint gumdrop cotton bear","moves":21,"seed":275675,"goals":[{"t":"make","s":"stick","n":6}],"stars":[0,9,12],"shape":["########","#..##..#","#..##..#","########","########","#..##..#","#..##..#","########"],"start":["crystal","bomb"],"firstTry":[0.77,0.39,0.22]},
      {"sweets":"mint gumdrop cupcake bear","moves":17,"seed":381413,"goals":[{"t":"make","s":"crystal","n":2}],"stars":[0,8,11],"firstTry":[0.77,0.44,0.23]},
      {"sweets":"donut mint cupcake cotton bear","moves":29,"seed":277693,"goals":[{"t":"make","s":"bomb","n":3},{"t":"dust"},{"t":"collect","k":"cupcake","n":35}],"stars":[0,7,13],"dust":["00000001","02000020","02000120","02001020","02010020","00100000","01000000","10000000"],"start":["stick"],"firstTry":[0.51,0.18,0.04]}
    ],
    [
      {"sweets":"mint gumdrop cotton bear","moves":23,"seed":278702,"goals":[{"t":"make","s":"bomb","n":7},{"t":"collect","k":"cotton","n":70}],"stars":[0,4,7],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"firstTry":[0.65,0.36,0.19]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":26,"seed":489169,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":3}],"stars":[0,8,12],"dust":["00000000","00220220","02200000","00000000","00000000","00000000","00000000","00000000"],"firstTry":[0.72,0.4,0.23]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":22,"seed":385449,"goals":[{"t":"collect","k":"cotton","n":30}],"stars":[0,3,6],"firstTry":[0.55,0.31,0.14]},
      {"sweets":"mint gumdrop cupcake cotton","moves":17,"seed":281729,"goals":[{"t":"score","n":7300},{"t":"dust"}],"stars":[7300,10200,13900],"shape":["..####..","..####..","..####..","..####..","..####..","########","########","########"],"dust":["00000000","00000000","00100000","00010000","00001000","00000100","00000010","00000001"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie mint cupcake bear","moves":19,"seed":387467,"goals":[{"t":"collect","k":"mint","n":60}],"stars":[0,3,5],"shape":["...#####","..######",".######.","######..","######..",".######.","..######","...#####"],"firstTry":[0.72,0.46,0.29]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":16,"seed":283747,"goals":[{"t":"score","n":8200},{"t":"collect","k":"cookie","n":30}],"stars":[8200,11000,16000],"boost":["stick","bomb"],"firstTry":[0.41,0.2,0.05]}
    ],
    [
      {"sweets":"donut mint gumdrop cupcake bear","moves":13,"seed":284756,"goals":[{"t":"dust"}],"stars":[0,4,6],"dust":["10000000","01000000","00100000","00010000","00001000","00000100","00000010","00000001"],"start":["crystal"],"firstTry":[0.69,0.36,0.2]},
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":27,"seed":285765,"goals":[{"t":"score","n":5200},{"t":"collect","k":"cotton","n":25}],"stars":[5200,6600,8000],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.56,0.32,0.15]},
      {"sweets":"cookie mint gumdrop cotton","moves":20,"seed":286774,"goals":[{"t":"score","n":3500}],"stars":[3500,4700,5800],"shape":["########","#..##..#","#..##..#","########","########","#..##..#","#..##..#","########"],"firstTry":[0.76,0.5,0.31]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":23,"seed":287783,"goals":[{"t":"make","s":"stick","n":4},{"t":"collect","k":"donut","n":25}],"stars":[0,4,7],"firstTry":[0.61,0.39,0.23]},
      {"sweets":"cookie donut gumdrop cotton","moves":23,"seed":498250,"goals":[{"t":"collect","k":"cotton","n":90},{"t":"collect","k":"donut","n":90}],"stars":[0,4,8],"shape":["########","########","########","###..###","###..###","########","########","########"],"firstTry":[0.63,0.4,0.16]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":24,"seed":394530,"goals":[{"t":"collect","k":"cupcake","n":55}],"stars":[0,4,9],"firstTry":[0.47,0.2,0.04]}
    ],
    [
      {"sweets":"cookie mint gumdrop cotton bear","moves":22,"seed":604997,"goals":[{"t":"collect","k":"cotton","n":40}],"stars":[0,3,5],"firstTry":[0.51,0.29,0.16]},
      {"sweets":"cookie donut mint cupcake bear","moves":37,"seed":396548,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":2}],"stars":[0,7,13],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00111100","00010010","10010011","10010011","10010011","10000001","00000000","00111100"],"firstTry":[0.6,0.38,0.19]},
      {"sweets":"cookie donut mint cupcake bear","moves":18,"seed":292828,"goals":[{"t":"collect","k":"cupcake","n":25}],"stars":[0,4,6],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"firstTry":[0.83,0.51,0.29]},
      {"sweets":"donut mint gumdrop cupcake","moves":24,"seed":293837,"goals":[{"t":"make","s":"bomb","n":4},{"t":"collect","k":"mint","n":45}],"stars":[0,7,11],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"start":["bomb","bomb"],"firstTry":[0.72,0.4,0.19]},
      {"sweets":"cookie gumdrop cupcake cotton","moves":20,"seed":294846,"goals":[{"t":"score","n":32500}],"stars":[32500,41100,51700],"start":["stick"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":21,"seed":295855,"goals":[{"t":"collect","k":"cotton","n":35},{"t":"collect","k":"cookie","n":35}],"stars":[0,4,8],"firstTry":[0.49,0.23,0.06]}
    ],
    [
      {"sweets":"donut gumdrop cupcake bear","moves":17,"seed":296864,"goals":[{"t":"dust"}],"stars":[0,5,8],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00111100","00000000","10000001","10000001","10000001","10000001","00000000","00111100"],"firstTry":[0.7,0.39,0.22]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":33,"seed":402602,"goals":[{"t":"dust"}],"stars":[0,10,17],"dust":["00000000","00000000","10010010","10010010","10010010","10010010","00000000","00000000"],"firstTry":[0.67,0.4,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":22,"seed":298882,"goals":[{"t":"score","n":5400}],"stars":[5400,6500,7600],"firstTry":[0.57,0.31,0.16]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":20,"seed":404620,"goals":[{"t":"score","n":4000},{"t":"collect","k":"donut","n":20}],"stars":[4000,4900,6100],"start":["bomb"],"firstTry":[0.65,0.42,0.21]},
      {"sweets":"mint cupcake cotton bear","moves":22,"seed":300900,"goals":[{"t":"make","s":"crystal","n":3}],"stars":[0,10,14],"firstTry":[0.81,0.49,0.27]},
      {"sweets":"cookie donut mint gumdrop","moves":12,"seed":616096,"goals":[{"t":"score","n":20600},{"t":"make","s":"crystal","n":1}],"stars":[20600,28600,41700],"boost":["stick","bomb"],"firstTry":[0.41,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop bear","moves":17,"seed":512376,"goals":[{"t":"make","s":"bomb","n":2}],"stars":[0,8,12],"start":["stick"],"firstTry":[0.76,0.53,0.27]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":17,"seed":408656,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":5}],"stars":[0,5,7],"dust":["00001100","00101100","00101100","00101100","00101100","00001100","00001100","00001100"],"start":["crystal"],"firstTry":[0.72,0.36,0.18]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":28,"seed":304936,"goals":[{"t":"score","n":9900},{"t":"dust"}],"stars":[9900,13500,16200],"dust":["00111111","00000001","00000001","00000001","00000001","00000001","11000000","11000000"],"boost":["stick"],"firstTry":[0.56,0.3,0.15]},
      {"sweets":"donut mint gumdrop cupcake bear","moves":19,"seed":410674,"goals":[{"t":"collect","k":"bear","n":35}],"stars":[0,4,7],"firstTry":[0.73,0.42,0.19]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":35,"seed":306954,"goals":[{"t":"score","n":4200},{"t":"collect","k":"gumdrop","n":25}],"stars":[4200,4900,5500],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"start":["crystal"],"firstTry":[0.65,0.4,0.21]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":31,"seed":307963,"goals":[{"t":"score","n":5600},{"t":"collect","k":"gumdrop","n":25}],"stars":[5600,6600,8200],"firstTry":[0.4,0.21,0.06]}
    ],
    [
      {"sweets":"donut mint gumdrop bear","moves":19,"seed":623159,"goals":[{"t":"make","s":"crystal","n":3}],"stars":[0,6,10],"firstTry":[0.63,0.4,0.22]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":20,"seed":309981,"goals":[{"t":"make","s":"stick","n":5}],"stars":[0,6,9],"firstTry":[0.55,0.29,0.15]},
      {"sweets":"cookie donut mint bear","moves":11,"seed":310990,"goals":[{"t":"dust"}],"stars":[0,4,6],"dust":["11000000","11000000","00000000","00011100","00011100","00011100","11000000","11000000"],"start":["stick"],"firstTry":[0.71,0.51,0.33]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":22,"seed":311999,"goals":[{"t":"score","n":3600}],"stars":[3600,4400,5500],"firstTry":[0.68,0.41,0.2]},
      {"sweets":"donut mint cupcake cotton bear","moves":35,"seed":522466,"goals":[{"t":"collect","k":"bear","n":25},{"t":"dust"}],"stars":[0,6,9],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"dust":["00000000","00000000","00000000","00022200","00022200","00000200","00000000","00000000"],"firstTry":[0.63,0.38,0.21]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":32,"seed":628204,"goals":[{"t":"score","n":6400},{"t":"collect","k":"cotton","n":25},{"t":"dust"}],"stars":[6400,7400,9000],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00000000","00011100","00011100","00011100","00000000","00000000"],"boost":["crystal"],"firstTry":[0.41,0.21,0.05]}
    ],
    [
      {"sweets":"cookie mint cupcake bear","moves":16,"seed":419755,"goals":[{"t":"collect","k":"bear","n":50}],"stars":[0,3,5],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"start":["stick"],"firstTry":[0.71,0.42,0.24]},
      {"sweets":"gumdrop cupcake cotton bear","moves":18,"seed":316035,"goals":[{"t":"score","n":28500}],"stars":[28500,38700,49500],"boost":["crystal"],"firstTry":[0.66,0.4,0.2]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":20,"seed":421773,"goals":[{"t":"make","s":"stick","n":8}],"stars":[0,5,8],"start":["crystal"],"firstTry":[0.59,0.32,0.15]},
      {"sweets":"donut mint gumdrop bear","moves":19,"seed":318053,"goals":[{"t":"make","s":"crystal","n":2}],"stars":[0,7,11],"firstTry":[0.76,0.52,0.31]},
      {"sweets":"cookie gumdrop cupcake cotton bear","moves":30,"seed":423791,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":5}],"stars":[0,6,10],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"dust":["00000000","00022200","00022220","00022220","02222220","00220000","00000000","00000000"],"firstTry":[0.7,0.41,0.22]},
      {"sweets":"cookie gumdrop cupcake cotton","moves":10,"seed":320071,"goals":[{"t":"collect","k":"cotton","n":35},{"t":"dust"}],"stars":[0,3,6],"dust":["22222222","20000002","20000002","20000002","20000002","20000002","20000002","22222222"],"start":["stick","crystal"],"firstTry":[0.42,0.22,0.05]}
    ],
    [
      {"sweets":"donut mint gumdrop bear","moves":37,"seed":321080,"goals":[{"t":"dust"}],"stars":[0,8,16],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"dust":["22000000","22000000","00000000","00000000","00000000","00000000","00000022","00000022"],"firstTry":[0.62,0.41,0.19]},
      {"sweets":"cookie gumdrop cotton bear","moves":15,"seed":531547,"goals":[{"t":"score","n":17900},{"t":"make","s":"crystal","n":1}],"stars":[17900,25100,34400],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":37,"seed":323098,"goals":[{"t":"dust"}],"stars":[0,9,14],"dust":["22000000","22002002","02002002","02002002","02002002","00000000","00000022","00000022"],"firstTry":[0.71,0.38,0.2]},
      {"sweets":"cookie mint cupcake cotton bear","moves":18,"seed":324107,"goals":[{"t":"collect","k":"cotton","n":25}],"stars":[0,3,5],"firstTry":[0.59,0.35,0.18]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":22,"seed":325116,"goals":[{"t":"make","s":"stick","n":5},{"t":"collect","k":"gumdrop","n":35}],"stars":[0,5,7],"firstTry":[0.8,0.47,0.3]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":24,"seed":326125,"goals":[{"t":"score","n":12800}],"stars":[12800,16100,20900],"boost":["bomb"],"firstTry":[0.41,0.2,0.05]}
    ],
    [
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":19,"seed":327134,"goals":[{"t":"dust"}],"stars":[0,7,10],"shape":["#####...","######..",".######.","..######","..######",".######.","######..","#####..."],"dust":["00000000","00000000","00000000","00022200","00022200","00022200","00000000","00000000"],"firstTry":[0.74,0.37,0.18]},
      {"sweets":"mint gumdrop cotton bear","moves":10,"seed":328143,"goals":[{"t":"score","n":7600},{"t":"collect","k":"mint","n":35}],"stars":[7600,12500,17000],"start":["stick"],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"cookie mint cupcake cotton","moves":25,"seed":329152,"goals":[{"t":"score","n":15100},{"t":"dust"}],"stars":[15100,20000,24800],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"dust":["00000000","00020000","00020020","20020020","20020020","00000000","00000000","00000000"],"firstTry":[0.65,0.41,0.2]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":31,"seed":539619,"goals":[{"t":"make","s":"stick","n":5},{"t":"dust"}],"stars":[0,6,10],"dust":["00000000","00000000","00222200","00222200","00222200","00222200","00000000","00000000"],"firstTry":[0.52,0.31,0.15]},
      {"sweets":"cookie gumdrop cupcake cotton bear","moves":20,"seed":331170,"goals":[{"t":"collect","k":"cupcake","n":35}],"stars":[0,4,7],"firstTry":[0.71,0.39,0.21]},
      {"sweets":"cookie donut mint cotton bear","moves":20,"seed":436908,"goals":[{"t":"dust"},{"t":"collect","k":"bear","n":35},{"t":"make","s":"stick","n":5}],"stars":[0,3,8],"dust":["22200000","22200000","22200000","00000000","00000000","00000000","00000000","00000000"],"firstTry":[0.37,0.21,0.04]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop","moves":18,"seed":333188,"goals":[{"t":"score","n":26300}],"stars":[26300,35800,45400],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"mint gumdrop cotton bear","moves":18,"seed":334197,"goals":[{"t":"make","s":"bomb","n":8}],"stars":[0,4,7],"firstTry":[0.64,0.41,0.22]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":16,"seed":335206,"goals":[{"t":"score","n":2500}],"stars":[2500,3400,4200],"shape":["########","########","########","###..###","###..###","########","########","########"],"boost":["stick","bomb"],"firstTry":[0.57,0.3,0.15]},
      {"sweets":"mint gumdrop cupcake cotton","moves":20,"seed":336215,"goals":[{"t":"score","n":23600},{"t":"dust"}],"stars":[23600,34300,44000],"dust":["22000000","22000000","00000000","00000000","00000000","00000000","22000000","22000000"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie donut cupcake cotton bear","moves":17,"seed":337224,"goals":[{"t":"collect","k":"donut","n":15}],"stars":[0,4,6],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"firstTry":[0.7,0.39,0.22]},
      {"sweets":"cookie donut cupcake cotton bear","moves":39,"seed":442962,"goals":[{"t":"score","n":20400},{"t":"dust"},{"t":"make","s":"stick","n":5}],"stars":[20400,26100,33900],"dust":["22000000","22000000","00000000","00022200","00022200","00022200","00000022","00000022"],"start":["crystal","stick","stick"],"boost":["bomb"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut gumdrop cotton bear","moves":28,"seed":443971,"goals":[{"t":"dust"},{"t":"collect","k":"cookie","n":35}],"stars":[0,5,8],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"dust":["00000000","00000000","01001000","01022000","00022000","00001000","00000000","00000000"],"start":["bomb","bomb"],"firstTry":[0.84,0.53,0.28]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":24,"seed":340251,"goals":[{"t":"collect","k":"mint","n":35},{"t":"make","s":"stick","n":5}],"stars":[0,4,7],"firstTry":[0.68,0.4,0.2]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":20,"seed":341260,"goals":[{"t":"score","n":8100}],"stars":[8100,10700,13600],"firstTry":[0.66,0.41,0.2]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":22,"seed":342269,"goals":[{"t":"collect","k":"cookie","n":20}],"stars":[0,4,6],"firstTry":[0.67,0.3,0.17]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":37,"seed":448007,"goals":[{"t":"score","n":10800},{"t":"make","s":"bomb","n":2}],"stars":[10800,13100,15200],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"boost":["stick","bomb"],"firstTry":[0.65,0.41,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":31,"seed":344287,"goals":[{"t":"dust"}],"stars":[0,7,16],"shape":["########","########","########","###..###","###..###","########","########","########"],"dust":["02200000","02200000","02200000","02200000","02200000","02200000","02200000","02200000"],"start":["crystal"],"firstTry":[0.39,0.2,0.06]}
    ],
    [
      {"sweets":"donut mint cupcake cotton bear","moves":16,"seed":450025,"goals":[{"t":"collect","k":"mint","n":20},{"t":"dust"}],"stars":[0,4,6],"dust":["00000000","00200200","00200200","00200200","00200200","00000000","00000000","00000000"],"start":["stick"],"firstTry":[0.66,0.3,0.14]},
      {"sweets":"donut mint gumdrop bear","moves":18,"seed":660492,"goals":[{"t":"make","s":"stick","n":12}],"stars":[0,5,7],"firstTry":[0.74,0.36,0.21]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":23,"seed":347314,"goals":[{"t":"dust"}],"stars":[0,5,8],"dust":["00000000","00000000","00222200","00222200","00222200","00222200","00000000","00000000"],"start":["crystal"],"firstTry":[0.62,0.39,0.22]},
      {"sweets":"donut mint gumdrop cupcake","moves":18,"seed":557781,"goals":[{"t":"make","s":"bomb","n":8}],"stars":[0,5,8],"firstTry":[0.65,0.4,0.19]},
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":16,"seed":349332,"goals":[{"t":"score","n":3000}],"stars":[3000,3800,4500],"shape":["########","########","########","###..###","###..###","########","########","########"],"firstTry":[0.78,0.51,0.3]},
      {"sweets":"donut mint gumdrop cotton bear","moves":40,"seed":455070,"goals":[{"t":"make","s":"bomb","n":3},{"t":"dust"}],"stars":[0,10,20],"shape":["########","########","########","########","#######.","######..","#####...","####...."],"dust":["00000002","00000020","20000200","20002000","20020000","20200000","22000000","22220000"],"firstTry":[0.45,0.21,0.05]}
    ],
    [
      {"sweets":"cookie mint cupcake cotton bear","moves":22,"seed":351350,"goals":[{"t":"score","n":8100},{"t":"make","s":"bomb","n":2}],"stars":[8100,10900,14200],"firstTry":[0.75,0.51,0.31]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":23,"seed":352359,"goals":[{"t":"dust"}],"stars":[0,7,12],"dust":["11000000","11000000","00000000","00000000","00000000","00000000","11000000","11000000"],"firstTry":[0.66,0.4,0.19]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":22,"seed":353368,"goals":[{"t":"collect","k":"cookie","n":15}],"stars":[0,3,5],"shape":["########","########","########","..####..","..####..","..####..","..####..","..####.."],"firstTry":[0.62,0.31,0.17]},
      {"sweets":"donut mint cupcake cotton","moves":10,"seed":354377,"goals":[{"t":"score","n":11800},{"t":"dust"}],"stars":[11800,18200,27000],"dust":["00001100","00001100","00001100","00001100","00111100","01101100","00001100","00001100"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":19,"seed":355386,"goals":[{"t":"make","s":"stick","n":4}],"stars":[0,6,9],"start":["crystal"],"firstTry":[0.6,0.39,0.22]},
      {"sweets":"cookie donut mint gumdrop cupcake","moves":17,"seed":461124,"goals":[{"t":"make","s":"stick","n":3},{"t":"dust"}],"stars":[0,5,9],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"dust":["00000111","00000111","00000110","00022000","00022000","00000000","00000000","00000000"],"start":["bomb","stick"],"firstTry":[0.46,0.22,0.05]}
    ],
    [
      {"sweets":"cookie mint cupcake cotton bear","moves":16,"seed":357404,"goals":[{"t":"collect","k":"mint","n":35}],"stars":[0,3,6],"firstTry":[0.64,0.43,0.17]},
      {"sweets":"cookie donut mint cotton","moves":12,"seed":463142,"goals":[{"t":"make","s":"stick","n":5},{"t":"dust"}],"stars":[0,3,6],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00000000","00000000","00000000","10000000","11111111","11111111","00000000","00111000"],"start":["bomb"],"firstTry":[0.62,0.4,0.18]},
      {"sweets":"cookie mint gumdrop cotton","moves":20,"seed":359422,"goals":[{"t":"score","n":8600}],"stars":[8600,10700,12600],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"start":["stick","bomb"],"firstTry":[0.56,0.3,0.16]},
      {"sweets":"cookie mint cupcake cotton bear","moves":17,"seed":360431,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,7,10],"shape":["..####..","..####..","..####..","..####..",".######.",".######.","########","########"],"firstTry":[0.83,0.52,0.32]},
      {"sweets":"cookie donut gumdrop cotton","moves":11,"seed":466169,"goals":[{"t":"dust"}],"stars":[0,3,5],"dust":["00000000","11000000","00000000","11111111","11111111","00000000","00110000","00000110"],"start":["bomb","bomb"],"firstTry":[0.7,0.43,0.23]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":22,"seed":362449,"goals":[{"t":"collect","k":"mint","n":25},{"t":"make","s":"stick","n":4}],"stars":[0,5,9],"start":["stick"],"firstTry":[0.47,0.17,0.04]}
    ],
    [
      {"sweets":"donut mint gumdrop bear","moves":23,"seed":363458,"goals":[{"t":"collect","k":"gumdrop","n":145},{"t":"collect","k":"bear","n":145}],"stars":[0,4,7],"firstTry":[0.64,0.4,0.21]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":25,"seed":469196,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":4}],"stars":[0,9,13],"dust":["00000000","02200000","00000000","00000022","00002200","00000000","00000000","22000000"],"start":["crystal","bomb"],"firstTry":[0.7,0.4,0.2]},
      {"sweets":"cookie donut cupcake bear","moves":18,"seed":470205,"goals":[{"t":"make","s":"stick","n":4}],"stars":[0,5,8],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.72,0.41,0.19]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":18,"seed":366485,"goals":[{"t":"score","n":2000}],"stars":[2000,2400,2800],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"firstTry":[0.76,0.53,0.34]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":24,"seed":367494,"goals":[{"t":"dust"},{"t":"collect","k":"cookie","n":25}],"stars":[0,4,7],"dust":["00110000","00110000","00110000","00110000","00110000","00110000","00110000","00110000"],"start":["stick"],"firstTry":[0.55,0.3,0.13]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":27,"seed":473232,"goals":[{"t":"dust"}],"stars":[0,9,15],"dust":["11000011","11000011","00000000","00000000","00000000","00000000","00000011","00000011"],"start":["stick","stick","crystal"],"firstTry":[0.45,0.19,0.06]}
    ],
    [
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":21,"seed":369512,"goals":[{"t":"score","n":4200}],"stars":[4200,5400,6300],"firstTry":[0.76,0.5,0.32]},
      {"sweets":"mint cupcake cotton bear","moves":22,"seed":579979,"goals":[{"t":"make","s":"bomb","n":9}],"stars":[0,5,9],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"firstTry":[0.55,0.31,0.15]},
      {"sweets":"donut mint cupcake cotton bear","moves":17,"seed":371530,"goals":[{"t":"make","s":"stick","n":5}],"stars":[0,6,9],"firstTry":[0.76,0.4,0.21]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":25,"seed":372539,"goals":[{"t":"dust"}],"stars":[0,7,11],"shape":["########","########","########","..####..","..####..","..####..","..####..","..####.."],"dust":["00000000","02000020","12111121","00111100","00000000","00000000","00000000","00000000"],"start":["bomb","bomb"],"firstTry":[0.65,0.41,0.24]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":19,"seed":478277,"goals":[{"t":"collect","k":"cupcake","n":25},{"t":"make","s":"bomb","n":2}],"stars":[0,5,8],"firstTry":[0.71,0.38,0.22]},
      {"sweets":"cookie donut mint cupcake bear","moves":18,"seed":479286,"goals":[{"t":"make","s":"stick","n":8}],"stars":[0,5,9],"start":["bomb","crystal","bomb"],"firstTry":[0.44,0.21,0.06]}
    ],
    [
      {"sweets":"cookie mint gumdrop cupcake bear","moves":20,"seed":375566,"goals":[{"t":"score","n":8500},{"t":"dust"}],"stars":[8500,11300,14100],"dust":["00110000","00110000","00110000","00110000","00110000","00110000","00110000","00110000"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":20,"seed":481304,"goals":[{"t":"collect","k":"cotton","n":30},{"t":"make","s":"stick","n":5}],"stars":[0,4,7],"firstTry":[0.71,0.39,0.18]},
      {"sweets":"cookie mint cupcake cotton bear","moves":27,"seed":482313,"goals":[{"t":"dust"},{"t":"collect","k":"cupcake","n":20}],"stars":[0,7,10],"dust":["00000000","20020020","20020020","20020020","20020020","00000000","00000000","00000000"],"firstTry":[0.63,0.28,0.14]},
      {"sweets":"gumdrop cupcake cotton bear","moves":20,"seed":378593,"goals":[{"t":"score","n":25200}],"stars":[25200,33100,39700],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":17,"seed":693789,"goals":[{"t":"make","s":"stick","n":4}],"stars":[0,4,7],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"start":["stick","stick"],"firstTry":[0.65,0.41,0.22]},
      {"sweets":"cookie gumdrop cotton bear","moves":12,"seed":380611,"goals":[{"t":"collect","k":"cookie","n":25},{"t":"dust"}],"stars":[0,4,6],"dust":["00000001","00000010","00000100","00001000","00010000","00100000","11111111","11111111"],"firstTry":[0.41,0.18,0.06]}
    ],
    [
      {"sweets":"mint gumdrop cupcake cotton bear","moves":19,"seed":381620,"goals":[{"t":"collect","k":"cupcake","n":25}],"stars":[0,4,7],"firstTry":[0.77,0.42,0.21]},
      {"sweets":"cookie mint gumdrop cupcake","moves":20,"seed":487358,"goals":[{"t":"score","n":28800},{"t":"dust"}],"stars":[28800,38400,51300],"dust":["00022222","00022222","00022222","00022000","00022000","00022000","00022000","00022000"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie gumdrop cotton bear","moves":19,"seed":383638,"goals":[{"t":"score","n":8000}],"stars":[8000,10800,13700],"shape":["########","########","########","###..###","##....##","##....##","##....##","##....##"],"start":["crystal"],"boost":["stick","bomb"],"firstTry":[0.56,0.3,0.16]},
      {"sweets":"donut mint gumdrop cupcake","moves":20,"seed":489376,"goals":[{"t":"make","s":"bomb","n":11}],"stars":[0,4,7],"firstTry":[0.59,0.38,0.21]},
      {"sweets":"cookie gumdrop cupcake cotton","moves":17,"seed":385656,"goals":[{"t":"collect","k":"cotton","n":70}],"stars":[0,3,5],"firstTry":[0.74,0.45,0.28]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":20,"seed":386665,"goals":[{"t":"score","n":13800},{"t":"dust"},{"t":"make","s":"stick","n":5}],"stars":[13800,17200,23000],"dust":["11111111","11000001","10000001","10000001","10000001","10000001","10000001","11111111"],"start":["crystal","crystal","crystal"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":20,"seed":387674,"goals":[{"t":"score","n":5000},{"t":"collect","k":"cupcake","n":20}],"stars":[5000,6000,6900],"start":["bomb","crystal"],"firstTry":[0.68,0.41,0.22]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":17,"seed":388683,"goals":[{"t":"score","n":4100}],"stars":[4100,5100,6200],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"mint gumdrop cupcake cotton","moves":11,"seed":494421,"goals":[{"t":"dust"},{"t":"collect","k":"cotton","n":30}],"stars":[0,4,6],"dust":["00011111","00000001","00000001","00000001","00000001","00000111","00000111","00000111"],"firstTry":[0.68,0.45,0.22]},
      {"sweets":"cookie mint cupcake cotton bear","moves":18,"seed":390701,"goals":[{"t":"make","s":"stick","n":4},{"t":"collect","k":"bear","n":30}],"stars":[0,4,6],"firstTry":[0.81,0.51,0.32]},
      {"sweets":"cookie donut mint gumdrop cotton","moves":17,"seed":496439,"goals":[{"t":"make","s":"bomb","n":3}],"stars":[0,7,10],"shape":["########","########",".######.","########","########",".######.","########","########"],"firstTry":[0.59,0.31,0.17]},
      {"sweets":"cookie donut mint cupcake cotton","moves":23,"seed":392719,"goals":[{"t":"score","n":15900}],"stars":[15900,19200,25700],"start":["crystal"],"boost":["stick"],"firstTry":[0.41,0.21,0.05]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cupcake","moves":40,"seed":393728,"goals":[{"t":"dust"}],"stars":[0,11,17],"dust":["22000000","22000000","00000000","00000000","00000000","00000000","00000022","00000022"],"firstTry":[0.72,0.41,0.2]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":16,"seed":394737,"goals":[{"t":"score","n":4000}],"stars":[4000,4900,6200],"firstTry":[0.65,0.41,0.21]},
      {"sweets":"donut gumdrop cotton bear","moves":24,"seed":395746,"goals":[{"t":"collect","k":"bear","n":110},{"t":"make","s":"bomb","n":11}],"stars":[0,5,8],"start":["stick"],"firstTry":[0.58,0.31,0.17]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":25,"seed":501484,"goals":[{"t":"dust"}],"stars":[0,6,10],"dust":["00000000","00000000","00000000","00000000","00000000","11111111","11111111","00000000"],"firstTry":[0.74,0.52,0.3]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":22,"seed":397764,"goals":[{"t":"make","s":"stick","n":2},{"t":"collect","k":"mint","n":15}],"stars":[0,5,7],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"start":["bomb"],"firstTry":[0.72,0.36,0.23]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":21,"seed":608231,"goals":[{"t":"make","s":"stick","n":8}],"stars":[0,4,9],"start":["stick"],"firstTry":[0.45,0.23,0.05]}
    ],
    [
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":26,"seed":399782,"goals":[{"t":"score","n":8900},{"t":"make","s":"bomb","n":2}],"stars":[8900,11900,14600],"firstTry":[0.75,0.51,0.31]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":22,"seed":505520,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,11,15],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"firstTry":[0.76,0.39,0.18]},
      {"sweets":"donut mint cupcake bear","moves":16,"seed":506529,"goals":[{"t":"make","s":"bomb","n":2}],"stars":[0,8,10],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"start":["stick","bomb"],"firstTry":[0.77,0.39,0.23]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":35,"seed":402809,"goals":[{"t":"dust"}],"stars":[0,12,18],"dust":["00000000","00000000","00000000","00000000","22222222","22222222","00000000","00000000"],"start":["crystal","bomb"],"firstTry":[0.6,0.3,0.15]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":29,"seed":403818,"goals":[{"t":"collect","k":"mint","n":20},{"t":"dust"}],"stars":[0,6,11],"dust":["00022222","00000002","00000002","00000002","00000002","00000000","00000000","00000000"],"firstTry":[0.68,0.41,0.2]},
      {"sweets":"cookie donut mint gumdrop cotton","moves":12,"seed":404827,"goals":[{"t":"dust"}],"stars":[0,3,6],"dust":["00000000","00000000","00000000","00000000","00002220","00002220","00002220","00000000"],"firstTry":[0.48,0.23,0.06]}
    ],
    [
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":21,"seed":405836,"goals":[{"t":"score","n":4200},{"t":"collect","k":"gumdrop","n":20}],"stars":[4200,5300,6300],"firstTry":[0.66,0.4,0.21]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":18,"seed":406845,"goals":[{"t":"dust"}],"stars":[0,5,8],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"dust":["00010000","00110000","00110000","00110000","00110000","00110000","00110000","00010000"],"firstTry":[0.75,0.5,0.32]},
      {"sweets":"cookie donut cupcake cotton bear","moves":22,"seed":407854,"goals":[{"t":"score","n":7500}],"stars":[7500,9600,11300],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"firstTry":[0.57,0.31,0.15]},
      {"sweets":"cookie donut mint gumdrop bear","moves":22,"seed":723050,"goals":[{"t":"make","s":"stick","n":7}],"stars":[0,6,9],"firstTry":[0.69,0.39,0.22]},
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":21,"seed":409872,"goals":[{"t":"collect","k":"gumdrop","n":40}],"stars":[0,4,7],"firstTry":[0.68,0.41,0.2]},
      {"sweets":"donut mint cupcake cotton bear","moves":36,"seed":410881,"goals":[{"t":"score","n":7800},{"t":"collect","k":"cotton","n":35}],"stars":[7800,9300,11500],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"boost":["crystal"],"firstTry":[0.41,0.2,0.06]}
    ],
    [
      {"sweets":"cookie mint gumdrop cupcake bear","moves":22,"seed":411890,"goals":[{"t":"score","n":5400}],"stars":[5400,7100,8400],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"boost":["bomb"],"firstTry":[0.56,0.3,0.15]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":28,"seed":517628,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":4}],"stars":[0,7,11],"dust":["00000000","00000000","02200000","00000000","22000000","00000220","00000000","00002200"],"firstTry":[0.71,0.41,0.19]},
      {"sweets":"donut mint gumdrop cotton","moves":17,"seed":413908,"goals":[{"t":"make","s":"crystal","n":3}],"stars":[0,9,13],"start":["bomb"],"firstTry":[0.72,0.4,0.19]},
      {"sweets":"cookie mint gumdrop cotton","moves":22,"seed":414917,"goals":[{"t":"collect","k":"cookie","n":70},{"t":"make","s":"stick","n":10}],"stars":[0,4,7],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"firstTry":[0.76,0.5,0.27]},
      {"sweets":"cookie cupcake cotton bear","moves":18,"seed":415926,"goals":[{"t":"collect","k":"bear","n":95}],"stars":[0,4,6],"firstTry":[0.7,0.36,0.2]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":18,"seed":626393,"goals":[{"t":"collect","k":"cookie","n":15}],"stars":[0,2,5],"shape":["########","########","########","..####..","..####..","..####..","..####..","..####.."],"start":["bomb","bomb","bomb"],"firstTry":[0.38,0.22,0.04]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cupcake","moves":37,"seed":417944,"goals":[{"t":"dust"},{"t":"collect","k":"mint","n":30}],"stars":[0,4,7],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"dust":["00000000","00000000","00000000","22222222","22222222","00000000","00000000","00000000"],"firstTry":[0.58,0.37,0.21]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":19,"seed":418953,"goals":[{"t":"make","s":"stick","n":2},{"t":"collect","k":"cupcake","n":10}],"stars":[0,3,6],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"firstTry":[0.63,0.37,0.18]},
      {"sweets":"cookie mint cotton bear","moves":18,"seed":419962,"goals":[{"t":"collect","k":"cookie","n":125}],"stars":[0,4,6],"firstTry":[0.6,0.31,0.17]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":33,"seed":420971,"goals":[{"t":"dust"}],"stars":[0,8,12],"shape":["..####..","..####..","..####..","..####..",".######.",".######.","########","########"],"dust":["00000000","00000000","00200200","00200200","00200200","00200200","00000000","00000000"],"firstTry":[0.8,0.49,0.28]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":21,"seed":421980,"goals":[{"t":"score","n":5200}],"stars":[5200,6600,8000],"start":["bomb","bomb"],"firstTry":[0.66,0.42,0.21]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":35,"seed":422989,"goals":[{"t":"score","n":8500},{"t":"collect","k":"cupcake","n":25},{"t":"make","s":"stick","n":5}],"stars":[8500,10800,14000],"boost":["bomb"],"firstTry":[0.4,0.21,0.05]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":22,"seed":423998,"goals":[{"t":"make","s":"stick","n":7}],"stars":[0,9,13],"start":["bomb"],"firstTry":[0.58,0.31,0.15]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":35,"seed":425007,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":4}],"stars":[0,9,14],"dust":["00000000","00000000","00000000","00000000","22022000","00000000","00000000","00220000"],"firstTry":[0.8,0.51,0.31]},
      {"sweets":"donut gumdrop cupcake cotton","moves":13,"seed":530745,"goals":[{"t":"dust"}],"stars":[0,5,7],"dust":["00002222","00000002","00022222","00022222","00022220","00022220","00000000","00000000"],"start":["stick"],"firstTry":[0.72,0.36,0.19]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":21,"seed":427025,"goals":[{"t":"score","n":4900}],"stars":[4900,5700,6900],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"start":["stick","stick"],"firstTry":[0.67,0.42,0.2]},
      {"sweets":"cookie donut mint gumdrop cotton","moves":22,"seed":428034,"goals":[{"t":"collect","k":"donut","n":45}],"stars":[0,2,6],"start":["crystal","bomb"],"firstTry":[0.54,0.4,0.19]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":27,"seed":429043,"goals":[{"t":"score","n":15100},{"t":"make","s":"crystal","n":1}],"stars":[15100,18700,24900],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":40,"seed":848968,"goals":[{"t":"score","n":5400},{"t":"make","s":"stick","n":3}],"stars":[5400,6500,7600],"shape":["########","########","########","###..###","###..###","########","########","########"],"boost":["stick"],"firstTry":[0.66,0.43,0.21]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":28,"seed":745248,"goals":[{"t":"collect","k":"donut","n":25},{"t":"dust"}],"stars":[0,4,7],"dust":["01100000","00110000","00111100","00111100","01111100","00111100","00000000","00000000"],"start":["bomb","crystal"],"firstTry":[0.65,0.42,0.23]},
      {"sweets":"donut cupcake cotton bear","moves":24,"seed":536799,"goals":[{"t":"dust"}],"stars":[0,7,11],"shape":["...#####","..######",".######.","######..","######..",".######.","..######","...#####"],"dust":["00010000","00000000","00100000","11010000","00001000","01000100","00000010","00000001"],"firstTry":[0.74,0.5,0.29]},
      {"sweets":"donut mint cupcake cotton bear","moves":20,"seed":433079,"goals":[{"t":"make","s":"crystal","n":1}],"stars":[0,6,13],"start":["crystal","stick"],"firstTry":[0.55,0.4,0.22]},
      {"sweets":"donut mint gumdrop bear","moves":19,"seed":434088,"goals":[{"t":"score","n":30600},{"t":"dust"}],"stars":[30600,40200,46800],"dust":["22000000","22000000","00000000","00000000","00000000","00000000","00000022","00000022"],"firstTry":[0.55,0.3,0.16]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":24,"seed":435097,"goals":[{"t":"score","n":7100}],"stars":[7100,8600,10700],"firstTry":[0.41,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut gumdrop cupcake","moves":22,"seed":436106,"goals":[{"t":"score","n":31000}],"stars":[31000,41500,50800],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":16,"seed":437115,"goals":[{"t":"score","n":1800}],"stars":[1800,2100,2400],"shape":["########","########","########","###..###","##....##","##....##","##....##","##....##"],"start":["stick"],"firstTry":[0.69,0.42,0.23]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":36,"seed":542853,"goals":[{"t":"make","s":"stick","n":4},{"t":"dust"}],"stars":[0,11,16],"shape":["...#####","..######",".######.","######..","######..",".######.","..######","...#####"],"dust":["00000220","00000000","00000000","00002200","00000000","00000000","00000022","00000000"],"firstTry":[0.54,0.28,0.16]},
      {"sweets":"cookie mint gumdrop cotton","moves":16,"seed":753320,"goals":[{"t":"collect","k":"cookie","n":80}],"stars":[0,4,6],"firstTry":[0.74,0.4,0.21]},
      {"sweets":"cookie donut mint cotton bear","moves":24,"seed":440142,"goals":[{"t":"score","n":8300},{"t":"dust"}],"stars":[8300,10400,12700],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00000000","00000010","00000100","00001000","00010000","00100000","01000000","00000000"],"start":["bomb","bomb"],"firstTry":[0.67,0.4,0.2]},
      {"sweets":"donut mint cupcake cotton bear","moves":26,"seed":650609,"goals":[{"t":"make","s":"bomb","n":3},{"t":"dust"}],"stars":[0,4,11],"dust":["00000000","00000000","00000000","20020020","20020020","20020020","20020020","00000000"],"firstTry":[0.35,0.2,0.04]}
    ],
    [
      {"sweets":"cookie donut cotton bear","moves":13,"seed":442160,"goals":[{"t":"dust"}],"stars":[0,4,6],"dust":["00000000","00110000","00000000","11000000","00000000","11111111","11111111","00000011"],"start":["bomb"],"firstTry":[0.69,0.38,0.2]},
      {"sweets":"donut mint gumdrop cotton bear","moves":38,"seed":443169,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":3}],"stars":[0,13,19],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"dust":["00000000","01110000","01110000","01110000","00000000","00000000","00000000","00000000"],"start":["stick","stick"],"firstTry":[0.75,0.51,0.3]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":20,"seed":444178,"goals":[{"t":"collect","k":"bear","n":25},{"t":"make","s":"stick","n":4}],"stars":[0,4,7],"firstTry":[0.75,0.41,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":21,"seed":549916,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,6,10],"start":["bomb"],"firstTry":[0.6,0.4,0.2]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":20,"seed":446196,"goals":[{"t":"score","n":8600}],"stars":[8600,11300,13600],"firstTry":[0.56,0.3,0.15]},
      {"sweets":"donut mint gumdrop cupcake bear","moves":34,"seed":447205,"goals":[{"t":"dust"}],"stars":[0,6,15],"dust":["00000002","00000020","00000200","00002000","00020000","22222222","22222222","20000000"],"firstTry":[0.4,0.21,0.05]}
    ],
    [
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":35,"seed":448214,"goals":[{"t":"dust"}],"stars":[0,7,11],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"dust":["00000000","00000000","00222200","00222200","00222200","00222200","00000000","00000000"],"firstTry":[0.57,0.3,0.14]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":22,"seed":449223,"goals":[{"t":"score","n":3600},{"t":"dust"}],"stars":[3600,4800,6200],"shape":["########","########","########","###..###","###..###","########","########","########"],"dust":["00011000","00011000","00011000","00000000","00000000","00011000","00011000","00011000"],"firstTry":[0.67,0.42,0.2]},
      {"sweets":"cookie donut mint gumdrop bear","moves":19,"seed":450232,"goals":[{"t":"score","n":8600}],"stars":[8600,11500,14100],"firstTry":[0.66,0.41,0.21]},
      {"sweets":"cookie mint cupcake cotton bear","moves":18,"seed":451241,"goals":[{"t":"make","s":"stick","n":5}],"stars":[0,5,8],"firstTry":[0.79,0.51,0.27]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":38,"seed":452250,"goals":[{"t":"collect","k":"mint","n":30},{"t":"dust"}],"stars":[0,10,14],"dust":["00000000","00000000","00000000","00000000","00000000","11111111","11111111","00000000"],"firstTry":[0.76,0.41,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":29,"seed":557988,"goals":[{"t":"score","n":6800},{"t":"collect","k":"donut","n":30}],"stars":[6800,8100,10100],"firstTry":[0.42,0.21,0.05]}
    ],
    [
      {"sweets":"donut gumdrop cupcake cotton bear","moves":30,"seed":454268,"goals":[{"t":"dust"}],"stars":[0,8,13],"dust":["11000000","11000000","00000000","00000000","00000000","00000000","00000011","00000011"],"firstTry":[0.63,0.39,0.21]},
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":22,"seed":455277,"goals":[{"t":"make","s":"stick","n":6},{"t":"collect","k":"cookie","n":40}],"stars":[0,4,7],"firstTry":[0.63,0.39,0.19]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":22,"seed":561015,"goals":[{"t":"collect","k":"gumdrop","n":20}],"stars":[0,4,6],"start":["stick","stick"],"firstTry":[0.8,0.51,0.33]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":16,"seed":457295,"goals":[{"t":"score","n":7100}],"stars":[7100,9500,11700],"firstTry":[0.57,0.31,0.15]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":39,"seed":458304,"goals":[{"t":"score","n":6400},{"t":"collect","k":"gumdrop","n":35}],"stars":[6400,7400,8600],"shape":["########","########","########","###..###","###..###","########","########","########"],"start":["crystal"],"firstTry":[0.66,0.41,0.2]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":28,"seed":459313,"goals":[{"t":"score","n":9400},{"t":"collect","k":"mint","n":35},{"t":"collect","k":"cupcake","n":25}],"stars":[9400,11200,14600],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"start":["stick","bomb","stick"],"boost":["stick","bomb"],"firstTry":[0.41,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint cupcake cotton","moves":26,"seed":669780,"goals":[{"t":"dust"},{"t":"collect","k":"cupcake","n":25}],"stars":[0,6,10],"dust":["00000000","00000000","00000000","10010010","10010010","10010010","10010010","00000000"],"firstTry":[0.73,0.49,0.3]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":16,"seed":461331,"goals":[{"t":"collect","k":"bear","n":15}],"stars":[0,3,5],"start":["stick"],"firstTry":[0.59,0.34,0.18]},
      {"sweets":"mint gumdrop cupcake bear","moves":22,"seed":462340,"goals":[{"t":"score","n":37300}],"stars":[37300,46400,57900],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":21,"seed":463349,"goals":[{"t":"make","s":"crystal","n":1}],"stars":[0,10,17],"firstTry":[0.63,0.4,0.19]},
      {"sweets":"gumdrop cupcake cotton bear","moves":18,"seed":464358,"goals":[{"t":"score","n":7900}],"stars":[7900,10100,12300],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.66,0.4,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake","moves":18,"seed":570096,"goals":[{"t":"score","n":8200},{"t":"make","s":"stick","n":4},{"t":"collect","k":"donut","n":25}],"stars":[8200,10700,15200],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie mint gumdrop cotton","moves":20,"seed":1094750,"goals":[{"t":"make","s":"bomb","n":10}],"stars":[0,5,9],"shape":["########","########",".######.","########","########",".######.","########","########"],"firstTry":[0.7,0.41,0.18]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":22,"seed":467385,"goals":[{"t":"score","n":4400}],"stars":[4400,5400,6700],"boost":["stick"],"firstTry":[0.76,0.53,0.3]},
      {"sweets":"cookie mint cupcake cotton bear","moves":16,"seed":468394,"goals":[{"t":"collect","k":"mint","n":40}],"stars":[0,3,6],"firstTry":[0.7,0.43,0.18]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":38,"seed":469403,"goals":[{"t":"dust"},{"t":"collect","k":"mint","n":35}],"stars":[0,6,10],"dust":["00000000","10010010","10010010","10010010","10010010","00000000","00000000","00000000"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie donut mint cupcake bear","moves":15,"seed":679870,"goals":[{"t":"dust"}],"stars":[0,3,5],"dust":["00000000","00000000","00222200","00222200","00222200","00222200","00000000","00000000"],"start":["bomb"],"firstTry":[0.54,0.31,0.15]},
      {"sweets":"cookie donut gumdrop cotton","moves":22,"seed":471421,"goals":[{"t":"score","n":39100},{"t":"dust"},{"t":"collect","k":"cotton","n":35}],"stars":[39100,51900,74300],"dust":["22222222","20000002","20000002","20000002","20000002","20000002","20000002","22222222"],"boost":["bomb"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint cotton","moves":15,"seed":577159,"goals":[{"t":"score","n":19600},{"t":"make","s":"crystal","n":1}],"stars":[19600,27900,38500],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie mint gumdrop cupcake","moves":19,"seed":473439,"goals":[{"t":"dust"}],"stars":[0,6,9],"dust":["22222222","20000002","20000002","20000002","20000002","20000002","20000002","22222222"],"start":["stick","crystal"],"firstTry":[0.68,0.38,0.19]},
      {"sweets":"cookie mint cotton bear","moves":19,"seed":474448,"goals":[{"t":"collect","k":"cotton","n":115}],"stars":[0,5,7],"start":["bomb"],"firstTry":[0.75,0.46,0.31]},
      {"sweets":"cookie donut mint cupcake cotton","moves":20,"seed":475457,"goals":[{"t":"score","n":6200}],"stars":[6200,8000,10600],"shape":["########","########","########","..####..","..####..","..####..","..####..","..####.."],"boost":["stick","bomb","crystal"],"firstTry":[0.65,0.41,0.2]},
      {"sweets":"cookie donut gumdrop cotton","moves":15,"seed":476466,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":5}],"stars":[0,3,5],"dust":["00000000","02002002","02222202","02222202","02222202","00222200","00000000","00000000"],"start":["stick","bomb"],"firstTry":[0.56,0.32,0.17]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":40,"seed":582204,"goals":[{"t":"score","n":16800},{"t":"collect","k":"cookie","n":35},{"t":"dust"}],"stars":[16800,21400,29200],"dust":["00000000","00001110","00001110","00001110","00000000","00000000","11111111","11111111"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut cupcake cotton bear","moves":10,"seed":583213,"goals":[{"t":"dust"}],"stars":[0,5,7],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"dust":["00000000","00000000","00000000","00011100","00011100","00000100","00000000","00000000"],"firstTry":[0.69,0.4,0.26]},
      {"sweets":"cookie donut mint gumdrop bear","moves":19,"seed":479493,"goals":[{"t":"make","s":"bomb","n":2}],"stars":[0,9,13],"firstTry":[0.74,0.39,0.19]},
      {"sweets":"cookie gumdrop cotton bear","moves":17,"seed":480502,"goals":[{"t":"score","n":28800}],"stars":[28800,38800,47900],"start":["bomb"],"firstTry":[0.56,0.31,0.15]},
      {"sweets":"mint gumdrop cupcake cotton","moves":10,"seed":586240,"goals":[{"t":"score","n":3800},{"t":"collect","k":"cotton","n":20}],"stars":[3800,5700,7200],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"start":["stick"],"firstTry":[0.75,0.51,0.31]},
      {"sweets":"cookie gumdrop cupcake cotton bear","moves":40,"seed":587249,"goals":[{"t":"dust"}],"stars":[0,10,16],"dust":["00000000","00000000","02002002","02002002","02002002","02002002","00000002","00222222"],"start":["bomb"],"firstTry":[0.67,0.39,0.21]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":16,"seed":483529,"goals":[{"t":"dust"}],"stars":[0,3,7],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00111100","01111100","01111100","01111100","00111000","00000000"],"firstTry":[0.4,0.23,0.06]}
    ],
    [
      {"sweets":"donut mint cupcake bear","moves":15,"seed":484538,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":3}],"stars":[0,5,7],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00000000","20020020","20020020","20020020","00020000","00000000"],"firstTry":[0.64,0.27,0.15]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":18,"seed":485547,"goals":[{"t":"score","n":4500}],"stars":[4500,5500,6400],"start":["crystal","stick"],"firstTry":[0.68,0.4,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":18,"seed":486556,"goals":[{"t":"collect","k":"mint","n":20}],"stars":[0,4,6],"start":["bomb","stick"],"firstTry":[0.71,0.37,0.18]},
      {"sweets":"cookie donut gumdrop cupcake","moves":17,"seed":697023,"goals":[{"t":"collect","k":"gumdrop","n":65}],"stars":[0,3,6],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"firstTry":[0.79,0.55,0.26]},
      {"sweets":"cookie donut cupcake bear","moves":16,"seed":698032,"goals":[{"t":"make","s":"bomb","n":2}],"stars":[0,9,12],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"firstTry":[0.73,0.39,0.18]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":17,"seed":489583,"goals":[{"t":"score","n":13000},{"t":"collect","k":"cookie","n":35}],"stars":[13000,16700,22600],"boost":["stick","bomb","crystal"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint cotton bear","moves":21,"seed":700050,"goals":[{"t":"score","n":5400},{"t":"dust"}],"stars":[5400,7400,9000],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00011000","00100100","00100100","00100111","00100100","00001100","00000000","00000000"],"boost":["stick","bomb"],"firstTry":[0.56,0.3,0.16]},
      {"sweets":"cookie mint cupcake bear","moves":19,"seed":805788,"goals":[{"t":"make","s":"bomb","n":4}],"stars":[0,7,10],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"firstTry":[0.76,0.4,0.2]},
      {"sweets":"cookie donut mint gumdrop bear","moves":16,"seed":492610,"goals":[{"t":"dust"}],"stars":[0,4,7],"dust":["00000000","00000000","00011110","00011110","00011110","00011110","00000000","00000000"],"firstTry":[0.69,0.44,0.19]},
      {"sweets":"cookie mint cupcake cotton bear","moves":20,"seed":493619,"goals":[{"t":"collect","k":"cookie","n":30},{"t":"dust"}],"stars":[0,4,7],"dust":["00000000","00000000","00111100","00111100","00111100","00111100","00100100","00000000"],"start":["stick"],"firstTry":[0.7,0.42,0.22]},
      {"sweets":"cookie mint gumdrop cotton","moves":19,"seed":494628,"goals":[{"t":"score","n":18500}],"stars":[18500,26100,33200],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"donut mint gumdrop cotton","moves":23,"seed":495637,"goals":[{"t":"collect","k":"donut","n":95},{"t":"collect","k":"gumdrop","n":95}],"stars":[0,3,7],"shape":["#####...","######..",".######.","..######","..######",".######.","######..","#####..."],"firstTry":[0.42,0.22,0.05]}
    ],
    [
      {"sweets":"mint gumdrop cupcake bear","moves":21,"seed":496646,"goals":[{"t":"collect","k":"gumdrop","n":95}],"stars":[0,3,5],"shape":["########","########","########","########","#######.","######..","#####...","####...."],"firstTry":[0.5,0.28,0.15]},
      {"sweets":"mint cupcake cotton bear","moves":17,"seed":811842,"goals":[{"t":"make","s":"stick","n":9}],"stars":[0,4,7],"firstTry":[0.82,0.52,0.25]},
      {"sweets":"donut mint cupcake cotton bear","moves":20,"seed":498664,"goals":[{"t":"score","n":6500},{"t":"dust"}],"stars":[6500,8800,11600],"dust":["00000000","00000000","00000000","10000000","10000000","10000000","10000000","11111000"],"firstTry":[0.65,0.41,0.2]},
      {"sweets":"donut mint cotton bear","moves":18,"seed":499673,"goals":[{"t":"make","s":"crystal","n":1}],"stars":[0,9,14],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"start":["stick"],"firstTry":[0.64,0.39,0.2]},
      {"sweets":"gumdrop cupcake cotton bear","moves":16,"seed":500682,"goals":[{"t":"score","n":23000}],"stars":[23000,33300,47800],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie mint gumdrop cupcake","moves":32,"seed":606420,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":5},{"t":"collect","k":"cupcake","n":25}],"stars":[0,7,15],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"dust":["22222222","00002200","00002200","00002000","00002000","00002200","00002200","22222222"],"firstTry":[0.37,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":16,"seed":502700,"goals":[{"t":"dust"}],"stars":[0,5,7],"dust":["00000000","00000000","00000000","01111100","01111100","01111100","00000000","00000000"],"firstTry":[0.57,0.28,0.17]},
      {"sweets":"donut mint cupcake cotton bear","moves":16,"seed":503709,"goals":[{"t":"collect","k":"donut","n":35}],"stars":[0,4,6],"firstTry":[0.72,0.39,0.21]},
      {"sweets":"donut mint gumdrop cupcake bear","moves":20,"seed":504718,"goals":[{"t":"make","s":"stick","n":5}],"stars":[0,5,9],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"firstTry":[0.62,0.39,0.19]},
      {"sweets":"donut gumdrop cupcake bear","moves":20,"seed":1134101,"goals":[{"t":"make","s":"stick","n":4},{"t":"dust"}],"stars":[0,5,8],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"dust":["22000022","22000022","00000000","00000000","00000000","00000000","00000000","00000000"],"start":["crystal"],"firstTry":[0.71,0.4,0.23]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":37,"seed":716194,"goals":[{"t":"score","n":7000},{"t":"collect","k":"mint","n":25}],"stars":[7000,8300,9700],"firstTry":[0.75,0.51,0.31]},
      {"sweets":"donut mint gumdrop cupcake bear","moves":32,"seed":612474,"goals":[{"t":"collect","k":"donut","n":35},{"t":"collect","k":"cupcake","n":20},{"t":"dust"}],"stars":[0,4,8],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"dust":["00222222","00000002","00000002","00000002","00000002","00000002","00000000","00000000"],"start":["stick","stick","stick"],"firstTry":[0.41,0.21,0.05]}
    ],
    [
      {"sweets":"donut mint gumdrop bear","moves":21,"seed":508754,"goals":[{"t":"collect","k":"bear","n":130}],"stars":[0,4,7],"firstTry":[0.71,0.4,0.2]},
      {"sweets":"cookie gumdrop cotton bear","moves":34,"seed":614492,"goals":[{"t":"dust"}],"stars":[0,11,16],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"dust":["22000022","20000002","20000002","20000002","20000002","20000002","20000002","22000022"],"start":["stick"],"firstTry":[0.66,0.29,0.15]},
      {"sweets":"cookie donut gumdrop bear","moves":12,"seed":1139146,"goals":[{"t":"score","n":7100},{"t":"make","s":"stick","n":4}],"stars":[7100,10500,13700],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"gumdrop cupcake cotton bear","moves":11,"seed":511781,"goals":[{"t":"score","n":5400},{"t":"make","s":"stick","n":3}],"stars":[5400,8100,10400],"shape":["..####..","..####..","..####..","..####..","..####..","########","########","########"],"firstTry":[0.65,0.41,0.2]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":16,"seed":826977,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,6,9],"start":["crystal","bomb"],"firstTry":[0.7,0.41,0.22]},
      {"sweets":"cookie donut mint gumdrop cupcake","moves":28,"seed":513799,"goals":[{"t":"dust"}],"stars":[0,8,16],"dust":["00000000","00000000","00000000","00000000","00000002","00000002","00000002","00002222"],"firstTry":[0.42,0.2,0.05]}
    ],
    [
      {"sweets":"donut mint gumdrop cupcake cotton","moves":19,"seed":514808,"goals":[{"t":"make","s":"bomb","n":3}],"stars":[0,6,10],"firstTry":[0.55,0.32,0.14]},
      {"sweets":"donut mint cupcake cotton bear","moves":30,"seed":620546,"goals":[{"t":"dust"}],"stars":[0,7,12],"shape":["#####...","######..",".######.","..######","..######",".######.","######..","#####..."],"dust":["00000000","00000000","00000000","00022220","00022220","00022220","00022200","00000000"],"firstTry":[0.76,0.52,0.3]},
      {"sweets":"cookie donut mint cupcake bear","moves":20,"seed":516826,"goals":[{"t":"collect","k":"donut","n":35}],"stars":[0,5,7],"firstTry":[0.76,0.37,0.21]},
      {"sweets":"gumdrop cupcake cotton bear","moves":14,"seed":517835,"goals":[{"t":"score","n":19100},{"t":"make","s":"crystal","n":1}],"stars":[19100,29700,41100],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":19,"seed":518844,"goals":[{"t":"score","n":10400}],"stars":[10400,12600,15100],"boost":["stick","bomb"],"firstTry":[0.65,0.4,0.21]},
      {"sweets":"donut mint gumdrop cupcake bear","moves":30,"seed":519853,"goals":[{"t":"dust"}],"stars":[0,7,14],"dust":["00000000","00000000","00000000","00000000","00000000","00000000","22222222","22222222"],"firstTry":[0.39,0.19,0.06]}
    ],
    [
      {"sweets":"donut mint cupcake cotton","moves":18,"seed":520862,"goals":[{"t":"score","n":25400},{"t":"dust"}],"stars":[25400,36600,46200],"dust":["00000000","00000000","00000000","00000000","22222222","22222222","00000000","00000000"],"boost":["bomb"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":16,"seed":626600,"goals":[{"t":"collect","k":"mint","n":15}],"stars":[0,2,4],"shape":["########","#..##..#","#..##..#","########","########","#..##..#","#..##..#","########"],"firstTry":[0.58,0.34,0.13]},
      {"sweets":"donut mint gumdrop cupcake","moves":21,"seed":522880,"goals":[{"t":"make","s":"crystal","n":3}],"stars":[0,9,13],"firstTry":[0.73,0.39,0.17]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":16,"seed":523889,"goals":[{"t":"score","n":2100}],"stars":[2100,2700,3300],"start":["bomb"],"boost":["crystal"],"firstTry":[0.79,0.52,0.32]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":36,"seed":524898,"goals":[{"t":"score","n":6800},{"t":"make","s":"stick","n":5}],"stars":[6800,8500,9900],"start":["crystal"],"firstTry":[0.66,0.42,0.21]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":35,"seed":630636,"goals":[{"t":"score","n":5900},{"t":"collect","k":"cotton","n":25},{"t":"dust"}],"stars":[5900,7300,9200],"shape":["########","########","########","###..###","###..###","########","########","########"],"dust":["00000000","11111111","11111111","00000000","00000000","00000000","00000000","00000000"],"firstTry":[0.41,0.2,0.06]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":18,"seed":526916,"goals":[{"t":"score","n":1600}],"stars":[1600,2000,2300],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"boost":["stick"],"firstTry":[0.7,0.4,0.24]},
      {"sweets":"cookie donut cotton bear","moves":11,"seed":632654,"goals":[{"t":"dust"},{"t":"collect","k":"donut","n":20}],"stars":[0,3,5],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"dust":["00000000","00000000","00000000","00000000","00000000","00111100","00111100","00000000"],"firstTry":[0.77,0.52,0.32]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":21,"seed":738392,"goals":[{"t":"make","s":"bomb","n":2}],"stars":[0,8,12],"firstTry":[0.68,0.39,0.19]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":21,"seed":529943,"goals":[{"t":"score","n":4100}],"stars":[4100,4900,5900],"firstTry":[0.67,0.42,0.21]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":18,"seed":530952,"goals":[{"t":"collect","k":"cotton","n":15}],"stars":[0,3,5],"firstTry":[0.59,0.28,0.16]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":21,"seed":531961,"goals":[{"t":"make","s":"crystal","n":1}],"stars":[0,10,15],"firstTry":[0.47,0.2,0.06]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cotton","moves":17,"seed":637699,"goals":[{"t":"make","s":"bomb","n":3}],"stars":[0,8,10],"firstTry":[0.63,0.28,0.18]},
      {"sweets":"donut mint cupcake bear","moves":15,"seed":743437,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":5}],"stars":[0,4,6],"dust":["00000220","00000220","00000220","00000220","00000220","00000220","00000220","00000220"],"firstTry":[0.7,0.37,0.19]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":29,"seed":534988,"goals":[{"t":"score","n":2900},{"t":"collect","k":"bear","n":20}],"stars":[2900,3300,3800],"shape":["##....##","##....##","##....##","##....##","###..###","########","########","########"],"start":["bomb"],"firstTry":[0.69,0.44,0.22]},
      {"sweets":"cookie gumdrop cupcake cotton bear","moves":17,"seed":640726,"goals":[{"t":"make","s":"stick","n":4}],"stars":[0,6,9],"firstTry":[0.83,0.53,0.28]},
      {"sweets":"cookie donut mint cotton","moves":17,"seed":537006,"goals":[{"t":"collect","k":"cookie","n":80}],"stars":[0,3,6],"firstTry":[0.69,0.44,0.17]},
      {"sweets":"donut gumdrop cupcake bear","moves":24,"seed":538015,"goals":[{"t":"score","n":11200},{"t":"dust"}],"stars":[11200,14100,20700],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"dust":["00002200","00002200","00002200","00002000","00002000","00222200","02222220","00002200"],"boost":["crystal"],"firstTry":[0.4,0.21,0.05]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":18,"seed":539024,"goals":[{"t":"score","n":3000}],"stars":[3000,3800,4600],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"firstTry":[0.77,0.51,0.31]},
      {"sweets":"donut mint cotton bear","moves":16,"seed":540033,"goals":[{"t":"make","s":"bomb","n":7}],"stars":[0,4,8],"firstTry":[0.65,0.43,0.2]},
      {"sweets":"cookie donut mint cotton","moves":14,"seed":645771,"goals":[{"t":"dust"},{"t":"collect","k":"donut","n":30}],"stars":[0,5,9],"dust":["00000000","00000000","00000000","00022202","00022202","00022202","00000002","00022222"],"firstTry":[0.63,0.42,0.22]},
      {"sweets":"donut mint cupcake bear","moves":31,"seed":751509,"goals":[{"t":"score","n":10700},{"t":"make","s":"bomb","n":3}],"stars":[10700,13300,16800],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"start":["stick"],"firstTry":[0.65,0.41,0.2]},
      {"sweets":"cookie mint gumdrop cotton","moves":17,"seed":543060,"goals":[{"t":"collect","k":"mint","n":35},{"t":"dust"}],"stars":[0,4,7],"dust":["00000222","00000222","00000222","00002000","00020000","00200000","02000000","20000000"],"firstTry":[0.6,0.33,0.14]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":18,"seed":544069,"goals":[{"t":"score","n":2700}],"stars":[2700,3300,4500],"shape":["########","########","########","..####..","..####..","..####..","..####..","..####.."],"firstTry":[0.44,0.21,0.06]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop","moves":13,"seed":649807,"goals":[{"t":"collect","k":"gumdrop","n":25},{"t":"dust"}],"stars":[0,5,7],"dust":["20000000","02000000","00200000","00020000","02222000","02220200","02220020","00000002"],"start":["crystal"],"firstTry":[0.67,0.31,0.14]},
      {"sweets":"donut mint gumdrop cupcake bear","moves":19,"seed":546087,"goals":[{"t":"score","n":5900}],"stars":[5900,7700,9700],"boost":["crystal"],"firstTry":[0.76,0.5,0.31]},
      {"sweets":"mint gumdrop cupcake bear","moves":11,"seed":547096,"goals":[{"t":"dust"},{"t":"collect","k":"bear","n":20}],"stars":[0,4,6],"dust":["00000001","00000010","00000100","00001000","00010000","00100000","01000000","10000000"],"start":["stick"],"firstTry":[0.67,0.37,0.22]},
      {"sweets":"donut gumdrop cupcake bear","moves":19,"seed":1176479,"goals":[{"t":"make","s":"crystal","n":3}],"stars":[0,7,11],"firstTry":[0.71,0.4,0.2]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":22,"seed":653843,"goals":[{"t":"collect","k":"bear","n":25}],"stars":[0,3,6],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"start":["crystal"],"firstTry":[0.65,0.41,0.19]},
      {"sweets":"donut mint gumdrop cotton","moves":13,"seed":550123,"goals":[{"t":"score","n":27100},{"t":"collect","k":"gumdrop","n":30},{"t":"dust"}],"stars":[27100,35000,46400],"dust":["00000000","00000000","00222200","10222200","10222200","10222200","10000000","11111000"],"start":["bomb","stick","stick"],"firstTry":[0.4,0.21,0.05]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":21,"seed":551132,"goals":[{"t":"collect","k":"bear","n":15}],"stars":[0,2,4],"firstTry":[0.66,0.51,0.33]},
      {"sweets":"cookie donut gumdrop cotton","moves":19,"seed":656870,"goals":[{"t":"collect","k":"gumdrop","n":100},{"t":"collect","k":"cookie","n":100}],"stars":[0,4,6],"shape":["########","########",".######.","########","########",".######.","########","########"],"start":["crystal","bomb"],"firstTry":[0.73,0.39,0.24]},
      {"sweets":"cookie donut mint cupcake cotton","moves":33,"seed":553150,"goals":[{"t":"score","n":10000},{"t":"dust"}],"stars":[10000,14200,17900],"dust":["00000222","00000222","00000222","00000000","00000000","00000000","00000000","00000000"],"firstTry":[0.66,0.41,0.21]},
      {"sweets":"gumdrop cupcake cotton bear","moves":20,"seed":763617,"goals":[{"t":"make","s":"bomb","n":11}],"stars":[0,5,9],"start":["bomb"],"firstTry":[0.65,0.32,0.14]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":30,"seed":555168,"goals":[{"t":"dust"}],"stars":[0,20,25],"shape":["..####..","..####..","..####..","..####..","..####..","########","########","########"],"dust":["00000000","00000000","00000000","00000000","00000000","00000001","00000001","00011111"],"firstTry":[0.69,0.4,0.18]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":21,"seed":556177,"goals":[{"t":"make","s":"bomb","n":4}],"stars":[0,7,14],"shape":["...#####","..######",".######.","######..","######..",".######.","..######","...#####"],"start":["bomb","bomb","crystal"],"firstTry":[0.39,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cupcake","moves":18,"seed":557186,"goals":[{"t":"make","s":"stick","n":7}],"stars":[0,4,8],"start":["stick","bomb"],"firstTry":[0.63,0.4,0.22]},
      {"sweets":"cookie donut mint cupcake","moves":22,"seed":872382,"goals":[{"t":"dust"}],"stars":[0,4,8],"dust":["22222222","20000002","20000002","20000002","20000002","20000002","20000002","22222222"],"firstTry":[0.73,0.53,0.28]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":26,"seed":559204,"goals":[{"t":"dust"}],"stars":[0,8,13],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"dust":["00000000","00000000","00011000","00111100","00111100","00011000","00000000","00000000"],"start":["stick"],"firstTry":[0.6,0.31,0.16]},
      {"sweets":"cookie donut gumdrop bear","moves":21,"seed":664942,"goals":[{"t":"collect","k":"donut","n":135}],"stars":[0,3,6],"firstTry":[0.63,0.41,0.18]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":14,"seed":875409,"goals":[{"t":"score","n":4800},{"t":"make","s":"stick","n":4}],"stars":[4800,6700,9200],"firstTry":[0.66,0.4,0.21]},
      {"sweets":"cookie donut cupcake cotton bear","moves":32,"seed":562231,"goals":[{"t":"score","n":16800},{"t":"make","s":"crystal","n":1},{"t":"collect","k":"cookie","n":30}],"stars":[16800,21700,27700],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint cupcake bear","moves":20,"seed":563240,"goals":[{"t":"collect","k":"mint","n":35}],"stars":[0,5,7],"firstTry":[0.85,0.5,0.33]},
      {"sweets":"cookie gumdrop cotton bear","moves":15,"seed":564249,"goals":[{"t":"dust"},{"t":"collect","k":"bear","n":35}],"stars":[0,5,7],"shape":["..####..","..####..","..####..","..####..",".######.",".######.","########","########"],"dust":["00000000","00000000","00000100","00011100","00011100","00111100","01000000","10000000"],"firstTry":[0.63,0.27,0.13]},
      {"sweets":"cookie mint gumdrop bear","moves":21,"seed":774716,"goals":[{"t":"make","s":"stick","n":9}],"stars":[0,6,8],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"firstTry":[0.74,0.38,0.23]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":24,"seed":566267,"goals":[{"t":"score","n":4600},{"t":"collect","k":"cupcake","n":25}],"stars":[4600,5800,6900],"firstTry":[0.66,0.41,0.21]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":20,"seed":567276,"goals":[{"t":"score","n":7300}],"stars":[7300,8900,10700],"shape":["..####..","..####..","..####..","..####..","..####..","########","########","########"],"start":["bomb"],"boost":["stick"],"firstTry":[0.66,0.41,0.2]},
      {"sweets":"donut mint gumdrop cotton","moves":15,"seed":568285,"goals":[{"t":"score","n":28200},{"t":"dust"}],"stars":[28200,39200,54400],"dust":["11111111","10000001","10000001","10000001","10000001","10000001","10000001","11111111"],"start":["bomb"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint bear","moves":21,"seed":569294,"goals":[{"t":"dust"}],"stars":[0,6,9],"dust":["00000000","00000000","00000000","00000000","00000000","00000000","22222222","22222222"],"firstTry":[0.8,0.53,0.33]},
      {"sweets":"cookie mint cotton bear","moves":20,"seed":570303,"goals":[{"t":"make","s":"bomb","n":9}],"stars":[0,4,7],"shape":["########","########",".######.","########","########",".######.","########","########"],"start":["bomb"],"firstTry":[0.66,0.39,0.22]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":25,"seed":780770,"goals":[{"t":"score","n":11000},{"t":"dust"}],"stars":[11000,15500,19300],"dust":["00000000","00000000","00000000","00000000","00000000","00000000","11111111","11111111"],"start":["crystal","stick"],"boost":["crystal"],"firstTry":[0.65,0.41,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake","moves":21,"seed":677050,"goals":[{"t":"collect","k":"mint","n":30},{"t":"make","s":"crystal","n":1}],"stars":[0,4,7],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"firstTry":[0.55,0.31,0.17]},
      {"sweets":"cookie gumdrop cupcake bear","moves":17,"seed":887517,"goals":[{"t":"make","s":"stick","n":12}],"stars":[0,5,7],"firstTry":[0.69,0.36,0.19]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":27,"seed":574339,"goals":[{"t":"make","s":"stick","n":4},{"t":"dust"}],"stars":[0,7,12],"dust":["00000000","00000000","00000000","02000020","02000020","02000020","02000020","00000000"],"start":["bomb"],"firstTry":[0.44,0.2,0.06]}
    ],
    [
      {"sweets":"cookie donut cupcake cotton","moves":35,"seed":994264,"goals":[{"t":"dust"}],"stars":[0,10,18],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"dust":["00000002","00000020","00000200","00002000","00020000","00200000","02000000","20000000"],"firstTry":[0.72,0.5,0.29]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":16,"seed":576357,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,8,11],"firstTry":[0.74,0.41,0.17]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":23,"seed":682095,"goals":[{"t":"collect","k":"gumdrop","n":30},{"t":"make","s":"crystal","n":1}],"stars":[0,8,11],"shape":["....####","...#####","..######",".#######","########","########","########","########"],"firstTry":[0.71,0.41,0.19]},
      {"sweets":"cookie donut mint cupcake bear","moves":20,"seed":578375,"goals":[{"t":"score","n":5500},{"t":"collect","k":"cookie","n":30}],"stars":[5500,7900,10200],"firstTry":[0.56,0.31,0.15]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":21,"seed":579384,"goals":[{"t":"dust"}],"stars":[0,8,12],"shape":["####....","#####...","######..","#######.","########","########","########","########"],"dust":["00000000","00000000","00000000","00000000","00000000","11111111","11111111","00000000"],"start":["bomb","bomb"],"firstTry":[0.73,0.38,0.17]},
      {"sweets":"cookie gumdrop cupcake bear","moves":12,"seed":999309,"goals":[{"t":"score","n":22600},{"t":"dust"},{"t":"collect","k":"bear","n":35}],"stars":[22600,31200,45800],"dust":["00000000","00000000","02220000","02220000","02220000","11111111","11111111","00000000"],"start":["bomb"],"boost":["crystal"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint cupcake","moves":17,"seed":581402,"goals":[{"t":"score","n":26400}],"stars":[26400,35000,43700],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"mint gumdrop cotton bear","moves":22,"seed":582411,"goals":[{"t":"make","s":"stick","n":10}],"stars":[0,4,6],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"start":["bomb","stick"],"firstTry":[0.65,0.39,0.22]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":28,"seed":688149,"goals":[{"t":"collect","k":"gumdrop","n":30},{"t":"dust"}],"stars":[0,7,11],"dust":["11011111","11000001","11000001","11000001","11000001","11000000","11000000","11000000"],"firstTry":[0.59,0.3,0.13]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":16,"seed":584429,"goals":[{"t":"score","n":2600}],"stars":[2600,3100,3700],"firstTry":[0.69,0.42,0.21]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":27,"seed":585438,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":5}],"stars":[0,10,14],"shape":["########","########","########","###..###","###..###","########","########","########"],"dust":["00000000","00000000","00000000","00000000","10000000","10000000","10000000","11110000"],"start":["bomb","stick"],"firstTry":[0.79,0.49,0.31]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":29,"seed":586447,"goals":[{"t":"score","n":6800},{"t":"make","s":"stick","n":5}],"stars":[6800,8200,10000],"firstTry":[0.42,0.21,0.06]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":19,"seed":587456,"goals":[{"t":"score","n":3900}],"stars":[3900,5000,6100],"firstTry":[0.67,0.42,0.21]},
      {"sweets":"donut mint cupcake bear","moves":18,"seed":588465,"goals":[{"t":"dust"},{"t":"make","s":"crystal","n":1}],"stars":[0,6,9],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00000000","00000000","00000000","00000000","22222222","22222222","00000000","00000000"],"start":["bomb","stick"],"firstTry":[0.77,0.52,0.29]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":16,"seed":589474,"goals":[{"t":"make","s":"stick","n":6}],"stars":[0,3,6],"firstTry":[0.62,0.43,0.22]},
      {"sweets":"mint gumdrop cupcake cotton","moves":17,"seed":590483,"goals":[{"t":"collect","k":"mint","n":85}],"stars":[0,3,5],"firstTry":[0.63,0.35,0.22]},
      {"sweets":"cookie gumdrop cupcake cotton bear","moves":23,"seed":591492,"goals":[{"t":"collect","k":"bear","n":20},{"t":"dust"}],"stars":[0,5,8],"dust":["11111111","11111111","00000000","00000000","00000000","00000000","00000000","00000000"],"start":["bomb"],"firstTry":[0.59,0.3,0.17]},
      {"sweets":"cookie donut mint gumdrop bear","moves":20,"seed":592501,"goals":[{"t":"collect","k":"bear","n":35}],"stars":[0,4,8],"start":["bomb","stick"],"firstTry":[0.48,0.19,0.05]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cupcake","moves":21,"seed":593510,"goals":[{"t":"collect","k":"gumdrop","n":30}],"stars":[0,4,6],"firstTry":[0.84,0.55,0.32]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":19,"seed":594519,"goals":[{"t":"make","s":"bomb","n":2},{"t":"collect","k":"mint","n":20}],"stars":[0,5,8],"start":["stick"],"firstTry":[0.67,0.42,0.19]},
      {"sweets":"donut cupcake cotton bear","moves":22,"seed":595528,"goals":[{"t":"score","n":35700}],"stars":[35700,46300,56000],"firstTry":[0.65,0.41,0.2]},
      {"sweets":"cookie donut gumdrop cupcake","moves":16,"seed":701266,"goals":[{"t":"collect","k":"cookie","n":110}],"stars":[0,3,5],"firstTry":[0.55,0.31,0.18]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":37,"seed":597546,"goals":[{"t":"score","n":7300},{"t":"dust"}],"stars":[7300,9400,11400],"dust":["00000000","02000020","02000020","02000020","02000020","00000000","00000000","00000000"],"boost":["stick","bomb"],"firstTry":[0.66,0.4,0.2]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":22,"seed":598555,"goals":[{"t":"score","n":6300}],"stars":[6300,7700,10600],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"firstTry":[0.41,0.21,0.05]}
    ],
    [
      {"sweets":"cookie donut cupcake bear","moves":19,"seed":599564,"goals":[{"t":"score","n":9400}],"stars":[9400,11700,14000],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"firstTry":[0.75,0.5,0.31]},
      {"sweets":"donut mint gumdrop cupcake bear","moves":22,"seed":705302,"goals":[{"t":"make","s":"stick","n":9}],"stars":[0,4,8],"shape":["########","########",".######.","########","########",".######.","########","########"],"start":["stick"],"firstTry":[0.51,0.32,0.15]},
      {"sweets":"cookie mint cupcake cotton","moves":10,"seed":706311,"goals":[{"t":"dust"}],"stars":[0,3,5],"dust":["11110000","11110000","00110000","00110000","00110000","00110000","00110000","00110000"],"firstTry":[0.64,0.39,0.22]},
      {"sweets":"cookie gumdrop cupcake cotton bear","moves":28,"seed":602591,"goals":[{"t":"dust"},{"t":"collect","k":"cotton","n":30}],"stars":[0,8,13],"dust":["10000000","01000000","00100000","00010000","00001000","00000100","00000010","00000001"],"firstTry":[0.66,0.4,0.19]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":20,"seed":708329,"goals":[{"t":"collect","k":"cupcake","n":50}],"stars":[0,4,7],"shape":["########","########",".######.","########","########",".######.","########","########"],"firstTry":[0.7,0.39,0.19]},
      {"sweets":"donut gumdrop cotton bear","moves":11,"seed":604609,"goals":[{"t":"dust"},{"t":"collect","k":"cotton","n":25}],"stars":[0,4,7],"dust":["11111111","11100001","11100001","00000001","00000001","00000001","00000000","00000000"],"firstTry":[0.47,0.23,0.04]}
    ],
    [
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":11,"seed":605618,"goals":[{"t":"dust"}],"stars":[0,4,5],"dust":["00000000","00000000","00000000","00100100","00100100","00100100","00100100","00000000"],"firstTry":[0.72,0.36,0.24]},
      {"sweets":"cookie mint gumdrop cupcake","moves":19,"seed":606627,"goals":[{"t":"make","s":"bomb","n":3},{"t":"dust"}],"stars":[0,5,8],"dust":["00000022","00000022","00000022","00000022","00000022","00000022","00000022","00000022"],"firstTry":[0.76,0.52,0.33]},
      {"sweets":"donut mint gumdrop cotton bear","moves":17,"seed":712365,"goals":[{"t":"collect","k":"donut","n":25}],"stars":[0,3,6],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"start":["stick"],"firstTry":[0.77,0.44,0.17]},
      {"sweets":"cookie gumdrop cotton bear","moves":17,"seed":1341748,"goals":[{"t":"score","n":24000},{"t":"make","s":"crystal","n":1}],"stars":[24000,34000,43900],"firstTry":[0.66,0.4,0.2]},
      {"sweets":"cookie donut cupcake bear","moves":10,"seed":609654,"goals":[{"t":"score","n":12600},{"t":"collect","k":"cupcake","n":35}],"stars":[12600,19500,25400],"firstTry":[0.56,0.3,0.15]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":24,"seed":715392,"goals":[{"t":"score","n":6500},{"t":"dust"}],"stars":[6500,7900,10000],"dust":["00000000","00000000","00000000","11111111","11111111","00000000","00000000","00000000"],"start":["bomb","stick","stick"],"firstTry":[0.41,0.2,0.05]}
    ],
    [
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":22,"seed":611672,"goals":[{"t":"score","n":4200}],"stars":[4200,5100,6200],"boost":["crystal"],"firstTry":[0.65,0.41,0.21]},
      {"sweets":"cookie donut mint cupcake cotton","moves":32,"seed":612681,"goals":[{"t":"dust"}],"stars":[0,9,14],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00000000","00000000","22222222","22222222","00000000","00000000","00000000","00000000"],"firstTry":[0.6,0.3,0.14]},
      {"sweets":"cookie gumdrop cotton bear","moves":24,"seed":718419,"goals":[{"t":"collect","k":"bear","n":25},{"t":"make","s":"bomb","n":2}],"stars":[0,8,10],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.81,0.49,0.35]},
      {"sweets":"cookie gumdrop cotton bear","moves":18,"seed":719428,"goals":[{"t":"make","s":"bomb","n":8}],"stars":[0,6,9],"firstTry":[0.77,0.38,0.18]},
      {"sweets":"mint gumdrop cotton bear","moves":19,"seed":615708,"goals":[{"t":"make","s":"crystal","n":3}],"stars":[0,9,12],"firstTry":[0.74,0.38,0.19]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":32,"seed":721446,"goals":[{"t":"score","n":10400},{"t":"make","s":"bomb","n":2},{"t":"dust"}],"stars":[10400,12800,16000],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00222220","00222220","00222220","00222220","00000000","00000000"],"firstTry":[0.41,0.21,0.06]}
    ],
    [
      {"sweets":"cookie donut mint bear","moves":19,"seed":931913,"goals":[{"t":"collect","k":"bear","n":40}],"stars":[0,2,4],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"firstTry":[0.68,0.5,0.32]},
      {"sweets":"cookie donut mint bear","moves":20,"seed":618735,"goals":[{"t":"score","n":34700}],"stars":[34700,47800,59200],"start":["bomb","stick"],"firstTry":[0.55,0.3,0.15]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":34,"seed":619744,"goals":[{"t":"dust"}],"stars":[0,8,12],"dust":["00000000","02000020","02000020","02100120","02100120","00100100","00100100","00000000"],"firstTry":[0.63,0.39,0.19]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":21,"seed":725482,"goals":[{"t":"make","s":"stick","n":7}],"stars":[0,6,9],"start":["bomb"],"firstTry":[0.72,0.37,0.19]},
      {"sweets":"cookie mint gumdrop cupcake","moves":14,"seed":621762,"goals":[{"t":"score","n":12000},{"t":"make","s":"bomb","n":3}],"stars":[12000,17300,23900],"shape":["########","########","########","########","#######.","######..","#####...","####...."],"firstTry":[0.66,0.4,0.2]},
      {"sweets":"cookie donut cupcake cotton bear","moves":23,"seed":622771,"goals":[{"t":"make","s":"bomb","n":3}],"stars":[0,10,15],"shape":["########","########","########","###..###","###..###","########","########","########"],"start":["crystal"],"firstTry":[0.42,0.19,0.05]}
    ],
    [
      {"sweets":"cookie donut mint cupcake cotton bear","moves":21,"seed":728509,"goals":[{"t":"collect","k":"cupcake","n":25}],"stars":[0,4,7],"start":["stick"],"firstTry":[0.71,0.37,0.2]},
      {"sweets":"cookie gumdrop cupcake bear","moves":24,"seed":624789,"goals":[{"t":"collect","k":"bear","n":135},{"t":"collect","k":"cupcake","n":135}],"stars":[0,3,7],"firstTry":[0.62,0.42,0.2]},
      {"sweets":"cookie gumdrop cupcake bear","moves":12,"seed":730527,"goals":[{"t":"score","n":14400},{"t":"dust"}],"stars":[14400,21600,28100],"dust":["00000001","00000010","00000100","00001000","00110000","00101100","01000000","11000000"],"start":["bomb"],"firstTry":[0.55,0.3,0.15]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":16,"seed":940994,"goals":[{"t":"score","n":3300},{"t":"make","s":"stick","n":3}],"stars":[3300,5000,6400],"firstTry":[0.66,0.41,0.21]},
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":22,"seed":627816,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,9,12],"shape":["..####..","..####..","..####..","..####..",".######.",".######.","########","########"],"start":["stick"],"firstTry":[0.86,0.48,0.29]},
      {"sweets":"mint cupcake cotton bear","moves":11,"seed":628825,"goals":[{"t":"score","n":18100},{"t":"dust"}],"stars":[18100,25000,37700],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00002200","00000000","00000000","00000000","00000000","00022022","00000000","00000000"],"start":["stick","stick"],"boost":["stick","bomb"],"firstTry":[0.41,0.2,0.05]}
    ],
    [
      {"sweets":"gumdrop cupcake cotton bear","moves":10,"seed":629834,"goals":[{"t":"make","s":"bomb","n":2},{"t":"dust"}],"stars":[0,3,5],"dust":["00000110","00000110","00000110","00000110","00000110","00000110","00000110","00000110"],"firstTry":[0.73,0.44,0.21]},
      {"sweets":"cookie donut cupcake cotton bear","moves":14,"seed":630843,"goals":[{"t":"dust"}],"stars":[0,5,8],"dust":["11000011","11000011","00000000","00000000","00000000","00000000","00000000","00000000"],"start":["crystal"],"firstTry":[0.66,0.33,0.12]},
      {"sweets":"donut mint gumdrop cotton","moves":21,"seed":946039,"goals":[{"t":"collect","k":"gumdrop","n":55}],"stars":[0,3,6],"shape":["########","########","########","..####..","..####..","..####..","..####..","..####.."],"firstTry":[0.79,0.54,0.28]},
      {"sweets":"donut mint gumdrop cotton bear","moves":21,"seed":632861,"goals":[{"t":"score","n":9300}],"stars":[9300,11900,14500],"start":["bomb"],"firstTry":[0.66,0.41,0.21]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":22,"seed":633870,"goals":[{"t":"make","s":"crystal","n":1},{"t":"dust"}],"stars":[0,6,11],"dust":["00000000","00000000","00000000","10010010","10010010","11111111","11111111","00000000"],"firstTry":[0.66,0.41,0.19]},
      {"sweets":"cookie donut gumdrop cotton","moves":24,"seed":634879,"goals":[{"t":"score","n":57000}],"stars":[57000,69500,84600],"boost":["stick","bomb"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"donut mint gumdrop cupcake bear","moves":22,"seed":635888,"goals":[{"t":"make","s":"crystal","n":2},{"t":"collect","k":"donut","n":30}],"stars":[0,10,14],"firstTry":[0.63,0.42,0.24]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":22,"seed":636897,"goals":[{"t":"score","n":2100}],"stars":[2100,2500,2900],"shape":["########","########","########","###..###","##....##","##....##","##....##","##....##"],"firstTry":[0.81,0.52,0.31]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":28,"seed":742635,"goals":[{"t":"score","n":5800},{"t":"collect","k":"cupcake","n":25}],"stars":[5800,7200,8700],"boost":["stick"],"firstTry":[0.66,0.41,0.2]},
      {"sweets":"cookie mint cupcake cotton","moves":18,"seed":638915,"goals":[{"t":"collect","k":"mint","n":45}],"stars":[0,2,5],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"firstTry":[0.64,0.42,0.18]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":36,"seed":744653,"goals":[{"t":"dust"}],"stars":[0,9,14],"dust":["00002200","00002200","00002200","00002200","00002200","00002200","00002200","00002200"],"start":["stick"],"firstTry":[0.53,0.3,0.13]},
      {"sweets":"donut mint cotton bear","moves":11,"seed":640933,"goals":[{"t":"dust"}],"stars":[0,3,5],"dust":["22000000","22000000","00000000","00000000","00000000","00000000","22000000","22000000"],"start":["stick","bomb","bomb"],"firstTry":[0.42,0.17,0.07]}
    ],
    [
      {"sweets":"mint gumdrop cupcake cotton bear","moves":17,"seed":641942,"goals":[{"t":"score","n":6700},{"t":"make","s":"stick","n":4}],"stars":[6700,9500,11900],"firstTry":[0.66,0.41,0.2]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":17,"seed":642951,"goals":[{"t":"collect","k":"cookie","n":10}],"stars":[0,3,5],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"firstTry":[0.63,0.31,0.16]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":16,"seed":643960,"goals":[{"t":"score","n":4000}],"stars":[4000,4900,5700],"start":["stick"],"boost":["crystal"],"firstTry":[0.76,0.51,0.32]},
      {"sweets":"cookie donut mint cupcake bear","moves":29,"seed":644969,"goals":[{"t":"dust"}],"stars":[0,12,19],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"dust":["11100000","01100000","00100000","00000000","00000000","00000000","00000000","00000000"],"firstTry":[0.67,0.41,0.18]},
      {"sweets":"donut gumdrop cupcake bear","moves":20,"seed":645978,"goals":[{"t":"collect","k":"gumdrop","n":50}],"stars":[0,4,6],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"firstTry":[0.72,0.38,0.19]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":10,"seed":646987,"goals":[{"t":"score","n":7700},{"t":"collect","k":"cupcake","n":20}],"stars":[7700,10000,14700],"start":["crystal","bomb","bomb"],"boost":["bomb"],"firstTry":[0.41,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint cupcake bear","moves":28,"seed":647996,"goals":[{"t":"dust"},{"t":"make","s":"crystal","n":1}],"stars":[0,10,14],"dust":["00000001","00000010","00000100","00011110","00011110","00111110","01011110","10000000"],"firstTry":[0.52,0.3,0.14]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":37,"seed":753734,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":4}],"stars":[0,9,15],"dust":["22000000","22000000","22000000","22000000","22000000","22000000","22000000","22000000"],"firstTry":[0.66,0.41,0.21]},
      {"sweets":"mint gumdrop cupcake cotton","moves":18,"seed":650014,"goals":[{"t":"collect","k":"cupcake","n":20},{"t":"make","s":"bomb","n":2}],"stars":[0,5,8],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.65,0.43,0.21]},
      {"sweets":"cookie donut cotton bear","moves":16,"seed":651023,"goals":[{"t":"make","s":"crystal","n":2}],"stars":[0,6,9],"firstTry":[0.75,0.51,0.31]},
      {"sweets":"cookie donut mint gumdrop","moves":10,"seed":652032,"goals":[{"t":"score","n":8700},{"t":"make","s":"stick","n":4}],"stars":[8700,14500,21800],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie gumdrop cupcake bear","moves":14,"seed":653041,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":3}],"stars":[0,4,10],"dust":["22222222","20000002","20000002","20000002","20000002","20000002","20000002","22222222"],"start":["crystal"],"firstTry":[0.42,0.21,0.04]}
    ],
    [
      {"sweets":"donut mint gumdrop cupcake bear","moves":25,"seed":654050,"goals":[{"t":"collect","k":"cupcake","n":20},{"t":"dust"}],"stars":[0,5,10],"dust":["00000000","00000000","00000000","00000001","00000001","00000001","00000001","00011111"],"start":["bomb"],"firstTry":[0.59,0.4,0.19]},
      {"sweets":"cookie donut cotton bear","moves":39,"seed":655059,"goals":[{"t":"dust"}],"stars":[0,9,14],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"dust":["22000000","22000000","00000000","00022200","00022200","00022000","22000000","22000000"],"firstTry":[0.58,0.31,0.15]},
      {"sweets":"cookie donut mint cupcake","moves":14,"seed":1284442,"goals":[{"t":"score","n":18000},{"t":"make","s":"crystal","n":1}],"stars":[18000,27600,38100],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie donut mint gumdrop","moves":20,"seed":657077,"goals":[{"t":"make","s":"bomb","n":11}],"stars":[0,4,8],"start":["crystal","bomb"],"firstTry":[0.6,0.4,0.19]},
      {"sweets":"donut mint gumdrop cupcake bear","moves":18,"seed":658086,"goals":[{"t":"score","n":5200}],"stars":[5200,7000,8600],"start":["stick"],"firstTry":[0.76,0.51,0.3]},
      {"sweets":"cookie donut cupcake cotton bear","moves":26,"seed":659095,"goals":[{"t":"score","n":4800},{"t":"collect","k":"cupcake","n":35}],"stars":[4800,5600,7900],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.43,0.21,0.05]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":17,"seed":660104,"goals":[{"t":"score","n":4100}],"stars":[4100,5300,6200],"start":["bomb"],"firstTry":[0.59,0.31,0.16]},
      {"sweets":"cookie gumdrop cupcake bear","moves":20,"seed":765842,"goals":[{"t":"dust"}],"stars":[0,5,8],"dust":["22000000","22000000","00000000","00000000","00000000","00000000","00000022","00000022"],"start":["bomb","bomb"],"firstTry":[0.82,0.52,0.32]},
      {"sweets":"gumdrop cupcake cotton bear","moves":17,"seed":662122,"goals":[{"t":"make","s":"crystal","n":3}],"stars":[0,9,12],"firstTry":[0.76,0.39,0.17]},
      {"sweets":"cookie donut mint cupcake","moves":16,"seed":1082047,"goals":[{"t":"score","n":13700},{"t":"dust"}],"stars":[13700,18200,24300],"shape":["########","########","########","########","#######.","######..","#####...","####...."],"dust":["00000001","00000010","00000100","00001000","00010000","00100000","01000000","10000000"],"firstTry":[0.65,0.4,0.21]},
      {"sweets":"cookie donut mint cotton","moves":20,"seed":664140,"goals":[{"t":"collect","k":"mint","n":90}],"stars":[0,3,6],"start":["stick","bomb"],"firstTry":[0.62,0.41,0.2]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":25,"seed":665149,"goals":[{"t":"collect","k":"cupcake","n":25},{"t":"collect","k":"cookie","n":25}],"stars":[0,3,7],"shape":["..####..","..####..","..####..","..####..","..####..","########","########","########"],"firstTry":[0.43,0.19,0.05]}
    ],
    [
      {"sweets":"cookie mint cupcake cotton","moves":11,"seed":666158,"goals":[{"t":"score","n":5500},{"t":"collect","k":"cookie","n":25}],"stars":[5500,7600,9200],"shape":["########","########","########","..####..","..####..","..####..","..####..","..####.."],"firstTry":[0.75,0.5,0.31]},
      {"sweets":"donut mint gumdrop cotton","moves":19,"seed":771896,"goals":[{"t":"dust"},{"t":"collect","k":"cotton","n":30}],"stars":[0,4,7],"dust":["00000002","00000020","00000200","00002000","00020000","00200000","22222222","22222222"],"firstTry":[0.62,0.39,0.23]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":20,"seed":772905,"goals":[{"t":"collect","k":"donut","n":35}],"stars":[0,3,6],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"firstTry":[0.7,0.46,0.19]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":16,"seed":773914,"goals":[{"t":"make","s":"stick","n":5}],"stars":[0,5,7],"firstTry":[0.73,0.39,0.21]},
      {"sweets":"donut mint gumdrop cotton bear","moves":21,"seed":670194,"goals":[{"t":"score","n":10400}],"stars":[10400,13500,16000],"firstTry":[0.56,0.31,0.15]},
      {"sweets":"donut mint gumdrop cupcake bear","moves":22,"seed":671203,"goals":[{"t":"score","n":4400},{"t":"make","s":"stick","n":4}],"stars":[4400,5700,7300],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"firstTry":[0.42,0.2,0.06]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cupcake","moves":33,"seed":672212,"goals":[{"t":"score","n":9200},{"t":"dust"}],"stars":[9200,11200,13000],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"dust":["00000000","00000000","00000000","00011001","00011001","00000000","00000000","00011000"],"firstTry":[0.65,0.41,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":20,"seed":882679,"goals":[{"t":"collect","k":"bear","n":20}],"stars":[0,4,6],"firstTry":[0.57,0.28,0.14]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":17,"seed":674230,"goals":[{"t":"collect","k":"cookie","n":10}],"stars":[0,2,4],"firstTry":[0.71,0.48,0.28]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":22,"seed":675239,"goals":[{"t":"score","n":3700}],"stars":[3700,4600,5600],"boost":["bomb"],"firstTry":[0.67,0.4,0.21]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":18,"seed":780977,"goals":[{"t":"make","s":"stick","n":6}],"stars":[0,4,7],"firstTry":[0.67,0.44,0.19]},
      {"sweets":"cookie donut cupcake cotton bear","moves":15,"seed":781986,"goals":[{"t":"score","n":5800},{"t":"collect","k":"cookie","n":20}],"stars":[5800,8200,13500],"start":["stick"],"boost":["stick"],"firstTry":[0.41,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":26,"seed":678266,"goals":[{"t":"score","n":5000},{"t":"collect","k":"bear","n":25}],"stars":[5000,6200,7400],"boost":["crystal"],"firstTry":[0.67,0.41,0.21]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":20,"seed":679275,"goals":[{"t":"score","n":3500}],"stars":[3500,4600,5600],"firstTry":[0.78,0.52,0.31]},
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":30,"seed":785013,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":4}],"stars":[0,6,12],"dust":["22000022","22000022","00000000","00000000","00000000","00000000","00000000","00000000"],"firstTry":[0.64,0.42,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":17,"seed":681293,"goals":[{"t":"collect","k":"cotton","n":20}],"stars":[0,4,6],"start":["stick","bomb"],"firstTry":[0.76,0.37,0.23]},
      {"sweets":"gumdrop cupcake cotton bear","moves":10,"seed":682302,"goals":[{"t":"make","s":"stick","n":5},{"t":"dust"}],"stars":[0,3,5],"shape":["########","########","########","..####..","..####..","..####..","..####..","..####.."],"dust":["00000000","00110000","00000000","00000000","00000000","00100000","00000100","00011000"],"start":["crystal","stick"],"firstTry":[0.58,0.3,0.12]},
      {"sweets":"cookie donut mint cupcake cotton","moves":16,"seed":683311,"goals":[{"t":"dust"}],"stars":[0,4,7],"dust":["00110000","00110000","00111110","00111110","00111110","00111110","00110000","00110000"],"start":["bomb"],"firstTry":[0.47,0.2,0.06]}
    ],
    [
      {"sweets":"cookie donut gumdrop cotton","moves":22,"seed":684320,"goals":[{"t":"make","s":"bomb","n":7}],"stars":[0,6,10],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"firstTry":[0.73,0.41,0.22]},
      {"sweets":"cookie mint gumdrop cotton","moves":12,"seed":685329,"goals":[{"t":"score","n":15300},{"t":"make","s":"crystal","n":1}],"stars":[15300,24300,32400],"firstTry":[0.75,0.5,0.31]},
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":23,"seed":686338,"goals":[{"t":"score","n":6200},{"t":"dust"}],"stars":[6200,8500,11000],"dust":["11000011","11000011","00000000","00000000","00000000","00000000","00000000","00000000"],"firstTry":[0.66,0.41,0.2]},
      {"sweets":"cookie donut cupcake bear","moves":20,"seed":687347,"goals":[{"t":"collect","k":"cookie","n":115}],"stars":[0,3,6],"firstTry":[0.64,0.44,0.21]},
      {"sweets":"donut mint gumdrop cotton","moves":11,"seed":897814,"goals":[{"t":"dust"}],"stars":[0,4,6],"dust":["11111111","10000001","10000001","10000001","10000001","10000001","10000001","11111111"],"start":["bomb","stick"],"firstTry":[0.58,0.3,0.14]},
      {"sweets":"donut mint gumdrop cupcake","moves":23,"seed":794094,"goals":[{"t":"score","n":19100},{"t":"dust"},{"t":"collect","k":"donut","n":20}],"stars":[19100,23900,31800],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"dust":["00000000","22000000","00022000","00222000","00000200","00000000","00000000","00002200"],"start":["stick","stick","stick"],"boost":["bomb"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie cupcake cotton bear","moves":19,"seed":899832,"goals":[{"t":"dust"}],"stars":[0,4,8],"dust":["22000000","22000000","00000000","00000000","00000000","00000000","00000022","00000022"],"firstTry":[0.7,0.44,0.19]},
      {"sweets":"cookie mint cotton bear","moves":20,"seed":691383,"goals":[{"t":"score","n":27600}],"stars":[27600,35900,44400],"shape":["########","########",".######.","########","########",".######.","########","########"],"boost":["stick","bomb","crystal"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":17,"seed":797121,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,7,9],"start":["bomb","bomb"],"firstTry":[0.62,0.29,0.18]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":20,"seed":693401,"goals":[{"t":"collect","k":"mint","n":15}],"stars":[0,3,6],"start":["bomb"],"firstTry":[0.79,0.55,0.27]},
      {"sweets":"donut gumdrop cupcake cotton","moves":10,"seed":694410,"goals":[{"t":"score","n":8600},{"t":"collect","k":"donut","n":35}],"stars":[8600,12300,17500],"shape":["########","########","########","########","#######.","######..","#####...","####...."],"start":["bomb"],"firstTry":[0.66,0.4,0.2]},
      {"sweets":"cookie mint cotton bear","moves":19,"seed":695419,"goals":[{"t":"score","n":44900}],"stars":[44900,58600,81100],"start":["stick","bomb","stick"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut gumdrop cotton bear","moves":29,"seed":696428,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":4}],"stars":[0,6,10],"dust":["22000022","22000022","00000000","00000000","00000000","00000000","00000000","00000000"],"firstTry":[0.53,0.29,0.15]},
      {"sweets":"cookie donut mint gumdrop","moves":11,"seed":697437,"goals":[{"t":"collect","k":"cookie","n":20},{"t":"dust"}],"stars":[0,2,5],"dust":["00000011","00110011","00110011","00000011","00000011","00000011","00000011","00000011"],"firstTry":[0.61,0.44,0.17]},
      {"sweets":"donut mint gumdrop cupcake","moves":19,"seed":698446,"goals":[{"t":"make","s":"bomb","n":6}],"stars":[0,5,9],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"start":["stick"],"firstTry":[0.63,0.41,0.2]},
      {"sweets":"donut mint cupcake cotton bear","moves":16,"seed":699455,"goals":[{"t":"score","n":6200}],"stars":[6200,8400,10300],"start":["bomb"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie donut mint cupcake cotton","moves":18,"seed":700464,"goals":[{"t":"make","s":"stick","n":6}],"stars":[0,6,8],"firstTry":[0.81,0.49,0.34]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":25,"seed":1015660,"goals":[{"t":"make","s":"stick","n":6},{"t":"collect","k":"gumdrop","n":40}],"stars":[0,2,6],"firstTry":[0.37,0.22,0.07]}
    ],
    [
      {"sweets":"gumdrop cupcake cotton bear","moves":17,"seed":702482,"goals":[{"t":"score","n":9000}],"stars":[9000,12000,15000],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"firstTry":[0.56,0.31,0.15]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":34,"seed":703491,"goals":[{"t":"score","n":4600},{"t":"collect","k":"cupcake","n":30}],"stars":[4600,5300,6300],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"firstTry":[0.66,0.41,0.21]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":32,"seed":704500,"goals":[{"t":"dust"}],"stars":[0,8,13],"dust":["20000000","02000000","00200000","00020000","00002000","00000200","00000020","00000002"],"firstTry":[0.69,0.42,0.2]},
      {"sweets":"cookie mint gumdrop cupcake","moves":20,"seed":810238,"goals":[{"t":"score","n":16300},{"t":"dust"}],"stars":[16300,24100,33000],"shape":["########","########","########","###..###","###..###","########","########","########"],"dust":["11111111","10000001","10000001","10000001","10000001","10000001","10000001","11111111"],"start":["bomb"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"mint gumdrop cotton bear","moves":21,"seed":706518,"goals":[{"t":"make","s":"bomb","n":8}],"stars":[0,6,9],"firstTry":[0.8,0.51,0.31]},
      {"sweets":"cookie donut gumdrop bear","moves":15,"seed":707527,"goals":[{"t":"collect","k":"bear","n":20},{"t":"dust"},{"t":"collect","k":"donut","n":30}],"stars":[0,3,7],"dust":["00002220","22000220","00000220","00000220","00000220","00220220","00000222","00000220"],"firstTry":[0.41,0.19,0.04]}
    ],
    [
      {"sweets":"cookie cupcake cotton bear","moves":18,"seed":708536,"goals":[{"t":"dust"}],"stars":[0,5,8],"dust":["22222222","22222222","00000000","00000000","00000000","00000000","00000000","00000000"],"start":["stick","stick"],"firstTry":[0.69,0.4,0.19]},
      {"sweets":"cookie donut mint cupcake","moves":12,"seed":814274,"goals":[{"t":"make","s":"stick","n":3},{"t":"dust"}],"stars":[0,3,5],"dust":["11110000","10000000","10000000","10011100","00011100","00011100","00000000","00000000"],"firstTry":[0.67,0.41,0.18]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":18,"seed":710554,"goals":[{"t":"score","n":7900}],"stars":[7900,10000,11700],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"donut gumdrop cotton bear","moves":21,"seed":711563,"goals":[{"t":"collect","k":"bear","n":40}],"stars":[0,4,6],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"firstTry":[0.7,0.36,0.21]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":19,"seed":712572,"goals":[{"t":"make","s":"bomb","n":3}],"stars":[0,9,14],"firstTry":[0.66,0.32,0.14]},
      {"sweets":"cookie gumdrop cupcake cotton bear","moves":36,"seed":713581,"goals":[{"t":"score","n":15000},{"t":"dust"}],"stars":[15000,19000,23200],"dust":["00000000","00000000","00000000","02002002","02002002","02002002","02002002","00000000"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":23,"seed":714590,"goals":[{"t":"make","s":"stick","n":2},{"t":"collect","k":"cotton","n":15}],"stars":[0,6,9],"firstTry":[0.85,0.52,0.27]},
      {"sweets":"donut mint cupcake cotton bear","moves":17,"seed":925057,"goals":[{"t":"collect","k":"donut","n":30}],"stars":[0,6,9],"firstTry":[0.75,0.39,0.18]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":16,"seed":716608,"goals":[{"t":"score","n":1800}],"stars":[1800,2100,2400],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"boost":["crystal"],"firstTry":[0.7,0.46,0.24]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":11,"seed":822346,"goals":[{"t":"dust"}],"stars":[0,3,6],"dust":["00011000","00011000","00011000","00011000","00011000","00011000","00011000","00011000"],"start":["stick"],"firstTry":[0.46,0.33,0.17]},
      {"sweets":"gumdrop cupcake cotton bear","moves":22,"seed":718626,"goals":[{"t":"score","n":8300}],"stars":[8300,11100,13400],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"start":["bomb","stick"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie gumdrop cotton bear","moves":10,"seed":719635,"goals":[{"t":"score","n":8800},{"t":"make","s":"stick","n":4}],"stars":[8800,12100,20600],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"firstTry":[0.41,0.2,0.05]}
    ],
    [
      {"sweets":"cookie mint cupcake bear","moves":31,"seed":720644,"goals":[{"t":"collect","k":"cupcake","n":25},{"t":"dust"}],"stars":[0,11,14],"shape":["########","#..##..#","#..##..#","########","########","#..##..#","#..##..#","########"],"dust":["00000000","00000000","00011000","01111101","01111101","00011001","00001001","00000000"],"firstTry":[0.78,0.49,0.33]},
      {"sweets":"cookie mint cupcake cotton bear","moves":21,"seed":721653,"goals":[{"t":"collect","k":"cookie","n":50}],"stars":[0,3,6],"start":["bomb","stick"],"firstTry":[0.62,0.42,0.19]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":22,"seed":827391,"goals":[{"t":"make","s":"stick","n":2}],"stars":[0,10,15],"shape":["########","########","########","..####..","..####..","..####..","..####..","..####.."],"firstTry":[0.72,0.39,0.18]},
      {"sweets":"cookie donut mint cotton bear","moves":38,"seed":723671,"goals":[{"t":"dust"},{"t":"collect","k":"mint","n":25}],"stars":[0,10,16],"dust":["00000002","00000020","00000200","00002000","00020000","00200000","02000000","20000000"],"firstTry":[0.67,0.41,0.2]},
      {"sweets":"cookie donut mint cotton","moves":29,"seed":1353054,"goals":[{"t":"score","n":20500},{"t":"make","s":"crystal","n":1}],"stars":[20500,26900,32600],"shape":["..####..","..####..","..####..","..####..",".######.",".######.","########","########"],"firstTry":[0.56,0.3,0.15]},
      {"sweets":"cookie mint cupcake cotton bear","moves":23,"seed":725689,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":3},{"t":"collect","k":"cotton","n":35}],"stars":[0,7,12],"dust":["00000000","00000000","02002002","02002002","02002002","02002002","00000001","00011111"],"start":["stick","crystal"],"firstTry":[0.44,0.19,0.04]}
    ],
    [
      {"sweets":"cookie donut mint cupcake cotton","moves":17,"seed":726698,"goals":[{"t":"make","s":"stick","n":5}],"stars":[0,4,7],"start":["bomb"],"firstTry":[0.65,0.38,0.2]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":27,"seed":727707,"goals":[{"t":"dust"}],"stars":[0,7,12],"dust":["00000011","00100111","00100111","00100111","00100111","00000011","00000011","00000011"],"firstTry":[0.68,0.39,0.2]},
      {"sweets":"donut mint cupcake cotton","moves":19,"seed":728716,"goals":[{"t":"score","n":6200}],"stars":[6200,7800,9400],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"firstTry":[0.66,0.4,0.2]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":28,"seed":834454,"goals":[{"t":"score","n":10400},{"t":"make","s":"bomb","n":2}],"stars":[10400,13100,15600],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":16,"seed":835463,"goals":[{"t":"collect","k":"gumdrop","n":30}],"stars":[0,2,4],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"firstTry":[0.5,0.29,0.13]},
      {"sweets":"mint gumdrop cupcake cotton","moves":10,"seed":731743,"goals":[{"t":"score","n":11300},{"t":"dust"},{"t":"collect","k":"cupcake","n":30}],"stars":[11300,15300,22800],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00000000","01000010","01000010","01000010","00000000","00000000"],"start":["crystal","stick"],"boost":["bomb"],"firstTry":[0.41,0.21,0.05]}
    ],
    [
      {"sweets":"cookie donut gumdrop cotton bear","moves":16,"seed":732752,"goals":[{"t":"score","n":12600}],"stars":[12600,15300,18000],"boost":["bomb"],"firstTry":[0.56,0.3,0.15]},
      {"sweets":"cookie donut mint cupcake bear","moves":35,"seed":733761,"goals":[{"t":"dust"}],"stars":[0,12,17],"dust":["22000000","22000000","00000000","00000000","00000000","00000222","00000222","00000222"],"start":["stick","crystal"],"firstTry":[0.79,0.49,0.3]},
      {"sweets":"donut mint cotton bear","moves":20,"seed":839499,"goals":[{"t":"make","s":"bomb","n":2},{"t":"collect","k":"mint","n":25}],"stars":[0,6,9],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"start":["stick","stick"],"firstTry":[0.67,0.38,0.2]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":21,"seed":840508,"goals":[{"t":"collect","k":"donut","n":25}],"stars":[0,3,5],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"firstTry":[0.68,0.4,0.23]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":28,"seed":736788,"goals":[{"t":"score","n":4800},{"t":"dust"}],"stars":[4800,6200,7300],"dust":["00000000","00000000","00000000","00022200","00022200","00022200","00000000","00000000"],"firstTry":[0.66,0.41,0.21]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":22,"seed":737797,"goals":[{"t":"make","s":"stick","n":2},{"t":"collect","k":"bear","n":15},{"t":"collect","k":"donut","n":15}],"stars":[0,4,7],"shape":["########","########","########","..####..","..####..","..####..","..####..","..####.."],"firstTry":[0.49,0.18,0.06]}
    ],
    [
      {"sweets":"donut mint cupcake cotton","moves":21,"seed":948264,"goals":[{"t":"dust"},{"t":"make","s":"crystal","n":1}],"stars":[0,4,8],"dust":["22000011","22000000","00000000","00111111","00000000","00000000","00000022","00000022"],"firstTry":[0.74,0.51,0.32]},
      {"sweets":"donut mint cupcake bear","moves":19,"seed":844544,"goals":[{"t":"collect","k":"cupcake","n":35}],"stars":[0,4,6],"shape":["########","#..##..#","#..##..#","########","########","#..##..#","#..##..#","########"],"firstTry":[0.67,0.37,0.23]},
      {"sweets":"cookie donut mint cupcake cotton","moves":35,"seed":740824,"goals":[{"t":"make","s":"crystal","n":1},{"t":"dust"}],"stars":[0,13,20],"dust":["20000000","02000000","00200000","00020000","00002000","00000200","00000020","00000002"],"start":["bomb","stick"],"firstTry":[0.71,0.39,0.19]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":21,"seed":846562,"goals":[{"t":"score","n":9900},{"t":"make","s":"bomb","n":2}],"stars":[9900,13000,15700],"firstTry":[0.56,0.31,0.15]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":29,"seed":742842,"goals":[{"t":"dust"}],"stars":[0,8,13],"dust":["00000001","00000010","00000100","00001000","00010000","00100000","01000000","10000000"],"start":["stick","bomb"],"firstTry":[0.67,0.39,0.2]},
      {"sweets":"cookie donut mint gumdrop","moves":10,"seed":1058038,"goals":[{"t":"score","n":17300},{"t":"make","s":"stick","n":5}],"stars":[17300,24400,39200],"start":["stick","bomb","bomb"],"firstTry":[0.41,0.2,0.05]}
    ],
    [
      {"sweets":"cookie mint cupcake cotton bear","moves":18,"seed":954318,"goals":[{"t":"score","n":6300},{"t":"make","s":"stick","n":4}],"stars":[6300,8800,11400],"firstTry":[0.56,0.31,0.16]},
      {"sweets":"mint gumdrop cotton bear","moves":21,"seed":745869,"goals":[{"t":"dust"},{"t":"make","s":"crystal","n":1}],"stars":[0,6,9],"dust":["22222222","20000002","20000002","20000002","20000002","20000002","20000002","22222222"],"firstTry":[0.72,0.4,0.22]},
      {"sweets":"cookie donut mint cupcake cotton","moves":19,"seed":746878,"goals":[{"t":"dust"},{"t":"make","s":"stick","n":3}],"stars":[0,6,9],"dust":["11111000","10000000","10000000","10011000","10011000","00000000","00000000","00000000"],"firstTry":[0.68,0.38,0.18]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":22,"seed":747887,"goals":[{"t":"make","s":"bomb","n":2}],"stars":[0,9,13],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"firstTry":[0.82,0.5,0.29]},
      {"sweets":"cookie donut mint gumdrop bear","moves":21,"seed":748896,"goals":[{"t":"collect","k":"cookie","n":35}],"stars":[0,4,6],"firstTry":[0.7,0.38,0.22]},
      {"sweets":"cookie donut mint cupcake cotton","moves":26,"seed":749905,"goals":[{"t":"score","n":17200},{"t":"dust"},{"t":"collect","k":"donut","n":35}],"stars":[17200,22600,28600],"dust":["00000002","00000020","00000200","00002000","00020000","00200000","02000000","20000000"],"start":["crystal","crystal","bomb"],"boost":["stick","bomb"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint cotton bear","moves":24,"seed":750914,"goals":[{"t":"dust"},{"t":"collect","k":"cotton","n":25}],"stars":[0,4,7],"dust":["00000111","00100111","00100111","00100100","00100100","00000000","00000000","00000000"],"firstTry":[0.76,0.54,0.34]},
      {"sweets":"cookie mint gumdrop cupcake","moves":20,"seed":856652,"goals":[{"t":"collect","k":"gumdrop","n":140}],"stars":[0,4,7],"start":["crystal","bomb"],"firstTry":[0.56,0.28,0.13]},
      {"sweets":"cookie mint cotton bear","moves":21,"seed":752932,"goals":[{"t":"make","s":"bomb","n":12}],"stars":[0,5,10],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"start":["stick"],"firstTry":[0.58,0.4,0.22]},
      {"sweets":"mint gumdrop cupcake cotton","moves":12,"seed":753941,"goals":[{"t":"dust"},{"t":"collect","k":"cupcake","n":30}],"stars":[0,4,6],"dust":["00220000","00220000","00220000","00222200","00222200","00222200","00220000","00220000"],"start":["bomb","stick"],"firstTry":[0.7,0.37,0.19]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":19,"seed":754950,"goals":[{"t":"score","n":4800}],"stars":[4800,5800,6800],"start":["crystal"],"firstTry":[0.65,0.4,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake","moves":18,"seed":755959,"goals":[{"t":"score","n":10500}],"stars":[10500,13200,17700],"start":["stick","bomb","bomb"],"firstTry":[0.4,0.21,0.05]}
    ],
    [
      {"sweets":"cookie mint gumdrop cotton bear","moves":17,"seed":861697,"goals":[{"t":"score","n":7200},{"t":"make","s":"stick","n":5}],"stars":[7200,9800,12600],"start":["stick"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"donut mint gumdrop cotton bear","moves":20,"seed":757977,"goals":[{"t":"make","s":"stick","n":7}],"stars":[0,6,8],"firstTry":[0.78,0.46,0.32]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":16,"seed":758986,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,7,9],"start":["stick"],"firstTry":[0.75,0.36,0.22]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":30,"seed":759995,"goals":[{"t":"dust"}],"stars":[0,7,12],"dust":["00000000","00000110","11000000","01000010","01100010","01000010","01000010","00000000"],"start":["stick"],"firstTry":[0.55,0.3,0.16]},
      {"sweets":"donut mint gumdrop cupcake bear","moves":24,"seed":761004,"goals":[{"t":"score","n":7900},{"t":"collect","k":"donut","n":30}],"stars":[7900,9700,11800],"shape":["####....","#####...","######..","#######.","########","########","########","########"],"firstTry":[0.65,0.41,0.2]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":19,"seed":971471,"goals":[{"t":"score","n":2900},{"t":"dust"}],"stars":[2900,3700,5000],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"dust":["00000000","00000000","00100100","00100100","00100100","00100100","00000000","00000000"],"firstTry":[0.43,0.2,0.05]}
    ],
    [
      {"sweets":"cookie mint cupcake cotton bear","moves":18,"seed":763022,"goals":[{"t":"score","n":5300}],"stars":[5300,6800,8700],"firstTry":[0.75,0.52,0.3]},
      {"sweets":"cookie donut cupcake bear","moves":27,"seed":1078218,"goals":[{"t":"dust"}],"stars":[0,6,10],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"dust":["00022000","00000000","00222200","20222202","20222202","00222200","00000000","00022000"],"firstTry":[0.68,0.39,0.2]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":30,"seed":765040,"goals":[{"t":"dust"}],"stars":[0,7,12],"dust":["00000000","00000000","00000000","00222200","00222200","00222200","00222200","00000000"],"start":["stick","stick"],"firstTry":[0.63,0.38,0.21]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":24,"seed":870778,"goals":[{"t":"collect","k":"donut","n":30},{"t":"collect","k":"cupcake","n":30}],"stars":[0,3,5],"shape":["..####..","..####..","..####..","..####..","..####..","########","########","########"],"firstTry":[0.52,0.28,0.15]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":19,"seed":767058,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,9,12],"start":["bomb","bomb"],"firstTry":[0.77,0.39,0.2]},
      {"sweets":"cookie donut mint cupcake bear","moves":27,"seed":977525,"goals":[{"t":"score","n":13400},{"t":"dust"},{"t":"make","s":"stick","n":3}],"stars":[13400,17200,21700],"dust":["11110000","10000000","10000000","11111111","11111111","00000000","00000000","00000000"],"boost":["stick","bomb","crystal"],"firstTry":[0.4,0.21,0.05]}
    ],
    [
      {"sweets":"donut gumdrop cupcake bear","moves":12,"seed":1083263,"goals":[{"t":"dust"}],"stars":[0,4,6],"shape":["#####...","######..",".######.","..######","..######",".######.","######..","#####..."],"dust":["02200000","00000000","00000000","00000000","00000000","00002200","00002200","00000000"],"start":["bomb","bomb"],"firstTry":[0.72,0.37,0.2]},
      {"sweets":"cookie mint gumdrop cupcake","moves":18,"seed":874814,"goals":[{"t":"make","s":"stick","n":12}],"stars":[0,4,7],"start":["bomb"],"firstTry":[0.7,0.44,0.22]},
      {"sweets":"mint gumdrop cupcake cotton","moves":19,"seed":771094,"goals":[{"t":"collect","k":"cotton","n":30}],"stars":[0,4,6],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"firstTry":[0.84,0.47,0.28]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":18,"seed":772103,"goals":[{"t":"score","n":8900}],"stars":[8900,11100,13600],"start":["stick"],"firstTry":[0.66,0.4,0.21]},
      {"sweets":"cookie donut gumdrop cotton","moves":28,"seed":877841,"goals":[{"t":"score","n":14700},{"t":"make","s":"crystal","n":1}],"stars":[14700,18000,21100],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"firstTry":[0.56,0.31,0.15]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":23,"seed":774121,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":2}],"stars":[0,6,12],"dust":["00000000","02220000","02220000","02220000","00000000","00000000","00000000","00000000"],"firstTry":[0.37,0.21,0.05]}
    ],
    [
      {"sweets":"cookie donut gumdrop bear","moves":18,"seed":775130,"goals":[{"t":"make","s":"bomb","n":6}],"stars":[0,6,8],"firstTry":[0.83,0.48,0.33]},
      {"sweets":"cookie mint gumdrop cupcake","moves":16,"seed":776139,"goals":[{"t":"collect","k":"gumdrop","n":100}],"stars":[0,4,7],"start":["bomb"],"firstTry":[0.65,0.38,0.17]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":22,"seed":777148,"goals":[{"t":"score","n":4300}],"stars":[4300,5200,6100],"firstTry":[0.66,0.4,0.21]},
      {"sweets":"donut mint gumdrop cupcake bear","moves":32,"seed":882886,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":3}],"stars":[0,7,14],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00000000","00000000","11111111","11111111","00000000","00000000"],"start":["bomb"],"firstTry":[0.49,0.3,0.16]},
      {"sweets":"cookie mint cupcake cotton bear","moves":16,"seed":779166,"goals":[{"t":"collect","k":"bear","n":20}],"stars":[0,4,6],"firstTry":[0.73,0.35,0.2]},
      {"sweets":"cookie donut mint cupcake cotton","moves":12,"seed":884904,"goals":[{"t":"dust"}],"stars":[0,4,6],"dust":["00011111","00000001","00000001","00000001","00000001","00000000","00000000","00000000"],"start":["stick","bomb","stick"],"firstTry":[0.46,0.21,0.07]}
    ],
    [
      {"sweets":"donut gumdrop cupcake cotton","moves":10,"seed":885913,"goals":[{"t":"score","n":15000},{"t":"dust"}],"stars":[15000,21300,27900],"dust":["00000000","00000000","00111100","00111100","00111100","00111100","00000000","00000000"],"firstTry":[0.66,0.4,0.2]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":16,"seed":886922,"goals":[{"t":"collect","k":"cookie","n":45}],"stars":[0,2,5],"firstTry":[0.61,0.42,0.2]},
      {"sweets":"cookie donut mint gumdrop cupcake","moves":19,"seed":783202,"goals":[{"t":"dust"}],"stars":[0,4,7],"dust":["00220000","00220000","00220000","00220000","00220000","00220000","00220000","00220000"],"firstTry":[0.5,0.3,0.17]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":19,"seed":784211,"goals":[{"t":"dust"}],"stars":[0,5,8],"dust":["00000000","00000000","00022200","00022200","00022200","00000000","00000000","00000000"],"firstTry":[0.67,0.41,0.21]},
      {"sweets":"donut mint gumdrop cotton","moves":10,"seed":785220,"goals":[{"t":"make","s":"crystal","n":1},{"t":"dust"}],"stars":[0,4,6],"dust":["00011000","00011000","00011000","00011000","00011000","00011000","00011000","00011000"],"firstTry":[0.76,0.5,0.35]},
      {"sweets":"cookie donut cupcake cotton bear","moves":20,"seed":890958,"goals":[{"t":"dust"},{"t":"collect","k":"cupcake","n":35}],"stars":[0,6,11],"shape":["########","########",".######.","########","########",".######.","########","########"],"dust":["11110000","10000000","00000000","10000000","00000000","00000000","00000000","00000000"],"firstTry":[0.46,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut mint cupcake cotton bear","moves":35,"seed":787238,"goals":[{"t":"score","n":6100},{"t":"collect","k":"mint","n":30}],"stars":[6100,7500,8900],"boost":["crystal"],"firstTry":[0.67,0.42,0.2]},
      {"sweets":"cookie donut gumdrop cotton","moves":17,"seed":788247,"goals":[{"t":"score","n":8700}],"stars":[8700,11600,14800],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":24,"seed":789256,"goals":[{"t":"make","s":"stick","n":6},{"t":"collect","k":"cookie","n":40}],"stars":[0,7,10],"firstTry":[0.77,0.38,0.18]},
      {"sweets":"donut gumdrop cupcake cotton","moves":18,"seed":999723,"goals":[{"t":"dust"}],"stars":[0,5,7],"dust":["00000000","00000000","00200200","00200200","00200200","00200200","22222222","22222222"],"firstTry":[0.55,0.3,0.17]},
      {"sweets":"mint gumdrop cotton bear","moves":22,"seed":896003,"goals":[{"t":"collect","k":"mint","n":125},{"t":"collect","k":"gumdrop","n":125}],"stars":[0,4,7],"firstTry":[0.68,0.37,0.18]},
      {"sweets":"cookie donut cupcake cotton bear","moves":38,"seed":792283,"goals":[{"t":"score","n":19400},{"t":"dust"},{"t":"make","s":"stick","n":3}],"stars":[19400,22800,29400],"dust":["00000022","00000022","00000022","00000022","00000022","00000022","00000022","00000022"],"start":["crystal","bomb"],"firstTry":[0.4,0.21,0.05]}
    ],
    [
      {"sweets":"donut gumdrop cupcake cotton bear","moves":17,"seed":793292,"goals":[{"t":"score","n":4000},{"t":"make","s":"stick","n":4}],"stars":[4000,6800,8800],"firstTry":[0.76,0.5,0.31]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":35,"seed":899030,"goals":[{"t":"dust"}],"stars":[0,12,18],"dust":["01100000","01100000","01100000","01100000","01100000","01100000","01100000","01100000"],"firstTry":[0.7,0.42,0.2]},
      {"sweets":"cookie donut mint cotton bear","moves":12,"seed":795310,"goals":[{"t":"dust"}],"stars":[0,3,7],"dust":["11000011","11000011","00000000","00000000","00000000","00000000","00000000","00000000"],"start":["bomb","stick"],"firstTry":[0.59,0.4,0.18]},
      {"sweets":"cookie mint gumdrop cupcake","moves":16,"seed":796319,"goals":[{"t":"make","s":"stick","n":12}],"stars":[0,5,7],"firstTry":[0.63,0.27,0.14]},
      {"sweets":"donut mint gumdrop bear","moves":28,"seed":1006786,"goals":[{"t":"collect","k":"mint","n":20},{"t":"dust"}],"stars":[0,7,11],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"dust":["11000000","11000000","10000000","10000000","10000000","10000000","10000011","11100111"],"firstTry":[0.69,0.4,0.22]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":36,"seed":798337,"goals":[{"t":"score","n":9400},{"t":"dust"}],"stars":[9400,11800,14700],"dust":["11000000","11000000","00000000","00000000","00000000","00000000","11000000","11000000"],"boost":["stick"],"firstTry":[0.4,0.21,0.05]}
    ],
    [
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":33,"seed":904075,"goals":[{"t":"dust"}],"stars":[0,8,13],"dust":["00000000","00000000","10010010","10010010","10010010","10010111","00000111","00000111"],"firstTry":[0.77,0.51,0.32]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":17,"seed":800355,"goals":[{"t":"score","n":3200}],"stars":[3200,4000,5000],"shape":["####....","#####...","######..","#######.","########","########","########","########"],"firstTry":[0.69,0.4,0.2]},
      {"sweets":"mint gumdrop cupcake bear","moves":23,"seed":906093,"goals":[{"t":"collect","k":"cupcake","n":45},{"t":"collect","k":"bear","n":45}],"stars":[0,4,7],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"start":["stick"],"firstTry":[0.76,0.44,0.2]},
      {"sweets":"cookie cupcake cotton bear","moves":18,"seed":1221289,"goals":[{"t":"collect","k":"bear","n":100}],"stars":[0,2,5],"firstTry":[0.58,0.43,0.2]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":30,"seed":803382,"goals":[{"t":"make","s":"bomb","n":2},{"t":"dust"}],"stars":[0,7,13],"dust":["00000000","02222000","02222000","02222000","02222000","00000000","00000000","00000000"],"start":["crystal","crystal"],"firstTry":[0.49,0.31,0.14]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":23,"seed":804391,"goals":[{"t":"collect","k":"cupcake","n":30}],"stars":[0,4,7],"firstTry":[0.45,0.21,0.06]}
    ],
    [
      {"sweets":"donut gumdrop cupcake cotton","moves":21,"seed":805400,"goals":[{"t":"collect","k":"gumdrop","n":75},{"t":"make","s":"bomb","n":7}],"stars":[0,5,8],"start":["stick"],"firstTry":[0.73,0.38,0.22]},
      {"sweets":"cookie donut mint cotton","moves":20,"seed":1434783,"goals":[{"t":"score","n":27600},{"t":"make","s":"crystal","n":1}],"stars":[27600,38400,49800],"boost":["bomb"],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"cookie donut mint gumdrop","moves":21,"seed":807418,"goals":[{"t":"make","s":"bomb","n":11}],"stars":[0,5,8],"start":["stick"],"firstTry":[0.61,0.3,0.15]},
      {"sweets":"cookie gumdrop cotton bear","moves":19,"seed":808427,"goals":[{"t":"collect","k":"cotton","n":100}],"stars":[0,3,6],"firstTry":[0.6,0.38,0.19]},
      {"sweets":"mint cupcake cotton bear","moves":10,"seed":809436,"goals":[{"t":"dust"}],"stars":[0,2,4],"dust":["11000011","11000011","00000000","00000000","00000000","00000000","00000000","00000000"],"firstTry":[0.63,0.43,0.23]},
      {"sweets":"cookie mint gumdrop cotton","moves":22,"seed":810445,"goals":[{"t":"score","n":10000},{"t":"make","s":"stick","n":5},{"t":"collect","k":"gumdrop","n":30}],"stars":[10000,12600,17900],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"start":["stick"],"firstTry":[0.41,0.21,0.05]}
    ],
    [
      {"sweets":"cookie donut cupcake cotton","moves":19,"seed":811454,"goals":[{"t":"collect","k":"cotton","n":90}],"stars":[0,4,6],"firstTry":[0.74,0.48,0.31]},
      {"sweets":"cookie donut cupcake cotton","moves":12,"seed":812463,"goals":[{"t":"score","n":18000},{"t":"dust"}],"stars":[18000,27700,35600],"dust":["00000000","00000000","10111110","10111110","10111110","10111110","00000000","00000000"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":22,"seed":813472,"goals":[{"t":"make","s":"stick","n":2}],"stars":[0,9,13],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"firstTry":[0.59,0.31,0.16]},
      {"sweets":"cookie donut gumdrop cotton","moves":17,"seed":814481,"goals":[{"t":"score","n":29300}],"stars":[29300,38500,46400],"shape":["########","########",".######.","########","########",".######.","########","########"],"start":["crystal"],"firstTry":[0.65,0.41,0.2]},
      {"sweets":"donut mint cupcake cotton","moves":24,"seed":815490,"goals":[{"t":"score","n":46400},{"t":"dust"}],"stars":[46400,59000,74200],"dust":["22222222","21000002","20000002","20000002","20000002","20000002","20000012","22222222"],"start":["bomb","bomb"],"boost":["stick","bomb"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"cookie gumdrop cupcake bear","moves":18,"seed":921228,"goals":[{"t":"score","n":34700},{"t":"collect","k":"gumdrop","n":25},{"t":"dust"}],"stars":[34700,45600,64200],"dust":["11111111","10000001","10000001","10000001","10000001","10000001","22000001","22111111"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"mint gumdrop cupcake bear","moves":20,"seed":817508,"goals":[{"t":"make","s":"bomb","n":9}],"stars":[0,5,8],"firstTry":[0.67,0.39,0.19]},
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":20,"seed":923246,"goals":[{"t":"collect","k":"cotton","n":55}],"stars":[0,4,7],"firstTry":[0.57,0.28,0.14]},
      {"sweets":"cookie donut mint bear","moves":13,"seed":1028984,"goals":[{"t":"score","n":17400},{"t":"make","s":"crystal","n":1}],"stars":[17400,24200,31900],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"donut mint cotton bear","moves":11,"seed":820535,"goals":[{"t":"make","s":"stick","n":4},{"t":"dust"}],"stars":[0,3,5],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00111100","11111111","00000000","00000000","00000000","00000000","00000000"],"firstTry":[0.65,0.37,0.19]},
      {"sweets":"cookie donut mint gumdrop bear","moves":26,"seed":821544,"goals":[{"t":"dust"}],"stars":[0,7,13],"dust":["10000000","01000000","00100000","00010000","00001000","00000100","00000010","00000001"],"firstTry":[0.65,0.41,0.19]},
      {"sweets":"cookie gumdrop cotton bear","moves":18,"seed":822553,"goals":[{"t":"collect","k":"gumdrop","n":115}],"stars":[0,3,6],"shape":["########","########","########","########","#######.","######..","#####...","####...."],"start":["stick","crystal","bomb"],"firstTry":[0.43,0.21,0.04]}
    ],
    [
      {"sweets":"cookie mint gumdrop cotton bear","moves":19,"seed":823562,"goals":[{"t":"collect","k":"cookie","n":50}],"stars":[0,3,6],"start":["bomb"],"firstTry":[0.63,0.42,0.2]},
      {"sweets":"donut mint cupcake cotton bear","moves":22,"seed":824571,"goals":[{"t":"collect","k":"bear","n":25},{"t":"dust"}],"stars":[0,2,5],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"dust":["11110000","10000000","10000000","10000000","00000000","00000000","00000000","00000000"],"firstTry":[0.48,0.34,0.14]},
      {"sweets":"cookie donut mint gumdrop bear","moves":16,"seed":825580,"goals":[{"t":"score","n":7800}],"stars":[7800,10200,12500],"start":["stick"],"firstTry":[0.66,0.41,0.2]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":17,"seed":826589,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,9,11],"firstTry":[0.83,0.48,0.34]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":15,"seed":827598,"goals":[{"t":"dust"}],"stars":[0,5,9],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00000000","01000000","00000000","00100100","00100100","00100100","00100110","00000000"],"start":["bomb"],"firstTry":[0.66,0.41,0.18]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":32,"seed":828607,"goals":[{"t":"score","n":16200},{"t":"collect","k":"cupcake","n":30},{"t":"dust"}],"stars":[16200,20200,26300],"dust":["00022000","00022000","00022000","02022002","02022002","02022002","02022002","00022000"],"firstTry":[0.41,0.21,0.05]}
    ],
    [
      {"sweets":"mint gumdrop cotton bear","moves":21,"seed":829616,"goals":[{"t":"score","n":25900},{"t":"dust"}],"stars":[25900,39400,48400],"dust":["00000022","00000220","00000022","00000000","00000000","00000000","00000000","00000220"],"firstTry":[0.55,0.3,0.15]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":25,"seed":935354,"goals":[{"t":"score","n":4500},{"t":"make","s":"stick","n":3}],"stars":[4500,5900,7100],"shape":["####....","#####...","######..","#######.","########","########","########","########"],"start":["bomb"],"boost":["stick","bomb","crystal"],"firstTry":[0.67,0.4,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":12,"seed":936363,"goals":[{"t":"dust"}],"stars":[0,6,7],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00000000","00000000","00000000","00111000","00111000","00000000","00000000","00000000"],"firstTry":[0.75,0.37,0.28]},
      {"sweets":"cookie donut mint cupcake bear","moves":16,"seed":832643,"goals":[{"t":"collect","k":"mint","n":35}],"stars":[0,4,5],"start":["stick"],"firstTry":[0.84,0.45,0.33]},
      {"sweets":"cookie donut cupcake cotton","moves":21,"seed":833652,"goals":[{"t":"score","n":34300}],"stars":[34300,43500,54400],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":26,"seed":939390,"goals":[{"t":"collect","k":"mint","n":50},{"t":"make","s":"stick","n":8}],"stars":[0,4,8],"firstTry":[0.47,0.2,0.06]}
    ],
    [
      {"sweets":"cookie mint gumdrop cupcake bear","moves":22,"seed":835670,"goals":[{"t":"collect","k":"cupcake","n":40}],"stars":[0,5,8],"firstTry":[0.7,0.37,0.21]},
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":20,"seed":836679,"goals":[{"t":"dust"}],"stars":[0,6,10],"shape":["########","########","########","########","#######.","######..","#####...","####...."],"dust":["10000000","01000000","00100000","01011001","01001000","01001100","01001000","00000000"],"start":["stick"],"firstTry":[0.68,0.39,0.21]},
      {"sweets":"cookie donut gumdrop cotton","moves":20,"seed":837688,"goals":[{"t":"make","s":"bomb","n":11}],"stars":[0,5,7],"firstTry":[0.56,0.3,0.17]},
      {"sweets":"cookie donut cotton bear","moves":12,"seed":1048155,"goals":[{"t":"score","n":11000},{"t":"make","s":"stick","n":5}],"stars":[11000,16500,22000],"start":["stick"],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":26,"seed":1153893,"goals":[{"t":"dust"}],"stars":[0,7,11],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"dust":["00000110","00000110","00000100","00011000","00011000","00011100","00000110","00000110"],"firstTry":[0.65,0.39,0.22]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":14,"seed":945444,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":2}],"stars":[0,5,8],"dust":["00000000","00000000","00011100","00011100","00011100","00000000","00000000","00000000"],"start":["bomb"],"firstTry":[0.45,0.22,0.07]}
    ],
    [
      {"sweets":"cookie donut mint cupcake","moves":21,"seed":841724,"goals":[{"t":"collect","k":"cupcake","n":120},{"t":"make","s":"bomb","n":12}],"stars":[0,4,8],"firstTry":[0.65,0.42,0.2]},
      {"sweets":"cookie donut cupcake cotton","moves":21,"seed":1261649,"goals":[{"t":"make","s":"crystal","n":3}],"stars":[0,10,14],"start":["crystal"],"firstTry":[0.83,0.51,0.31]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":38,"seed":843742,"goals":[{"t":"dust"},{"t":"collect","k":"bear","n":35}],"stars":[0,6,11],"shape":["..####..","..####..","..####..","..####..",".######.",".######.","########","########"],"dust":["00000000","00000000","00100000","00010000","00001000","00000100","00000011","00111111"],"firstTry":[0.65,0.41,0.2]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":24,"seed":844751,"goals":[{"t":"score","n":10200},{"t":"make","s":"bomb","n":2}],"stars":[10200,13600,17000],"boost":["stick","bomb","crystal"],"firstTry":[0.56,0.31,0.15]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":22,"seed":845760,"goals":[{"t":"score","n":3900}],"stars":[3900,4900,6000],"firstTry":[0.65,0.41,0.21]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":22,"seed":951498,"goals":[{"t":"make","s":"stick","n":3},{"t":"collect","k":"cookie","n":20}],"stars":[0,4,10],"shape":["########","########",".######.","########","########",".######.","########","########"],"firstTry":[0.5,0.22,0.06]}
    ],
    [
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":18,"seed":952507,"goals":[{"t":"make","s":"bomb","n":3}],"stars":[0,6,10],"start":["bomb"],"firstTry":[0.68,0.41,0.2]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":22,"seed":848787,"goals":[{"t":"score","n":10800}],"stars":[10800,13800,16800],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":24,"seed":849796,"goals":[{"t":"make","s":"bomb","n":3},{"t":"collect","k":"gumdrop","n":30}],"stars":[0,6,11],"firstTry":[0.64,0.41,0.22]},
      {"sweets":"donut mint cupcake cotton bear","moves":25,"seed":850805,"goals":[{"t":"dust"},{"t":"collect","k":"cotton","n":35}],"stars":[0,4,7],"dust":["00000000","00000000","00111100","00111100","00111100","00111100","00000000","00000000"],"firstTry":[0.69,0.37,0.19]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":17,"seed":851814,"goals":[{"t":"collect","k":"bear","n":40}],"stars":[0,3,5],"firstTry":[0.52,0.27,0.12]},
      {"sweets":"donut mint gumdrop cotton bear","moves":25,"seed":957552,"goals":[{"t":"collect","k":"cotton","n":20},{"t":"make","s":"bomb","n":2}],"stars":[0,10,14],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"start":["stick"],"firstTry":[0.43,0.2,0.06]}
    ],
    [
      {"sweets":"donut gumdrop cupcake cotton bear","moves":20,"seed":958561,"goals":[{"t":"collect","k":"bear","n":30},{"t":"dust"}],"stars":[0,3,6],"dust":["11110000","10000000","10000000","10000000","00000000","00000000","00000000","00000000"],"firstTry":[0.7,0.52,0.31]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":19,"seed":854841,"goals":[{"t":"score","n":3800},{"t":"collect","k":"cotton","n":20}],"stars":[3800,5200,6600],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"start":["stick"],"boost":["stick","bomb","crystal"],"firstTry":[0.66,0.41,0.21]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":25,"seed":960579,"goals":[{"t":"score","n":7100},{"t":"make","s":"stick","n":5}],"stars":[7100,9500,11600],"shape":["########","########",".######.","########","########",".######.","########","########"],"firstTry":[0.66,0.4,0.21]},
      {"sweets":"donut cupcake cotton bear","moves":14,"seed":856859,"goals":[{"t":"dust"}],"stars":[0,4,7],"dust":["11111111","11000001","10000001","10000001","10000001","10000001","10000011","11111111"],"firstTry":[0.61,0.32,0.13]},
      {"sweets":"cookie donut cupcake cotton bear","moves":22,"seed":857868,"goals":[{"t":"make","s":"stick","n":8}],"stars":[0,5,8],"firstTry":[0.66,0.38,0.21]},
      {"sweets":"donut mint gumdrop cotton bear","moves":30,"seed":858877,"goals":[{"t":"make","s":"stick","n":4},{"t":"dust"}],"stars":[0,7,14],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"dust":["11111100","10000000","10000000","10000000","10000000","10000000","00000000","00000000"],"firstTry":[0.42,0.21,0.05]}
    ],
    [
      {"sweets":"donut mint gumdrop cupcake bear","moves":22,"seed":859886,"goals":[{"t":"collect","k":"mint","n":45}],"stars":[0,4,6],"firstTry":[0.59,0.3,0.18]},
      {"sweets":"donut mint gumdrop cupcake","moves":12,"seed":1070353,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":3}],"stars":[0,3,5],"dust":["00000000","00000000","00222200","00222200","00222200","00222200","00000000","00000000"],"firstTry":[0.75,0.46,0.23]},
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":37,"seed":861904,"goals":[{"t":"dust"}],"stars":[0,7,12],"dust":["11111111","10000001","10000001","10000001","10000001","10000001","11000001","11111111"],"start":["bomb","bomb"],"firstTry":[0.74,0.5,0.31]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":21,"seed":1072371,"goals":[{"t":"make","s":"stick","n":7}],"stars":[0,6,9],"firstTry":[0.7,0.41,0.23]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":18,"seed":863922,"goals":[{"t":"score","n":6500}],"stars":[6500,8600,10400],"firstTry":[0.67,0.4,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":25,"seed":864931,"goals":[{"t":"score","n":5200},{"t":"collect","k":"cupcake","n":20}],"stars":[5200,6300,8400],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"firstTry":[0.43,0.21,0.05]}
    ],
    [
      {"sweets":"mint gumdrop cotton bear","moves":29,"seed":865940,"goals":[{"t":"score","n":36600},{"t":"dust"}],"stars":[36600,49000,61200],"dust":["22000022","22000022","00000000","20000000","20000000","20000000","20000000","22222000"],"boost":["bomb"],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"donut mint gumdrop cotton","moves":20,"seed":866949,"goals":[{"t":"collect","k":"donut","n":45}],"stars":[0,4,6],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"firstTry":[0.83,0.5,0.32]},
      {"sweets":"cookie donut cupcake cotton bear","moves":20,"seed":972687,"goals":[{"t":"collect","k":"cotton","n":20},{"t":"make","s":"stick","n":3}],"stars":[0,7,10],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"start":["bomb","stick"],"firstTry":[0.66,0.31,0.14]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":18,"seed":868967,"goals":[{"t":"score","n":2900}],"stars":[2900,3700,4800],"firstTry":[0.66,0.42,0.21]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":19,"seed":869976,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,7,11],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"firstTry":[0.74,0.42,0.2]},
      {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":21,"seed":870985,"goals":[{"t":"score","n":6000}],"stars":[6000,7400,9200],"firstTry":[0.42,0.21,0.06]}
    ],
    [
      {"sweets":"cookie mint cupcake cotton bear","moves":17,"seed":871994,"goals":[{"t":"make","s":"stick","n":3},{"t":"dust"}],"stars":[0,4,8],"shape":["########","########","########","########",".#######","..######","...#####","....####"],"dust":["00000001","00000010","00000100","00001000","00010000","00100000","00000000","00000000"],"firstTry":[0.59,0.42,0.21]},
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":35,"seed":873003,"goals":[{"t":"score","n":4200},{"t":"make","s":"stick","n":3}],"stars":[4200,5200,6000],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"firstTry":[0.57,0.3,0.15]},
      {"sweets":"cookie donut gumdrop cotton","moves":12,"seed":1188199,"goals":[{"t":"dust"}],"stars":[0,3,6],"dust":["00222222","00000002","00000002","00000002","00000002","00000002","00000000","00000000"],"firstTry":[0.69,0.43,0.18]},
      {"sweets":"cookie mint cupcake bear","moves":19,"seed":875021,"goals":[{"t":"collect","k":"cupcake","n":50}],"stars":[0,2,4],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"start":["bomb"],"firstTry":[0.55,0.38,0.21]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":17,"seed":876030,"goals":[{"t":"collect","k":"bear","n":35}],"stars":[0,3,5],"start":["stick","crystal"],"firstTry":[0.78,0.5,0.33]},
      {"sweets":"cookie mint cotton bear","moves":20,"seed":877039,"goals":[{"t":"collect","k":"mint","n":115}],"stars":[0,3,7],"firstTry":[0.35,0.18,0.05]}
    ],
    [
      {"sweets":"donut mint gumdrop cotton bear","moves":16,"seed":878048,"goals":[{"t":"dust"}],"stars":[0,4,7],"dust":["00000000","00000000","00000000","00000000","11111111","11111111","00000000","00000000"],"start":["stick"],"firstTry":[0.64,0.42,0.19]},
      {"sweets":"donut mint cupcake cotton","moves":18,"seed":879057,"goals":[{"t":"score","n":26800}],"stars":[26800,34800,44500],"start":["bomb","bomb"],"boost":["bomb"],"firstTry":[0.75,0.5,0.3]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":20,"seed":984795,"goals":[{"t":"collect","k":"cotton","n":40},{"t":"collect","k":"cupcake","n":40}],"stars":[0,4,7],"firstTry":[0.71,0.39,0.2]},
      {"sweets":"donut mint cupcake cotton bear","moves":22,"seed":881075,"goals":[{"t":"make","s":"stick","n":7}],"stars":[0,4,7],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"start":["bomb"],"firstTry":[0.57,0.39,0.22]},
      {"sweets":"donut mint cupcake cotton","moves":22,"seed":882084,"goals":[{"t":"score","n":55700}],"stars":[55700,69700,78600],"start":["stick","stick"],"boost":["stick","bomb","crystal"],"firstTry":[0.56,0.3,0.15]},
      {"sweets":"cookie mint gumdrop cotton bear","moves":27,"seed":883093,"goals":[{"t":"make","s":"stick","n":8},{"t":"collect","k":"cotton","n":50},{"t":"collect","k":"gumdrop","n":50}],"stars":[0,4,8],"firstTry":[0.4,0.19,0.06]}
    ],
    [
      {"sweets":"donut mint cupcake cotton bear","moves":20,"seed":884102,"goals":[{"t":"make","s":"stick","n":6}],"stars":[0,6,10],"firstTry":[0.76,0.44,0.18]},
      {"sweets":"donut gumdrop cupcake bear","moves":22,"seed":885111,"goals":[{"t":"score","n":25900},{"t":"dust"}],"stars":[25900,34700,41700],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00022000","00022000","20022020","20022020","20022020","20022020","00022000","00022000"],"firstTry":[0.56,0.3,0.15]},
      {"sweets":"cookie mint cupcake bear","moves":17,"seed":886120,"goals":[{"t":"score","n":18200}],"stars":[18200,24200,30800],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"firstTry":[0.65,0.4,0.2]},
      {"sweets":"donut gumdrop cupcake cotton bear","moves":22,"seed":991858,"goals":[{"t":"make","s":"stick","n":7}],"stars":[0,7,9],"firstTry":[0.81,0.47,0.32]},
      {"sweets":"cookie mint gumdrop cupcake bear","moves":24,"seed":992867,"goals":[{"t":"collect","k":"bear","n":45},{"t":"make","s":"stick","n":7}],"stars":[0,4,7],"start":["bomb"],"firstTry":[0.67,0.43,0.22]},
      {"sweets":"cookie donut mint gumdrop cupcake","moves":26,"seed":993876,"goals":[{"t":"dust"}],"stars":[0,10,17],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"dust":["00000000","00000000","00000000","00000000","00000000","00000011","11000000","00011000"],"firstTry":[0.42,0.19,0.05]}
    ],
    [
      {"sweets":"cookie donut cupcake bear","moves":24,"seed":994885,"goals":[{"t":"collect","k":"cupcake","n":30},{"t":"dust"}],"stars":[0,6,11],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"dust":["00000011","00000011","00011011","00011011","00000111","00000011","00000011","00000011"],"start":["crystal"],"firstTry":[0.66,0.42,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake","moves":33,"seed":1100623,"goals":[{"t":"make","s":"stick","n":4},{"t":"dust"}],"stars":[0,9,15],"dust":["00000000","00000000","00000000","00000000","00000000","00000222","00000222","00000222"],"firstTry":[0.66,0.39,0.19]},
      {"sweets":"donut cupcake cotton bear","moves":23,"seed":996903,"goals":[{"t":"make","s":"bomb","n":11},{"t":"collect","k":"bear","n":105}],"stars":[0,5,8],"firstTry":[0.58,0.3,0.15]},
      {"sweets":"cookie mint gumdrop cupcake cotton","moves":20,"seed":997912,"goals":[{"t":"score","n":6500},{"t":"make","s":"stick","n":5}],"stars":[6500,8900,12000],"boost":["bomb"],"firstTry":[0.65,0.41,0.21]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":24,"seed":894192,"goals":[{"t":"dust"}],"stars":[0,5,9],"dust":["00000000","02000020","02000020","02000020","02000020","00000000","00000000","00000000"],"firstTry":[0.74,0.48,0.28]},
      {"sweets":"cookie donut mint gumdrop","moves":21,"seed":999930,"goals":[{"t":"make","s":"bomb","n":3},{"t":"dust"},{"t":"collect","k":"donut","n":35}],"stars":[0,5,10],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"dust":["00000000","00000000","00022000","00222200","10222200","10022000","10000000","11110000"],"firstTry":[0.4,0.2,0.06]}
    ],
    [
      {"sweets":"cookie donut mint gumdrop cotton bear","moves":20,"seed":1210397,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,7,12],"firstTry":[0.71,0.42,0.19]},
      {"sweets":"cookie donut mint cupcake cotton bear","moves":19,"seed":897219,"goals":[{"t":"score","n":3600},{"t":"collect","k":"mint","n":20}],"stars":[3600,4700,5600],"firstTry":[0.58,0.32,0.15]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":19,"seed":1002957,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,8,11],"firstTry":[0.7,0.38,0.22]},
      {"sweets":"cookie donut mint cotton bear","moves":23,"seed":899237,"goals":[{"t":"dust"},{"t":"collect","k":"mint","n":30}],"stars":[0,6,9],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00200200","00200200","00200200","00200200","00000000","00000000"],"start":["stick","stick"],"firstTry":[0.85,0.51,0.28]},
      {"sweets":"cookie donut mint gumdrop bear","moves":18,"seed":900246,"goals":[{"t":"collect","k":"cookie","n":30}],"stars":[0,5,8],"firstTry":[0.74,0.38,0.17]},
      {"sweets":"mint gumdrop cupcake cotton bear","moves":37,"seed":901255,"goals":[{"t":"score","n":20300},{"t":"dust"}],"stars":[20300,24200,29900],"dust":["00022000","00022000","00022000","00022002","00022002","00022002","00022002","00022222"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie donut cupcake cotton bear","moves":21,"seed":902264,"goals":[{"t":"score","n":7900},{"t":"collect","k":"cupcake","n":35}],"stars":[7900,10400,13500],"firstTry":[0.67,0.42,0.2]},
      {"sweets":"cookie donut gumdrop bear","moves":21,"seed":903273,"goals":[{"t":"collect","k":"cookie","n":105}],"stars":[0,5,8],"firstTry":[0.76,0.41,0.19]},
      {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":22,"seed":904282,"goals":[{"t":"make","s":"stick","n":4}],"stars":[0,11,15],"firstTry":[0.84,0.49,0.32]},
      {"sweets":"cookie donut mint gumdrop cupcake","moves":18,"seed":905291,"goals":[{"t":"score","n":6400}],"stars":[6400,8500,10200],"firstTry":[0.65,0.41,0.21]},
      {"sweets":"cookie gumdrop cupcake bear","moves":13,"seed":906300,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":2}],"stars":[0,4,6],"shape":["########","########","########","########","#######.","######..","#####...","####...."],"dust":["00000000","00000000","10000000","10000000","10000000","10000000","10000000","11110000"],"firstTry":[0.62,0.34,0.14]},
      {"sweets":"donut gumdrop cupcake cotton","moves":26,"seed":907309,"goals":[{"t":"score","n":10800},{"t":"make","s":"bomb","n":2}],"stars":[10800,14100,19700],"shape":["########","##.##.##","##.##.##","########","########","##.##.##","##.##.##","########"],"firstTry":[0.4,0.2,0.05]}
    ],
    [
      {"sweets":"cookie gumdrop cupcake cotton","moves":21,"seed":908318,"goals":[{"t":"collect","k":"cotton","n":120},{"t":"collect","k":"cupcake","n":120}],"stars":[0,3,6],"firstTry":[0.64,0.42,0.23]},
      {"sweets":"cookie donut gumdrop cotton bear","moves":22,"seed":909327,"goals":[{"t":"make","s":"stick","n":7}],"stars":[0,5,8],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"firstTry":[0.54,0.28,0.17]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":16,"seed":910336,"goals":[{"t":"score","n":2500}],"stars":[2500,3200,4000],"firstTry":[0.67,0.42,0.22]},
      {"sweets":"cookie gumdrop cupcake cotton bear","moves":12,"seed":1120803,"goals":[{"t":"make","s":"stick","n":3},{"t":"dust"}],"stars":[0,3,6],"dust":["11111000","10000000","10000000","10000000","10000000","00000000","00000000","00000000"],"start":["bomb","bomb"],"firstTry":[0.64,0.45,0.2]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":37,"seed":912354,"goals":[{"t":"dust"},{"t":"collect","k":"mint","n":25}],"stars":[0,7,10],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00001100","01000000","00000001","00000001","00000000","00000000","00000010","00000000"],"start":["bomb"],"firstTry":[0.81,0.47,0.28]},
      {"sweets":"cookie donut gumdrop cupcake bear","moves":13,"seed":1018092,"goals":[{"t":"score","n":5700},{"t":"make","s":"stick","n":4}],"stars":[5700,7400,10800],"start":["bomb"],"firstTry":[0.4,0.21,0.05]}
    ],
    [
      {"sweets":"cookie donut mint bear","moves":20,"seed":914372,"goals":[{"t":"score","n":6300}],"stars":[6300,7800,9000],"shape":["########","########","##....##","##.##.##","##.##.##","##....##","########","########"],"start":["crystal","bomb"],"firstTry":[0.76,0.5,0.31]},
      {"sweets":"cookie donut mint gumdrop cotton","moves":22,"seed":915381,"goals":[{"t":"collect","k":"gumdrop","n":50}],"stars":[0,3,6],"start":["stick","stick"],"firstTry":[0.59,0.32,0.16]},
      {"sweets":"mint cupcake cotton bear","moves":10,"seed":916390,"goals":[{"t":"score","n":12800},{"t":"collect","k":"cupcake","n":30}],"stars":[12800,21300,28100],"firstTry":[0.66,0.41,0.2]},
      {"sweets":"donut mint cotton bear","moves":17,"seed":917399,"goals":[{"t":"score","n":19900},{"t":"dust"}],"stars":[19900,30100,39400],"dust":["02200000","02200000","02200000","02200000","02200000","02200000","02200000","02200000"],"firstTry":[0.66,0.4,0.2]},
      {"sweets":"donut mint gumdrop cupcake cotton bear","moves":18,"seed":1023137,"goals":[{"t":"make","s":"stick","n":3}],"stars":[0,7,10],"firstTry":[0.72,0.42,0.22]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":20,"seed":919417,"goals":[{"t":"score","n":7300}],"stars":[7300,8500,10500],"start":["bomb"],"firstTry":[0.42,0.2,0.05]}
    ],
    [
      {"sweets":"cookie mint gumdrop cupcake bear","moves":32,"seed":1025155,"goals":[{"t":"score","n":9700},{"t":"dust"}],"stars":[9700,13200,15900],"dust":["00000000","00000000","00000000","00000000","00000000","11111111","11111111","00000000"],"firstTry":[0.75,0.51,0.31]},
      {"sweets":"donut mint gumdrop cotton bear","moves":26,"seed":921435,"goals":[{"t":"collect","k":"mint","n":20},{"t":"dust"}],"stars":[0,9,12],"shape":["###..###","###..###","###..###","########","########","###..###","###..###","###..###"],"dust":["00000222","00000002","00000002","00000002","00000002","00000000","00000000","00000000"],"start":["bomb","crystal"],"firstTry":[0.59,0.28,0.14]},
      {"sweets":"mint gumdrop cupcake bear","moves":18,"seed":1027173,"goals":[{"t":"make","s":"stick","n":12}],"stars":[0,4,7],"start":["stick","bomb"],"firstTry":[0.68,0.4,0.18]},
      {"sweets":"cookie donut mint cotton","moves":10,"seed":1028182,"goals":[{"t":"score","n":7400},{"t":"collect","k":"donut","n":20}],"stars":[7400,10600,14200],"shape":["...#####","..######",".######.","######..","######..",".######.","..######","...#####"],"firstTry":[0.65,0.4,0.21]},
      {"sweets":"donut gumdrop cupcake cotton","moves":21,"seed":1029191,"goals":[{"t":"collect","k":"cotton","n":105}],"stars":[0,4,7],"firstTry":[0.64,0.37,0.2]},
      {"sweets":"donut mint cupcake cotton bear","moves":12,"seed":925471,"goals":[{"t":"make","s":"bomb","n":3},{"t":"dust"}],"stars":[0,6,9],"shape":["########","########",".######.","########","########",".######.","########","########"],"dust":["00000000","00000000","00111100","00111100","00111100","00111100","00000000","00000000"],"start":["crystal","bomb","stick"],"firstTry":[0.46,0.19,0.04]}
    ],
    [
      {"sweets":"cookie gumdrop cupcake cotton","moves":23,"seed":1031209,"goals":[{"t":"collect","k":"cupcake","n":75},{"t":"collect","k":"cotton","n":75}],"stars":[0,4,7],"shape":["########","########","########","###..###","###..###","########","########","########"],"firstTry":[0.62,0.39,0.2]},
      {"sweets":"cookie mint cupcake cotton bear","moves":21,"seed":927489,"goals":[{"t":"make","s":"stick","n":8},{"t":"collect","k":"mint","n":50}],"stars":[0,4,7],"start":["stick","bomb"],"firstTry":[0.57,0.32,0.16]},
      {"sweets":"cookie donut gumdrop cotton","moves":23,"seed":928498,"goals":[{"t":"dust"}],"stars":[0,6,9],"shape":["..####..","..####..","..####..","..####..","..####..","########","########","########"],"dust":["00002200","00002200","00002200","00002200","00022200","00202200","02002200","20002200"],"firstTry":[0.64,0.37,0.19]},
      {"sweets":"cookie donut gumdrop cotton","moves":17,"seed":929507,"goals":[{"t":"make","s":"bomb","n":8}],"stars":[0,6,9],"start":["bomb"],"firstTry":[0.77,0.49,0.29]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":26,"seed":930516,"goals":[{"t":"score","n":5600},{"t":"collect","k":"donut","n":30}],"stars":[5600,6700,7900],"start":["stick"],"firstTry":[0.65,0.4,0.21]},
      {"sweets":"cookie donut cupcake cotton bear","moves":12,"seed":931525,"goals":[{"t":"score","n":6100},{"t":"make","s":"stick","n":4}],"stars":[6100,8200,13100],"start":["stick","stick"],"firstTry":[0.41,0.21,0.05]}
    ],
    [
      {"sweets":"cookie donut gumdrop cupcake cotton","moves":19,"seed":1037263,"goals":[{"t":"make","s":"stick","n":7}],"stars":[0,6,9],"start":["stick","bomb"],"firstTry":[0.72,0.42,0.22]},
      {"sweets":"donut mint gumdrop cupcake cotton","moves":37,"seed":1143001,"goals":[{"t":"dust"}],"stars":[0,14,21],"shape":["########","########",".######.",".######.","..####..","..####..","..####..","..####.."],"dust":["22000000","22000000","02000000","02000000","00000000","00000000","00000000","00000000"],"firstTry":[0.7,0.39,0.19]},
      {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":22,"seed":934552,"goals":[{"t":"score","n":4300},{"t":"collect","k":"mint","n":20}],"stars":[4300,5200,6500],"boost":["bomb"],"firstTry":[0.65,0.42,0.21]},
      {"sweets":"cookie donut mint gumdrop cupcake bear","moves":22,"seed":935561,"goals":[{"t":"score","n":6000}],"stars":[6000,7300,8800],"start":["crystal"],"firstTry":[0.56,0.32,0.15]},
      {"sweets":"cookie donut mint cupcake","moves":13,"seed":936570,"goals":[{"t":"score","n":6400},{"t":"make","s":"stick","n":4}],"stars":[6400,9700,12700],"shape":["#####...","######..",".######.","..######","..######",".######.","######..","#####..."],"boost":["stick","bomb","crystal"],"firstTry":[0.76,0.51,0.3]},
      {"sweets":"cookie donut mint cupcake bear","moves":32,"seed":1042308,"goals":[{"t":"score","n":16400},{"t":"make","s":"crystal","n":1},{"t":"collect","k":"cupcake","n":30}],"stars":[16400,21000,28200],"firstTry":[0.4,0.2,0.05]}
    ]
  ];
  var DOZENS = [
    {"sweets":"donut gumdrop cupcake cotton bear","moves":29,"seed":1043317,"goals":[{"t":"make","s":"bomb","n":5},{"t":"collect","k":"donut","n":50},{"t":"collect","k":"cotton","n":50},{"t":"collect","k":"cupcake","n":50}],"stars":[0,5,10],"firstTry":[0.32,0.13,0.03]},
    {"sweets":"donut mint gumdrop cupcake cotton bear","moves":37,"seed":1358513,"goals":[{"t":"score","n":7200},{"t":"dust"},{"t":"collect","k":"donut","n":25},{"t":"collect","k":"bear","n":30}],"stars":[7200,7900,9400],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"dust":["00000000","00000000","00222000","00022000","00022000","00000000","00000000","00000000"],"start":["bomb","bomb","bomb"],"boost":["stick","bomb","crystal"],"firstTry":[0.33,0.14,0.03]},
    {"sweets":"cookie donut gumdrop cupcake bear","moves":11,"seed":940606,"goals":[{"t":"score","n":7500},{"t":"make","s":"crystal","n":1},{"t":"collect","k":"donut","n":25}],"stars":[7500,10400,15400],"start":["stick","stick"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":21,"seed":304729,"goals":[{"t":"score","n":6300},{"t":"make","s":"stick","n":3},{"t":"dust"}],"stars":[6300,8200,10100],"dust":["00000000","00000000","00111100","00111100","00111100","00111100","00000000","00000000"],"start":["bomb","bomb","crystal"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"cookie donut gumdrop cupcake bear","moves":24,"seed":1152082,"goals":[{"t":"score","n":7800},{"t":"make","s":"stick","n":4},{"t":"dust"},{"t":"collect","k":"donut","n":20}],"stars":[7800,9400,11400],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"dust":["00000000","00000000","00200000","00022000","02202220","00000220","00000000","00000000"],"firstTry":[0.31,0.13,0.03]},
    {"sweets":"donut mint gumdrop cupcake cotton bear","moves":24,"seed":1153091,"goals":[{"t":"collect","k":"mint","n":25},{"t":"make","s":"bomb","n":2},{"t":"collect","k":"cotton","n":25}],"stars":[0,9,14],"start":["crystal"],"firstTry":[0.37,0.13,0.03]},
    {"sweets":"cookie donut mint cupcake cotton","moves":18,"seed":944642,"goals":[{"t":"dust"},{"t":"make","s":"bomb","n":3},{"t":"collect","k":"cupcake","n":30},{"t":"collect","k":"mint","n":30}],"stars":[0,5,10],"dust":["00002200","00002200","00002200","00002200","00002200","00002200","00002222","00002222"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":29,"seed":829383,"goals":[{"t":"score","n":7800},{"t":"collect","k":"mint","n":25},{"t":"collect","k":"cookie","n":20}],"stars":[7800,9500,11500],"start":["stick"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"cookie donut mint gumdrop cupcake","moves":25,"seed":946660,"goals":[{"t":"score","n":13100},{"t":"dust"},{"t":"collect","k":"cupcake","n":20},{"t":"make","s":"bomb","n":2}],"stars":[13100,16100,21500],"dust":["00000000","00000000","00000000","02000020","02000020","02000020","02000020","00000000"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"cookie donut mint gumdrop cotton bear","moves":30,"seed":306747,"goals":[{"t":"score","n":7600},{"t":"collect","k":"gumdrop","n":25},{"t":"dust"}],"stars":[7600,9500,12300],"dust":["10000000","01000000","00100000","00010000","00001000","00000100","00000010","00000001"],"start":["stick","stick","crystal"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"cookie gumdrop cupcake cotton bear","moves":38,"seed":1158136,"goals":[{"t":"score","n":23800},{"t":"make","s":"crystal","n":1},{"t":"collect","k":"cupcake","n":30},{"t":"collect","k":"cookie","n":20}],"stars":[23800,28500,33700],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"start":["stick","stick","bomb"],"boost":["stick","bomb"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"cookie donut mint cupcake cotton bear","moves":26,"seed":307756,"goals":[{"t":"score","n":7300},{"t":"dust"},{"t":"collect","k":"bear","n":20},{"t":"collect","k":"cupcake","n":20}],"stars":[7300,8800,10900],"dust":["00011000","00011000","00011000","00011000","00011000","00011000","00011000","00011000"],"firstTry":[0.31,0.13,0.03]},
    {"sweets":"cookie donut mint gumdrop cotton bear","moves":39,"seed":950696,"goals":[{"t":"collect","k":"bear","n":35},{"t":"dust"},{"t":"collect","k":"mint","n":30}],"stars":[0,7,13],"dust":["11000000","11000000","00000000","01110000","01110000","01110000","00000011","00000011"],"start":["stick"],"firstTry":[0.34,0.11,0.03]},
    {"sweets":"cookie donut mint gumdrop cotton bear","moves":34,"seed":951705,"goals":[{"t":"score","n":8500},{"t":"dust"},{"t":"make","s":"stick","n":4}],"stars":[8500,10700,12700],"dust":["00000000","00200200","00200200","00222200","00222200","00022200","00000000","00000000"],"start":["stick"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"cookie donut cupcake cotton bear","moves":29,"seed":952714,"goals":[{"t":"score","n":9300},{"t":"collect","k":"bear","n":20},{"t":"collect","k":"donut","n":20},{"t":"dust"}],"stars":[9300,11100,13600],"shape":["########","########","########","..####..","..####..","..####..","..####..","..####.."],"dust":["11111111","11111111","11000000","00011000","00011000","00000000","00000000","00000000"],"boost":["bomb"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"cookie donut mint gumdrop cupcake bear","moves":32,"seed":204036,"goals":[{"t":"score","n":7500},{"t":"collect","k":"donut","n":20},{"t":"make","s":"stick","n":5}],"stars":[7500,9600,11800],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"donut mint gumdrop cupcake bear","moves":35,"seed":1164190,"goals":[{"t":"score","n":10100},{"t":"dust"},{"t":"make","s":"bomb","n":2}],"stars":[10100,12200,14900],"shape":["########","########","########","..####..","..####..","..####..","..####..","..####.."],"dust":["00000000","02002002","02002002","00002000","00002000","00000000","00000000","00000000"],"start":["stick"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"cookie donut mint gumdrop cotton bear","moves":37,"seed":833419,"goals":[{"t":"score","n":9000},{"t":"collect","k":"mint","n":25},{"t":"make","s":"stick","n":4}],"stars":[9000,10600,13500],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"cookie donut cupcake cotton bear","moves":20,"seed":956750,"goals":[{"t":"score","n":12200},{"t":"collect","k":"donut","n":35},{"t":"collect","k":"cotton","n":25}],"stars":[12200,14800,19400],"start":["bomb","bomb","bomb"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":23,"seed":1062488,"goals":[{"t":"make","s":"bomb","n":2},{"t":"collect","k":"cookie","n":25},{"t":"collect","k":"cupcake","n":25}],"stars":[0,7,10],"start":["bomb","bomb","stick"],"firstTry":[0.35,0.11,0.03]},
    {"sweets":"cookie donut gumdrop cupcake cotton","moves":29,"seed":1377684,"goals":[{"t":"make","s":"bomb","n":2},{"t":"dust"},{"t":"collect","k":"donut","n":35}],"stars":[0,6,11],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00200000","02200000","22200000","00000000","00000002","00000002","00000000","00002200"],"start":["bomb"],"firstTry":[0.34,0.12,0.03]},
    {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":33,"seed":729699,"goals":[{"t":"make","s":"crystal","n":1},{"t":"collect","k":"bear","n":20},{"t":"dust"}],"stars":[0,14,21],"shape":["########","########","########","###..###","###..###","########","########","########"],"dust":["00002200","00002200","00002200","00000200","00000200","00002200","00002200","00002200"],"start":["crystal","crystal","crystal"],"firstTry":[0.29,0.13,0.03]},
    {"sweets":"donut mint gumdrop cupcake bear","moves":35,"seed":1065515,"goals":[{"t":"score","n":17900},{"t":"make","s":"stick","n":5},{"t":"dust"},{"t":"collect","k":"mint","n":20}],"stars":[17900,22200,28000],"dust":["11111111","10000001","10000001","10000001","10000001","10000001","10000001","11111111"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":28,"seed":416521,"goals":[{"t":"make","s":"stick","n":4},{"t":"collect","k":"cookie","n":25},{"t":"dust"}],"stars":[0,4,7],"shape":["..####..","..####..","########","########","########","########","..####..","..####.."],"dust":["00000000","00000000","00222200","00222200","00222200","00222200","00000000","00000000"],"start":["bomb"],"firstTry":[0.29,0.13,0.03]},
    {"sweets":"cookie donut cupcake cotton bear","moves":27,"seed":962804,"goals":[{"t":"dust"},{"t":"collect","k":"cookie","n":35},{"t":"collect","k":"cotton","n":35}],"stars":[0,4,8],"shape":["##....##","###..###","########","########","########","########","###..###","##....##"],"dust":["00000000","00000000","00000000","00022200","00022200","00022200","00000000","00000000"],"firstTry":[0.32,0.12,0.03]},
    {"sweets":"cookie donut mint gumdrop cotton bear","moves":31,"seed":208072,"goals":[{"t":"collect","k":"cookie","n":30},{"t":"dust"},{"t":"collect","k":"donut","n":30}],"stars":[0,5,9],"dust":["00000000","02220000","02220000","02220000","00000000","00000000","00000000","00000000"],"firstTry":[0.35,0.11,0.03]},
    {"sweets":"cookie mint gumdrop cotton bear","moves":32,"seed":1279009,"goals":[{"t":"score","n":14300},{"t":"collect","k":"cookie","n":25},{"t":"make","s":"crystal","n":1}],"stars":[14300,18000,23400],"shape":["########","########","########","########",".#######","..######","...#####","....####"],"start":["stick","stick","bomb"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"cookie donut mint gumdrop cupcake bear","moves":36,"seed":209081,"goals":[{"t":"score","n":11300},{"t":"dust"},{"t":"collect","k":"bear","n":30}],"stars":[11300,13800,16900],"dust":["00000000","02002002","02002002","22022002","02202002","00000000","00000000","00000000"],"start":["bomb","stick","crystal"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"cookie donut mint cupcake cotton","moves":22,"seed":966840,"goals":[{"t":"make","s":"stick","n":5},{"t":"collect","k":"donut","n":35},{"t":"collect","k":"mint","n":35}],"stars":[0,4,7],"shape":["...##...","..####..",".######.","########","########",".######.","..####..","...##..."],"start":["bomb","stick"],"firstTry":[0.36,0.1,0.03]},
    {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":39,"seed":210090,"goals":[{"t":"make","s":"bomb","n":3},{"t":"collect","k":"gumdrop","n":35},{"t":"dust"},{"t":"collect","k":"cotton","n":25}],"stars":[0,7,15],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00000000","00000020","00000200","00002000","00020000","00200000","02000000","00000000"],"start":["stick","bomb"],"firstTry":[0.24,0.13,0.03]},
    {"sweets":"donut mint gumdrop cupcake cotton bear","moves":32,"seed":1387774,"goals":[{"t":"score","n":7200},{"t":"dust"},{"t":"collect","k":"mint","n":30}],"stars":[7200,8900,11100],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00000000","01001110","00000110","00000000","00000000","00000000","00001100","00000000"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":32,"seed":1284054,"goals":[{"t":"make","s":"stick","n":5},{"t":"dust"},{"t":"collect","k":"donut","n":20}],"stars":[0,9,14],"shape":["########","########","########","###..###","###..###","########","########","########"],"dust":["10000000","01000000","00100000","11100111","11100111","00000100","00000010","00000001"],"start":["stick","stick"],"firstTry":[0.34,0.11,0.03]},
    {"sweets":"donut mint gumdrop cotton bear","moves":30,"seed":1180334,"goals":[{"t":"score","n":16600},{"t":"make","s":"stick","n":4},{"t":"dust"},{"t":"collect","k":"gumdrop","n":25}],"stars":[16600,21800,27200],"dust":["11111111","10000001","10000001","10000001","10000001","10000001","10000001","11111111"],"start":["crystal","bomb"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"donut mint gumdrop cupcake cotton bear","moves":40,"seed":420557,"goals":[{"t":"dust"},{"t":"collect","k":"mint","n":30},{"t":"collect","k":"bear","n":30},{"t":"make","s":"stick","n":4}],"stars":[0,5,10],"dust":["00000000","22222222","22222222","00000000","00000000","00000000","00000000","00000000"],"firstTry":[0.28,0.13,0.03]},
    {"sweets":"donut mint gumdrop cupcake bear","moves":37,"seed":1601268,"goals":[{"t":"score","n":20400},{"t":"dust"},{"t":"collect","k":"bear","n":25}],"stars":[20400,26200,32300],"dust":["00000000","00000000","22222222","22222222","20020020","20020020","20020020","00000000"],"firstTry":[0.3,0.13,0.03]},
    {"sweets":"cookie donut mint gumdrop cupcake cotton","moves":40,"seed":973903,"goals":[{"t":"score","n":6600},{"t":"make","s":"stick","n":3},{"t":"dust"},{"t":"collect","k":"cupcake","n":30}],"stars":[6600,8000,9700],"shape":["#####...","######..",".######.","..######","..######",".######.","######..","#####..."],"dust":["00000000","00000000","00001110","00001110","00001110","00000000","00000000","00000000"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"cookie mint cupcake cotton bear","moves":23,"seed":1184370,"goals":[{"t":"make","s":"bomb","n":4},{"t":"collect","k":"cupcake","n":40},{"t":"collect","k":"cookie","n":40}],"stars":[0,5,9],"firstTry":[0.31,0.11,0.04]},
    {"sweets":"donut mint gumdrop cupcake bear","moves":23,"seed":1813753,"goals":[{"t":"make","s":"bomb","n":2},{"t":"collect","k":"gumdrop","n":25},{"t":"collect","k":"cupcake","n":25}],"stars":[0,7,10],"shape":["##....##","##....##","##....##","##....##","###..###","########","########","########"],"start":["bomb","stick","stick"],"firstTry":[0.36,0.12,0.04]},
    {"sweets":"cookie donut gumdrop cupcake cotton","moves":20,"seed":976930,"goals":[{"t":"make","s":"bomb","n":3},{"t":"collect","k":"gumdrop","n":25},{"t":"dust"}],"stars":[0,4,9],"dust":["22220000","20000000","20000000","20000000","00000000","00000000","00000000","00000000"],"firstTry":[0.26,0.11,0.03]},
    {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":39,"seed":946220,"goals":[{"t":"score","n":10700},{"t":"collect","k":"cotton","n":25},{"t":"collect","k":"gumdrop","n":25},{"t":"make","s":"stick","n":5}],"stars":[10700,13100,15800],"start":["bomb","stick"],"boost":["bomb"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"donut mint gumdrop cupcake bear","moves":27,"seed":1083677,"goals":[{"t":"make","s":"stick","n":9},{"t":"collect","k":"bear","n":60},{"t":"collect","k":"gumdrop","n":60}],"stars":[0,5,9],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"donut mint gumdrop cupcake cotton bear","moves":36,"seed":423584,"goals":[{"t":"score","n":8100},{"t":"dust"},{"t":"make","s":"stick","n":4}],"stars":[8100,10200,13400],"dust":["22200000","22200000","22200000","00000000","00000000","00000000","00000000","00000000"],"boost":["crystal"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"cookie mint gumdrop cupcake cotton","moves":32,"seed":1504611,"goals":[{"t":"score","n":13400},{"t":"dust"},{"t":"make","s":"stick","n":5},{"t":"collect","k":"mint","n":20}],"stars":[13400,17000,20600],"shape":["..####..",".######.","########","########","########","########",".######.","..####.."],"dust":["00111100","00011000","10011001","10011001","10011001","10011001","00011000","00111100"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"cookie donut gumdrop cupcake cotton bear","moves":26,"seed":948238,"goals":[{"t":"make","s":"stick","n":3},{"t":"collect","k":"cotton","n":20},{"t":"collect","k":"gumdrop","n":20}],"stars":[0,5,8],"shape":["#####...","######..",".######.","..######","..######",".######.","######..","#####..."],"firstTry":[0.35,0.11,0.03]},
    {"sweets":"donut gumdrop cupcake cotton bear","moves":24,"seed":1297171,"goals":[{"t":"score","n":16400},{"t":"make","s":"crystal","n":1},{"t":"dust"},{"t":"collect","k":"cupcake","n":20}],"stars":[16400,20600,24500],"dust":["00000000","00000000","00222200","00222200","22222222","22222222","00000000","00000000"],"start":["crystal","bomb","crystal"],"firstTry":[0.3,0.13,0.03]},
    {"sweets":"donut mint gumdrop cupcake cotton bear","moves":35,"seed":949247,"goals":[{"t":"score","n":11200},{"t":"collect","k":"gumdrop","n":20},{"t":"make","s":"stick","n":5},{"t":"collect","k":"cupcake","n":25}],"stars":[11200,13900,16400],"start":["bomb","stick"],"boost":["stick"],"firstTry":[0.31,0.13,0.03]},
    {"sweets":"donut mint gumdrop cotton bear","moves":34,"seed":985002,"goals":[{"t":"score","n":19000},{"t":"collect","k":"mint","n":20},{"t":"make","s":"crystal","n":1},{"t":"collect","k":"gumdrop","n":25}],"stars":[19000,23400,28300],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"cookie mint gumdrop cupcake cotton bear","moves":25,"seed":950256,"goals":[{"t":"make","s":"stick","n":3},{"t":"collect","k":"mint","n":20},{"t":"collect","k":"bear","n":20}],"stars":[0,4,7],"start":["stick"],"firstTry":[0.39,0.14,0.04]},
    {"sweets":"cookie mint gumdrop cotton bear","moves":31,"seed":987020,"goals":[{"t":"score","n":10700},{"t":"collect","k":"bear","n":20},{"t":"dust"},{"t":"collect","k":"mint","n":25}],"stars":[10700,12900,16200],"shape":["..####..","..####..","..####..","..####..",".######.",".######.","########","########"],"dust":["00000000","00000000","00000000","00111100","01111110","00000000","00000000","00000000"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"cookie donut mint gumdrop cupcake bear","moves":27,"seed":637078,"goals":[{"t":"score","n":7300},{"t":"collect","k":"cupcake","n":20},{"t":"make","s":"stick","n":3},{"t":"collect","k":"donut","n":20}],"stars":[7300,8800,10700],"start":["bomb"],"firstTry":[0.3,0.13,0.03]},
    {"sweets":"donut mint gumdrop cupcake bear","moves":24,"seed":989038,"goals":[{"t":"score","n":11100},{"t":"dust"},{"t":"make","s":"bomb","n":2},{"t":"collect","k":"cupcake","n":30}],"stars":[11100,15900,21600],"dust":["11111100","10000000","10000000","10000000","10000000","10000000","00000000","00000000"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"cookie donut mint gumdrop cotton bear","moves":40,"seed":428629,"goals":[{"t":"score","n":6700},{"t":"collect","k":"donut","n":35},{"t":"collect","k":"bear","n":20},{"t":"collect","k":"cotton","n":20}],"stars":[6700,7700,8500],"shape":["########",".######.","..####..","...##...","...##...","..####..",".######.","########"],"start":["crystal"],"boost":["crystal"],"firstTry":[0.34,0.12,0.03]},
    {"sweets":"cookie donut gumdrop cupcake cotton","moves":31,"seed":991056,"goals":[{"t":"score","n":17600},{"t":"make","s":"crystal","n":1},{"t":"dust"}],"stars":[17600,21900,26700],"dust":["00000000","00000000","00000000","00022200","00022200","00022200","00000000","00000000"],"start":["stick","bomb"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"donut mint gumdrop cupcake cotton bear","moves":20,"seed":220180,"goals":[{"t":"score","n":6900},{"t":"collect","k":"mint","n":20},{"t":"collect","k":"cotton","n":30}],"stars":[6900,8300,9800],"start":["bomb","bomb"],"boost":["stick","bomb"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"cookie gumdrop cupcake cotton bear","moves":34,"seed":993074,"goals":[{"t":"score","n":18900},{"t":"make","s":"crystal","n":1},{"t":"collect","k":"cotton","n":35},{"t":"collect","k":"gumdrop","n":30}],"stars":[18900,24600,30300],"firstTry":[0.3,0.13,0.03]},
    {"sweets":"cookie donut mint gumdrop cotton bear","moves":28,"seed":640105,"goals":[{"t":"score","n":7800},{"t":"make","s":"stick","n":3},{"t":"dust"},{"t":"collect","k":"cookie","n":25}],"stars":[7800,10000,13200],"dust":["00000000","00000000","00000000","00000000","00000000","11100000","11100000","11100000"],"start":["bomb","stick","stick"],"boost":["crystal"],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"mint gumdrop cupcake cotton bear","moves":21,"seed":1832924,"goals":[{"t":"score","n":13200},{"t":"dust"},{"t":"collect","k":"cotton","n":25},{"t":"make","s":"stick","n":5}],"stars":[13200,16500,21000],"dust":["00002200","00002200","00002200","00002200","00002200","00002200","00002200","00002200"],"start":["stick","stick","stick"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"cookie donut mint gumdrop cupcake bear","moves":31,"seed":955301,"goals":[{"t":"score","n":12400},{"t":"make","s":"stick","n":3},{"t":"collect","k":"gumdrop","n":25},{"t":"dust"}],"stars":[12400,14700,17000],"dust":["00000000","00000000","10010010","10010010","10010010","10010010","00000000","00000000"],"start":["stick","crystal","crystal"],"boost":["stick"],"firstTry":[0.31,0.12,0.03]},
    {"sweets":"donut mint cupcake cotton bear","moves":20,"seed":1625484,"goals":[{"t":"score","n":9200},{"t":"make","s":"stick","n":4},{"t":"collect","k":"cupcake","n":20},{"t":"collect","k":"cotton","n":20}],"stars":[9200,12800,16600],"firstTry":[0.3,0.12,0.03]},
    {"sweets":"donut mint gumdrop cupcake cotton bear","moves":32,"seed":432665,"goals":[{"t":"score","n":9400},{"t":"make","s":"stick","n":3},{"t":"collect","k":"cotton","n":20},{"t":"collect","k":"mint","n":35}],"stars":[9400,12000,14100],"boost":["stick"],"firstTry":[0.31,0.12,0.04]},
    {"sweets":"cookie donut gumdrop cotton bear","moves":28,"seed":1313315,"goals":[{"t":"make","s":"crystal","n":1},{"t":"collect","k":"gumdrop","n":25},{"t":"collect","k":"bear","n":25}],"stars":[0,12,17],"shape":["..####..","..####..","..####..","..####..",".######.",".######.","########","########"],"firstTry":[0.28,0.12,0.02]}
  ];
  var Fresh = { start: "2026-12-16", batches: BATCHES, dozens: DOZENS };
  if (typeof module !== 'undefined' && module.exports) module.exports = Fresh; else root.Fresh = Fresh;
})(this);
