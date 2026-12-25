/**
 * Word lists by subject, for word searches and scrambles made without a
 * model. A book about Christmas gets Christmas words on its first pages and
 * for as long as they last; the general lists in `offlineBanks.ts` follow.
 * Words are plain single words of 3 to 11 letters with no brand names, so
 * every list works in a grid and in a children's book.
 */

export interface WordTopic {
  id: string;
  /** Matched against the book's topic and the section's theme. */
  match: RegExp;
  lists: Record<string, string>;
}

export const WORD_TOPICS: WordTopic[] = [
  {
    id: "ocean",
    match: /\b(oceans?|seas?|undersea|underwater|marine|fish|whales?|dolphins?|sharks?|beach|mermaids?|nautical|coastal)\b/i,
    lists: {
      "Sea Animals": "whale dolphin shark octopus squid turtle lobster shrimp walrus otter seal manatee stingray jellyfish starfish oyster clam eel narwhal seahorse",
      "On the Beach": "sand bucket spade towel umbrella shell wave tide pebble gull driftwood sunhat sunglasses surfboard sunscreen cooler kite breeze pier cove",
      "The Coral Reef": "coral reef anemone clownfish sponge urchin angelfish grouper polyp lagoon snorkel diver bubbles algae kelp current shallow colorful parrotfish crab",
      "Ships and Sails": "ship anchor sail mast deck captain crew harbor lighthouse rudder compass voyage cargo hull rope buoy ferry yacht canoe dock",
      "Deep Water": "trench abyss submarine pressure darkness glowing anglerfish plankton seabed vent sonar explorer depth volcano krill current pearl treasure wreck island",
    },
  },
  {
    id: "dinosaurs",
    match: /\b(dinos?|dinosaurs?|t[ .-]?rex|jurassic|prehistoric|fossils?)\b/i,
    lists: {
      "Dinosaur Bodies": "claw horn tail spike plate crest teeth jaw scales neck footprint snout frill wing feather beak bone skull rib hip",
      "Digging for Fossils": "fossil shovel brush dig museum bone rock clay layer hammer tooth skeleton map helmet amber trowel discovery egg desert team",
      "The Dinosaur World": "swamp fern volcano jungle lava river forest mud giant herd nest hunter plant meteor valley cave thunder extinct reptile dragonfly",
      "Dinosaur Days": "stomp roar chase hatch graze swim run hide sleep eat swing charge soar splash climb guard lead follow drink rest",
    },
  },
  {
    id: "space",
    match: /\b(space|planets?|rockets?|astronauts?|galaxy|galaxies|solar system|aliens?|astronomy|stars? and)\b/i,
    lists: {
      "The Solar System": "solar moon earth mars venus mercury saturn jupiter neptune uranus pluto comet asteroid orbit planet ring crater eclipse star meteor",
      "Blast Off": "rocket launch countdown engine fuel booster capsule astronaut helmet mission control crew shuttle ignition landing gravity spacesuit hatch pilot tower",
      "The Night Sky": "star meteor galaxy twilight telescope nebula moonlight dipper aurora midnight cluster quasar sky comet glow shine satellite dark supernova pulsar",
      "Friendly Aliens": "alien saucer robot laser antenna signal beam gadget cosmic visitor travel green friend wave message spaceship crater wonder explore starship",
      "Space Station": "station module airlock tether oxygen solar panel robot float window experiment cargo dock radio crew supply tool hatch monitor spacewalk",
    },
  },
  {
    id: "vehicles",
    match: /\b(vehicles?|trucks?|cars?|trains?|planes?|airplanes?|diggers?|construction|transport\w*|things that go|racing)\b/i,
    lists: {
      "On the Road": "car truck bus van taxi scooter motorbike trailer jeep highway bridge tunnel traffic signal horn wheel engine map fuel driver",
      "Building Site": "digger crane bulldozer mixer loader dumper helmet concrete gravel brick girder shovel ladder drill hammer cement scaffold roller hoist pipe",
      "By Rail and Air": "train track station ticket signal whistle carriage plane pilot runway wing helicopter glider airport tower propeller jet rail tunnel engine",
      "To the Rescue": "ambulance siren firetruck ladder hose police rescue lifeboat helmet nurse alarm paramedic badge light radio bandage hydrant stretcher crew brave",
    },
  },
  {
    id: "magic",
    match: /\b(unicorns?|fairy ?tales?|fairies|fairy|magic\w*|dragons?|princess\w*|castles?|fantasy|wizards?|enchanted|rainbows?)\b/i,
    lists: {
      "Unicorn Magic": "unicorn rainbow sparkle horn mane glitter cloud star wish dream gallop magic meadow shimmer pastel moonbeam hoof heart ribbon crown",
      "At the Castle": "castle tower moat knight queen king throne crown drawbridge banner feast armor shield dungeon jester prince guard flag stable minstrel",
      "Fairy Woods": "fairy wand wings toadstool acorn dewdrop petal pixie elf lantern moss brook firefly glade whisper dust gnome mushroom willow bluebell",
      "Dragons and Wizards": "dragon wizard potion spell cauldron scroll cave treasure flame owl staff robe crystal broom riddle scales amulet familiar tome charm",
    },
  },
  {
    id: "christmas",
    match: /\b(christmas|xmas|santa|festive|reindeer|advent|stocking stuffers?)\b/i,
    lists: {
      "Santa's Workshop": "santa elf sleigh reindeer toys hammer list workshop bells sack chimney boots beard gloves ribbon paint letters stable magic midnight",
      "Trim the Tree": "tree star lights tinsel ornament angel garland bauble candle ribbon bow pine branch glitter popcorn holly wreath bells snowflake stand",
      "Christmas Kitchen": "cookies gingerbread cocoa pudding turkey stuffing cranberry eggnog fudge cinnamon nutmeg pie chestnuts ham gravy frosting sprinkles candy peppermint cider",
      "Winter Wonderland": "snowman sled icicle mittens scarf skates frost snowball blizzard cabin fireplace blanket evergreen flurry igloo penguin shovel boots slippery chilly",
      "Joy and Carols": "carol choir joy peace hymn noel chorus angels sing bells merry family candle church gather goodwill silent manger shepherd star",
      "Christmas Eve": "stocking gifts mantel pajamas story whisper sleep footsteps rooftop carrots milk cookies tiptoe surprise excited wrapping tape ribbon tags morning",
    },
  },
  {
    id: "halloween",
    match: /\b(halloween|spooky|ghosts?|witch\w*|pumpkins?|haunted|creepy|trick or treat)\b/i,
    lists: {
      "Spooky Friends": "ghost witch vampire mummy zombie skeleton werewolf goblin monster bat spider owl raven cat scarecrow ghoul troll imp rat toad",
      "Trick or Treat": "candy costume mask bucket doorbell treats lollipop chocolate caramel flashlight porch neighbor sidewalk parade wig cape taffy gumdrop makeup friends",
      "The Haunted House": "cobweb attic cellar creak shadow door candle mirror stairs dusty portrait chandelier curtain hallway key whisper fog window squeak lantern",
      "Pumpkin Patch": "pumpkin vine carve seeds stem hayride orange scarecrow corn maze lantern glow harvest wagon apple cider leaves autumn gourd straw",
      "Witches' Brew": "cauldron potion broom wand spell bubble toad newt cackle hat moon midnight charm brew ladle steam eyeball slime herbs boots",
    },
  },
  {
    id: "easter",
    match: /\b(easter|spring|bunn(y|ies)|chicks?)\b/i,
    lists: {
      "Easter Basket": "basket eggs bunny chocolate jellybeans grass ribbon chick candy lamb carrot surprise bonnet marshmallow stickers pastel bow dye hunt treats",
      "Spring Garden": "tulip daffodil crocus blossom bud sprout rain sunshine bee butterfly robin nest puddle seedling lilac meadow breeze ladybug daisy hyacinth",
      "Farm Babies": "lamb chick duckling calf piglet foal kitten puppy bunny gosling kid nest hatch barn straw fleece meadow feather milk cuddle",
      "The Egg Hunt": "hide seek find basket clue garden bush giggle race prize golden painted dots stripes count share winner trail secret family",
    },
  },
  {
    id: "valentine",
    match: /\b(valentine'?s?|love|hearts?|romance|romantic)\b/i,
    lists: {
      "Sweethearts": "heart love cupid arrow rose kiss hug darling valentine romance crush adore couple dance poem candle ribbon card letter honey",
      "Boxes of Chocolate": "chocolate truffle caramel fudge cherry strawberry cupcake frosting sprinkles candy cookie nougat mint cocoa praline toffee vanilla cream ribbon box",
      "Flowers for You": "rose tulip lily daisy bouquet petal vase violet peony orchid carnation stem ribbon bloom scent garden iris poppy jasmine wreath",
      "Kindness": "friend share smile kind caring gentle thankful helpful giving warm listen laugh trust generous thoughtful cheer support together family joy",
    },
  },
  {
    id: "winter",
    match: /\b(winter|snow\w*|arctic|polar)\b/i,
    lists: {
      "Snow Day": "snow sled carrot slush mittens scarf boots shovel igloo fort skates hill frost flurry icicle toboggan hat coat slide laughter",
      "Arctic Animals": "penguin walrus seal fox wolf caribou owl whale hare moose otter narwhal puffin lynx ermine orca seagull reindeer bear goose",
      "Warm Inside": "cocoa fireplace blanket slippers soup sweater quilt candle book mug kettle stew cabin firewood pillow puzzle tea cushion hearth nap",
      "Winter Sports": "skiing skating hockey curling luge bobsled snowboard slalom goggles helmet slope lift rink puck medal race jump trail podium glide",
    },
  },
  {
    id: "autumn",
    match: /\b(autumn|harvest|thanksgiving|turkey|falling leaves|fall (leaves|season|activit\w+|word\w*|book))\b/i,
    lists: {
      "Falling Leaves": "leaves maple oak rake pile crunch acorn amber crimson golden branch breeze drift foliage orange russet twig birch elm rustle",
      "Harvest Time": "pumpkin corn apple squash wheat barn hayride scarecrow orchard basket cider tractor field gourd grain pear plow farmer bushel silo",
      "Thanksgiving Table": "turkey stuffing gravy cranberry pie potatoes yams rolls butter thankful family feast napkin platter pecan corn squash dessert guests gather",
      "Forest Friends": "squirrel fox hedgehog raccoon deer owl bear chipmunk badger mouse rabbit moose woodpecker porcupine skunk beaver hawk otter turkey elk",
    },
  },
  {
    id: "farm",
    match: /\b(farms?|farmyard|barns?|cows?|pigs?|sheep|goats?|horses?|pon(y|ies)|chickens?|country life)\b/i,
    lists: {
      "Farm Animals": "cow pig sheep horse goat chicken duck goose turkey donkey rooster lamb calf gosling foal pony llama rabbit dog cat",
      "In the Barn": "barn hay stall loft bucket straw saddle bridle feed trough gate rope lantern ladder pitchfork stable wagon milk oats rafters",
      "In the Fields": "tractor plow corn wheat barley fence scarecrow harvest seeds soil furrow pasture crop field silo combine rain sunrise clover meadow",
      "Farm Stand": "eggs honey cheese apples carrots potatoes pumpkins beans tomatoes jam bread milk butter onions peppers lettuce berries basket pears peas",
    },
  },
  {
    id: "safari",
    match: /\b(safari|jungle|zoo|wild ?life|wild animals|lions?|tigers?|elephants?|giraffes?|monkeys?|africa\w*|rain ?forest|zebras?)\b/i,
    lists: {
      "On Safari": "lion elephant giraffe zebra rhino hippo cheetah leopard buffalo gazelle hyena warthog ostrich meerkat baboon jackal antelope crocodile vulture impala",
      "In the Rainforest": "toucan monkey jaguar sloth parrot python vine canopy orchid bamboo macaw tapir anaconda butterfly iguana fern waterfall gecko tamarin lemur",
      "At the Zoo": "zookeeper ticket map penguin panda koala flamingo tiger gorilla otter aviary seal kangaroo camel tortoise feeding habitat bear snack visitors",
      "Safari Gear": "binoculars camera hat boots tent map compass jeep canteen guide lantern journal backpack sunscreen campfire rope whistle flashlight khaki trail",
    },
  },
  {
    id: "woodland",
    match: /\b(woodland|forest|fox(es)?|bears?|owls?|deer|hedgehogs?|raccoons?|woods|squirrels?|wolves|cottage ?core|national parks?|hiking|camping|outdoors?|nature)\b/i,
    lists: {
      "Woodland Animals": "fox bear deer owl squirrel rabbit hedgehog raccoon badger wolf mouse otter beaver moose skunk chipmunk weasel elk woodpecker mole",
      "Forest Floor": "moss fern mushroom acorn pinecone log twig leaf root berry stream pebble trail burrow clover beetle snail stump shade bark",
      "On the Trail": "boots backpack map compass canteen trail summit ridge lookout footpath creek marker ranger switchback meadow valley cliff snack camera walking",
      "National Parks": "canyon geyser waterfall glacier desert redwood arches dunes volcano prairie bison eagle ranger wilderness cavern lagoon sequoia mesa bluff wetland",
      "Around the Campfire": "tent campfire marshmallow lantern story stars kindling blanket skillet cocoa guitar embers bedroll crickets smoke chair matches cooler flashlight sunrise",
      "Rivers and Lakes": "river lake canoe kayak paddle trout heron beaver reeds rapids shore lily dragonfly duck pebble fishing raft current ripple dock",
    },
  },
  {
    id: "cats",
    match: /\b(cats?|kittens?|kitt(y|ies))\b/i,
    lists: {
      "Cat Breeds": "siamese persian bengal ragdoll sphynx burmese birman tabby calico manx angora bombay somali balinese tortie ginger tuxedo longhair shorthair munchkin",
      "Kitten Play": "yarn pounce mouse feather string chase box ball tunnel leap bat scratch swat laser catnip bell stalk roll climb sprint",
      "Cat Naps": "purr nap basket cushion blanket window sunbeam stretch yawn curl whiskers paws lap cozy sofa dream snooze quiet pillow warm",
      "Clever Cats": "curious sly quiet graceful nimble fluffy sleek playful proud gentle silly brave sneaky lazy smart loyal shy friendly bold sweet",
    },
  },
  {
    id: "dogs",
    match: /\b(dogs?|pupp(y|ies)|corgis?|pugs?)\b/i,
    lists: {
      "Dog Breeds": "poodle beagle boxer collie husky pug corgi terrier dachshund dalmatian spaniel retriever greyhound bulldog mastiff setter pointer whippet samoyed maltese",
      "Playtime": "fetch ball stick frisbee tug chase splash dig run jump roll leash park squeaky rope bark wag race tumble hide",
      "Good Dog": "sit stay heel shake fetch rollover treat praise clicker whistle loyal gentle brave smart helper guide rescue guard friend proud",
      "A Dog's Day": "breakfast walk nap bone bowl collar tag kennel blanket brush bath biscuit bark sniff puddle mailman window sofa supper cuddle",
    },
  },
  {
    id: "food",
    match: /\b(food|cupcakes?|donuts?|desserts?|sweets|snacks?|bak(ing|ery)|ice ?cream|cooking|kitchen|foodies?)\b/i,
    lists: {
      "Sweet Treats": "cupcake donut cookie brownie sundae candy fudge pudding cheesecake eclair macaron waffle tart muffin gelato truffle sorbet pie toffee caramel",
      "Lunch Time": "pizza burger sandwich taco noodles soup salad sushi burrito wrap pretzel popcorn fries pasta omelet bagel hotdog dumpling quesadilla chili",
      "Fruit Bowl": "apple banana cherry grape lemon mango orange peach pear plum kiwi melon papaya fig lime coconut apricot raspberry pomegranate strawberry",
      "Baking Day": "flour sugar butter eggs vanilla whisk bowl oven dough yeast spoon sprinkles frosting apron mixer timer spatula cocoa cinnamon tray",
    },
  },
  {
    id: "garden",
    match: /\b(gardens?|gardening|flowers?|floral|botanical|bugs?|insects?|butterfl(y|ies)|bees?|minibeasts?|plants?)\b/i,
    lists: {
      "Flower Bed": "rose tulip daisy lily iris poppy pansy violet marigold peony orchid lavender begonia zinnia aster dahlia petunia snapdragon sunflower geranium",
      "Garden Tools": "rake spade hose trowel gloves bucket shears wheelbarrow pot trellis stakes twine hoe compost mulch seeds label basket fork sprinkler",
      "Garden Bugs": "bee butterfly ladybug ant termite cricket dragonfly moth snail worm spider caterpillar grasshopper firefly katydid wasp aphid earwig cicada centipede",
      "Vegetable Patch": "carrot tomato lettuce pepper onion radish cucumber squash beans peas kale beet cabbage corn spinach garlic pumpkin zucchini celery broccoli",
    },
  },
  {
    id: "birds",
    match: /\b(birds?|bird ?watching|parrots?|flamingos?|birding|backyard birds)\b/i,
    lists: {
      "Backyard Birds": "robin sparrow finch cardinal wren chickadee magpie dove starling nuthatch junco oriole swallow grackle titmouse woodpecker crow thrush warbler hummingbird",
      "Birds of Prey": "eagle hawk falcon osprey owl kite vulture harrier kestrel talon buzzard condor soar hunter merlin wingspan swoop nest perch feathers",
      "Water Birds": "duck goose swan heron pelican egret loon crane stork gull tern puffin grebe ibis flamingo kingfisher sandpiper cormorant mallard plover",
      "Birdwatching": "binoculars feather nest feeder seeds perch song migrate flock egg beak wing birdhouse branch journal sketch dawn quiet plumage hatch",
    },
  },
];

/** Every subject list that suits a topic, in order: the first topic it matches, then any others. */
export function topicWordLists(topic: string): { title: string; words: string[] }[] {
  return WORD_TOPICS.filter((t) => t.match.test(topic)).flatMap((t) => Object.entries(t.lists).map(([title, words]) => ({ title, words: words.split(" ") })));
}
