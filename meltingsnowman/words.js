/*
 * The built-in words, by category and level, as comma-separated lists.
 * Easy: everyday words with common letters. Medium: longer or less common words.
 * Hard: short words and rare letters (J, Q, X, Z, K, V, Y...), which are hard to guess.
 * A word must appear only once in the whole file (tools/test_engine.js checks).
 */
(function (root) {
  'use strict';

  var WORDS = {
    'Animals': {
      easy: 'rabbit, turtle, monkey, kitten, puppy, tiger, horse, whale, sheep, mouse, goose, eagle, ' +
        'camel, panda, snake, otter, robin, beaver, donkey, parrot, lion, duck, frog, bear, chicken, ' +
        'spider, moose',
      medium: 'giraffe, dolphin, penguin, octopus, kangaroo, hamster, squirrel, flamingo, raccoon, ' +
        'hedgehog, gorilla, cheetah, lobster, peacock, tortoise, chipmunk, alligator, buffalo, ' +
        'porcupine, ostrich, butterfly, ladybug, caterpillar',
      hard: 'jaguar, lynx, yak, narwhal, axolotl, wombat, vulture, gazelle, coyote, jellyfish, armadillo, ' +
        'chinchilla, platypus, zebra, ibex, gnu, rat, cat, dog'
    },
    'Food & Drink': {
      easy: 'apple, bread, cheese, butter, carrot, cookie, banana, orange, pasta, salad, pizza, honey, ' +
        'toast, grapes, lemon, potato, tomato, cereal, muffin, pancake, popcorn, sandwich, cupcake',
      medium: 'avocado, broccoli, spaghetti, pretzel, blueberry, cinnamon, lasagna, burrito, coconut, ' +
        'mushroom, pineapple, strawberry, meatball, cucumber, oatmeal, hot chocolate, peanut ' +
        'butter, marshmallow',
      hard: 'quiche, kiwi, zucchini, yogurt, waffle, jalapeno, kumquat, squash, fudge, jam, kebab, ' +
        'quinoa, papaya, fig, jelly'
    },
    'Around the House': {
      easy: 'table, chair, pillow, blanket, window, mirror, carpet, kitchen, bathtub, lamp, clock, spoon, ' +
        'plate, teapot, towel, sofa, stairs, dresser, closet, oven, bedroom, garden hose, couch, ' +
        'alarm',
      medium: 'refrigerator, toothbrush, microwave, bookshelf, doorbell, curtain, dishwasher, mailbox, ' +
        'cupboard, flashlight, umbrella, scissors, toaster, bathroom, staircase, ceiling, chimney, ' +
        'laundry basket',
      hard: 'whisk, jug, faucet, vase, ladle, quilt, wok, pitcher, sieve, broom, mop, hook, fuse, futon, ' +
        'bed'
    },
    'Nature': {
      easy: 'river, ocean, forest, flower, island, mountain, sunset, meadow, desert, cloud, pebble, lake, ' +
        'stone, star, moon, spring, summer, fall, winter',
      medium: 'volcano, waterfall, thunder, lightning, canyon, tornado, hurricane, sunflower, lagoon, ' +
        'cactus, meteor, moonlight, earthquake, boulder, valley, glacier, autumn, tundra, ' +
        'prairie, dandelion, pinecone',
      hard: 'fjord, geyser, bayou, quartz, ivy, fern, kelp, gully, dew, haze, abyss, sky, moss, swamp, ' +
        'oak, sun, saguaro'
    },
    'Sports & Games': {
      easy: 'soccer, tennis, hockey, baseball, bowling, golf, skating, running, puzzle, marbles, ' +
        'checkers, dominoes, football, kickball, softball, hide and seek, relay race',
      medium: 'basketball, volleyball, badminton, gymnastics, wrestling, archery, cartwheel, hopscotch, ' +
        'trampoline, skateboard, crossword, karate, marathon, tug of war, jump rope, tag',
      hard: 'jigsaw, polo, lacrosse, judo, yoga, jacks, boxing, kayak, rugby, bingo, darts, chess, joust'
    },
    'Jobs': {
      easy: 'teacher, doctor, farmer, baker, nurse, pilot, singer, artist, dentist, painter, police ' +
        'officer, firefighter, mail carrier, chef, writer, dancer, coach',
      medium: 'astronaut, carpenter, plumber, mechanic, librarian, scientist, gardener, lifeguard, ' +
        'musician, architect, veterinarian, engineer, electrician, photographer, cashier, janitor',
      hard: 'jeweler, judge, jockey, zookeeper, sculptor, locksmith, juggler, cobbler, florist, butler, ' +
        'sheriff, welder'
    },
    'School': {
      easy: 'pencil, eraser, crayon, ruler, desk, lunch box, recess, homework, notebook, backpack, ' +
        'classroom, playground, reading, marker, study, test',
      medium: 'calculator, dictionary, principal, alphabet, science, history, geography, cafeteria, field ' +
        'trip, spelling bee, chalkboard, report card, library, homeroom, language arts, physical ' +
        'education',
      hard: 'quiz, exam, glue, chalk, math, essay, locker, globe, atlas, ink, algebra, vocabulary, ' +
        'journal, standardized'
    },
    'Things That Go': {
      easy: 'car, bus, train, truck, rocket, bicycle, boat, airplane, tractor, scooter, taxi, wagon, ' +
        'canoe, ambulance, fire truck, school bus',
      medium: 'helicopter, motorcycle, submarine, sailboat, spaceship, hot air balloon, bulldozer, ' +
        'limousine, tricycle, snowmobile, steamboat, garbage truck, ferry, unicycle, race car',
      hard: 'yacht, gondola, zeppelin, blimp, buggy, raft, glider, jet, moped, trolley, hovercraft, van'
    },
    'Clothing': {
      easy: 'shirt, pants, socks, shoes, jacket, sweater, dress, skirt, pajamas, boots, slippers, hoodie, ' +
        'apron, belt',
      medium: 'overalls, sneakers, sweatshirt, bathrobe, necklace, bracelet, cardigan, leggings, bow tie, ' +
        'tuxedo, uniform, turtleneck',
      hard: 'kimono, poncho, kilt, vest, bonnet, sombrero, wig, khakis, toga, beret, visor, jumpsuit, ' +
        'kerchief, shawl'
    },
    'Spring': {
      easy: 'puddle, rainbow, garden, raincoat, rain, tulip, bunny, seeds, nest, kite, chick, lamb, ' +
        'easter',
      medium: 'blossom, daffodil, rain boots, thunderstorm, earthworm, spring cleaning, ' +
        'flowerbed, greenhouse, birdhouse, watering can, cherry blossom, seedling',
      hard: 'bud, sprout, bloom, lily, drizzle, lilac, windy, iris, breezy, muddy, tadpole, hyacinth'
    },
    'Summer': {
      easy: 'beach, seashell, ice cream, lemonade, sandals, swimming, pool, picnic, sandcastle, camping, ' +
        'vacation, popsicle, hot dog, surfing',
      medium: 'watermelon, sunglasses, swimsuit, snorkeling, sunscreen, sprinkler, fireworks, campfire, ' +
        'barbecue, flip flops, beach ball, roller coaster, sunburn, hamburger',
      hard: 'humid, muggy, sunny, hot, firefly, sizzle, july, june, hammock, lazy, fan, boardwalk'
    },
    'Fall': {
      easy: 'leaves, acorn, pumpkin, harvest, rake, hayride, corn, candy, turkey, apple ' +
        'picking, haunted house, costume',
      medium: 'scarecrow, corn maze, trick or treat, thanksgiving, jack-o\'-lantern, cranberry, pumpkin ' +
        'pie, leaf pile, caramel apple, apple cider, migration, halloween, chestnut',
      hard: 'crisp, gourd, maple, hay, owl, fog, cobweb, witch, pecan, flannel, november, spooky'
    },
    'Winter': {
      easy: 'snowball, snowflake, mittens, scarf, icicle, sled, cocoa, fireplace, igloo, snowman, frost, ' +
        'snow day, ice skates, santa, christmas',
      medium: 'blizzard, snowplow, earmuffs, toboggan, snowboard, avalanche, hibernate, candy cane, ' +
        'gingerbread, evergreen, wreath, snow angel, frostbite, shovel, ski lift, snowdrift, hanukkah',
      hard: 'sleigh, parka, yeti, slush, sleet, chilly, ski, hail, hearth, frigid, icy, freezing, jack ' +
        'frost, cozy'
    },
    'Music': {
      easy: 'piano, guitar, drums, violin, trumpet, flute, music, concert, melody, band, radio, dancing, ' +
        'whistle, lullaby, bass',
      medium: 'saxophone, trombone, harmonica, xylophone, accordion, orchestra, clarinet, microphone, ' +
        'headphones, tambourine, cello, harp, ukulele, bagpipes, conductor, viola',
      hard: 'rhythm, jazz, banjo, kazoo, lyrics, oboe, tuba, gong, fiddle, bugle, choir, polka, waltz, ' +
        'hymn'
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = WORDS;
  else root.MSWords = WORDS;
})(this);
