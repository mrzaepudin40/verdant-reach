// Verdant Reach — world data: districts, landmarks, roads, quests, people.
// The whole continent is one continuous map, 5200 x 3900 world units.
// Twelve districts, twenty-four landmarks, a 21-task atlas quest chain and
// eight side errands: every district has its own palette, props, wildlife
// and reason to visit, and the road network below is what the golden route
// line follows on the minimap and the full atlas.

export const WORLD = { w: 5200, h: 3900 };

export const DISTRICTS = [
  { id: 'lumen',    name: 'Port Lumen',        x: 760,  y: 3180, r: 620, biome: 'coast',  blurb: 'Fishing harbor, lighthouse and the ferry quay' },
  { id: 'downs',    name: 'Windmill Downs',    x: 760,  y: 1980, r: 640, biome: 'meadow', blurb: 'Wheat fields, windmills and sheep lanes' },
  { id: 'pine',     name: 'Pinewatch',         x: 980,  y: 860,  r: 700, biome: 'forest', blurb: 'Logger town under the great pines' },
  { id: 'frost',    name: 'Frostmere',         x: 2620, y: 640,  r: 680, biome: 'snow',   blurb: 'Frozen lake village and aurora shrine' },
  { id: 'mesa',     name: 'Sunspire Mesa',     x: 4280, y: 860,  r: 720, biome: 'desert', blurb: 'Cliff market above the red canyon' },
  { id: 'crystal',  name: 'Crystal Hollow',    x: 4520, y: 2020, r: 600, biome: 'crystal',blurb: 'Singing crystal caverns and gem cutters' },
  { id: 'fen',      name: 'Mistfen',           x: 4280, y: 3160, r: 660, biome: 'marsh',  blurb: 'Stilt houses, fireflies and slow rivers' },
  { id: 'ember',    name: 'Emberfall',         x: 2380, y: 3080, r: 660, biome: 'farm',   blurb: 'Orchard town at the foot of the old road' },
  { id: 'spire',    name: 'Old Kingspire',     x: 2620, y: 1960, r: 560, biome: 'ruins',  blurb: 'Broken royal towers at the crossroads' },
  { id: 'lakehaven',name: 'Lakehaven',         x: 1620, y: 2140, r: 560, biome: 'lake',   blurb: 'Boardwalks and the observatory on Mirror Lake' },
  { id: 'steppe',   name: 'Amber Steppe',      x: 3480, y: 1520, r: 580, biome: 'steppe', blurb: 'Golden grass, caravan camp and balloon moorings' },
  { id: 'coral',    name: 'Coral Bay',         x: 3380, y: 3300, r: 560, biome: 'coral',  blurb: 'Coral harbor, pearl divers and the Sunken Bell' },
];

export const LANDMARKS = [
  { id: 'lighthouse', name: 'Lumen Lighthouse',      x: 430,  y: 3420, kind: 'lighthouse', district: 'lumen' },
  { id: 'ferry',      name: 'Ferry Quay',            x: 980,  y: 3440, kind: 'dock',       district: 'lumen' },
  { id: 'windmill',   name: 'Grand Windmill',        x: 700,  y: 1820, kind: 'windmill',   district: 'downs' },
  { id: 'elderpine',  name: 'The Elder Pine',        x: 1120, y: 640,  kind: 'eldertree',  district: 'pine' },
  { id: 'sawmill',    name: 'Pinewatch Sawmill',     x: 820,  y: 1020, kind: 'sawmill',    district: 'pine' },
  { id: 'aurora',     name: 'Aurora Shrine',         x: 2620, y: 430,  kind: 'shrine',     district: 'frost' },
  { id: 'icelake',    name: 'Frostmere Ice Lake',    x: 2920, y: 820,  kind: 'icelake',    district: 'frost' },
  { id: 'sunspire',   name: 'Sunspire Arch',         x: 4480, y: 620,  kind: 'arch',       district: 'mesa' },
  { id: 'canyon',     name: 'Red Canyon Bridge',     x: 3980, y: 1180, kind: 'bridge',     district: 'mesa' },
  { id: 'crystalheart',name:'Crystal Heart',         x: 4520, y: 1880, kind: 'crystal',    district: 'crystal' },
  { id: 'fenlight',   name: 'Fenlight Tower',        x: 4100, y: 2980, kind: 'tower',      district: 'fen' },
  { id: 'orchard',    name: 'Emberfall Orchard Gate',x: 2220, y: 2920, kind: 'gate',       district: 'ember' },
  { id: 'kingspire',  name: 'Kingspire Ruins',       x: 2620, y: 1820, kind: 'ruins',      district: 'spire' },
  { id: 'crossroads', name: 'Cartographer Crossroads',x: 2620,y: 2140, kind: 'signpost',   district: 'spire' },
  { id: 'mirrorpier', name: 'Mirror Lake Pier',      x: 1620, y: 2320, kind: 'pier',       district: 'lakehaven' },
  { id: 'observatory',name: 'Lakehaven Observatory', x: 1420, y: 1980, kind: 'observatory',district: 'lakehaven' },
  { id: 'balloonmoor',name: 'Balloon Moorings',      x: 3480, y: 1400, kind: 'balloonport',district: 'steppe' },
  { id: 'stones',     name: 'Steppe Standing Stones',x: 3720, y: 1680, kind: 'stones',     district: 'steppe' },
  { id: 'pearlmarket',name: 'Pearl Market',          x: 3220, y: 3220, kind: 'market',     district: 'coral' },
  { id: 'sunkenbell', name: 'The Sunken Bell',       x: 3380, y: 3460, kind: 'bell',       district: 'coral' },
  { id: 'cathedral',  name: 'Kingspire Cathedral',   x: 2440, y: 1760, kind: 'cathedral',  district: 'spire' },
  { id: 'crystalfalls',name:'Crystal Falls',         x: 4320, y: 2320, kind: 'waterfall',  district: 'crystal' },
  { id: 'chapel',     name: 'Harvest Chapel',        x: 2560, y: 3220, kind: 'chapel',     district: 'ember' },
  { id: 'goldmine',   name: 'Sunspire Gold Mine',    x: 4060, y: 660,  kind: 'mine',       district: 'mesa' },
];

// Road polylines: the drivable network. Route guidance snaps to these.
// Fifteen roads: the ring, the spokes, and spurs to Lakehaven, the Amber
// Steppe balloon field and Coral Bay, so every district centre is on a road.
export const ROADS = [
  [[760,3180],[1300,3060],[1840,3020],[2380,3080],[3060,3100],[3680,3140],[4280,3160]],
  [[760,3180],[720,2580],[760,1980],[820,1400],[980,860]],
  [[760,1980],[1400,2020],[1980,2060],[2620,2140],[3300,2080],[3980,2040],[4520,2020]],
  [[980,860],[1560,760],[2100,680],[2620,640],[3300,720],[3920,800],[4280,860]],
  [[4280,860],[4420,1400],[4520,2020],[4440,2620],[4280,3160]],
  [[2620,640],[2620,1240],[2620,1820],[2620,2140],[2500,2620],[2380,3080]],
  [[2620,2140],[3300,2520],[3800,2880],[4280,3160]],
  [[760,1980],[1500,1600],[2100,1760],[2620,1960]],
  [[4280,860],[3980,1180],[3400,1500],[2620,1960]],
  [[2380,3080],[2620,2620],[3300,2080]],
  [[1400,2020],[1620,2140],[1620,2320]],
  [[1620,2140],[1180,2380],[1180,2900],[1500,3040],[1840,3020]],
  [[3480,1520],[3680,2080],[3980,2040]],
  [[3480,1520],[3380,1060],[3300,720]],
  [[3060,3100],[3220,3220],[3380,3300],[3680,3140]],
];

// The Cartographer's Road: a 21-task chain that walks the whole continent,
// harbor to windmill to lake to pine to snow to steppe to desert to crystal
// to marsh to coral coast to orchard to the ruined capital.
export const QUESTS = [
  { title: 'The Blank Map',        giver: 'Mara the Cartographer', at: [760,3180],  target: [430,3420],   targetName: 'Lumen Lighthouse',        task: 'Climb to the lighthouse and sketch the coast', reward: 40 },
  { title: 'Wheat and Wind',       giver: 'Mara the Cartographer', at: [430,3420],  target: [700,1820],   targetName: 'Grand Windmill',          task: 'Ride north and chart Windmill Downs', reward: 55 },
  { title: 'Stars on Still Water', giver: 'Ferryman Cole',         at: [700,1820],  target: [1620,2320],  targetName: 'Mirror Lake Pier',        task: 'Take the lake road east to Mirror Lake Pier', reward: 65 },
  { title: 'The Astronomer',       giver: 'Astronomer Vale',       at: [1620,2320], target: [1420,1980],  targetName: 'Lakehaven Observatory',   task: 'Chart the observatory above Lakehaven', reward: 70 },
  { title: 'Pines That Remember',  giver: 'Old Bram',              at: [1420,1980], target: [1120,640],   targetName: 'The Elder Pine',          task: 'Find the Elder Pine above Pinewatch', reward: 75 },
  { title: 'A Sawmill Secret',     giver: 'Old Bram',              at: [1120,640],  target: [820,1020],   targetName: 'Pinewatch Sawmill',       task: 'Ask the sawmill crew about the old road', reward: 60 },
  { title: 'Where Auroras Land',   giver: 'Sister Yuki',           at: [820,1020],  target: [2620,430],   targetName: 'Aurora Shrine',           task: 'Cross the snowfield to the Aurora Shrine', reward: 90 },
  { title: 'Ice Lake Crossing',    giver: 'Sister Yuki',           at: [2620,430],  target: [2920,820],   targetName: 'Frostmere Ice Lake',      task: 'Sled the frozen lake and mark the safe ice', reward: 80 },
  { title: 'Balloons Over Amber',  giver: 'Balloonist June',       at: [2920,820],  target: [3480,1400],  targetName: 'Balloon Moorings',        task: 'Ride south to the Amber Steppe balloon field', reward: 95 },
  { title: 'The Standing Stones',  giver: 'Caravan Master Odo',    at: [3480,1400], target: [3720,1680],  targetName: 'Steppe Standing Stones',  task: 'Read the old stones in the golden grass', reward: 85 },
  { title: 'The Sunspire Arch',    giver: 'Captain Rosa',          at: [3720,1680], target: [4480,620],   targetName: 'Sunspire Arch',           task: 'Fly or drive the desert road to Sunspire Mesa', reward: 110 },
  { title: 'Gold in the Mesa',     giver: 'Miner Dagna',           at: [4480,620],  target: [4060,660],   targetName: 'Sunspire Gold Mine',      task: 'Chart the gold mine mouth in the red rock', reward: 90 },
  { title: 'Bridge Over Red Stone',giver: 'Captain Rosa',          at: [4060,660],  target: [3980,1180],  targetName: 'Red Canyon Bridge',       task: 'Chart the canyon bridge from its middle', reward: 85 },
  { title: 'The Singing Hollow',   giver: 'Gemcutter Ilya',        at: [3980,1180], target: [4520,1880],  targetName: 'Crystal Heart',           task: 'Follow the crystal song into the Hollow', reward: 120 },
  { title: 'Falls of Glass',       giver: 'Alchemist Noor',        at: [4520,1880], target: [4320,2320],  targetName: 'Crystal Falls',           task: 'Sketch the falls where the Hollow river drops', reward: 100 },
  { title: 'Fireflies of Mistfen', giver: 'Fenlight Keeper',       at: [4320,2320], target: [4100,2980],  targetName: 'Fenlight Tower',          task: 'Reach Fenlight Tower before the mist thickens', reward: 100 },
  { title: 'Pearls and Coral',     giver: 'Harbor Master Greta',   at: [4100,2980], target: [3220,3220],  targetName: 'Pearl Market',            task: 'Take the coast road west to Coral Bay market', reward: 95 },
  { title: 'The Sunken Bell',      giver: 'Pearl Diver Sef',       at: [3220,3220], target: [3380,3460],  targetName: 'The Sunken Bell',         task: 'Find the bell that rings under the reef', reward: 105 },
  { title: 'Orchard Gate',         giver: 'Mayor Fenwick',         at: [3380,3460], target: [2220,2920],  targetName: 'Emberfall Orchard Gate',  task: 'Take the south road home through Emberfall', reward: 95 },
  { title: 'Bells of Kingspire',   giver: 'Stonemason Petra',      at: [2220,2920], target: [2440,1760],  targetName: 'Kingspire Cathedral',     task: 'Climb to the cathedral of the old capital', reward: 130 },
  { title: 'The Finished Atlas',   giver: 'Mara the Cartographer', at: [2440,1760], target: [2620,1820],  targetName: 'Kingspire Ruins',         task: 'Complete the atlas at the Kingspire Ruins', reward: 300 },
];

// Side errands: talk to the giver in town, run the errand, get paid.
// They sit beside the main chain in the HUD tracker.
export const ERRANDS = [
  { giver: 'Baker Odette',       target: [2220,2920], targetName: 'Emberfall Orchard Gate', task: 'Deliver ember buns to the Orchard Gate', reward: 35 },
  { giver: 'Stablehand Pip',     target: [700,1820],  targetName: 'Grand Windmill',         task: 'Fetch Biscuit a sack of windmill oats', reward: 30 },
  { giver: 'Fisher Tomas',       target: [980,3440],  targetName: 'Ferry Quay',             task: 'Carry the morning catch to Ferry Quay', reward: 32 },
  { giver: 'Herbalist Wren',     target: [4100,2980], targetName: 'Fenlight Tower',         task: 'Bring moonpetal herbs to Fenlight Tower', reward: 45 },
  { giver: 'Smith Harlan',       target: [3720,1680], targetName: 'Steppe Standing Stones', task: 'Leave a horseshoe at the Standing Stones', reward: 40 },
  { giver: 'Astronomer Vale',    target: [1620,2320], targetName: 'Mirror Lake Pier',       task: 'Set the star lantern at Mirror Lake Pier', reward: 38 },
  { giver: 'Pearl Diver Sef',    target: [3380,3460], targetName: 'The Sunken Bell',        task: 'Tie a ribbon on the Sunken Bell buoy', reward: 48 },
  { giver: 'Bard Lior',          target: [2620,2140], targetName: 'Cartographer Crossroads',task: 'Post the ballad at the Crossroads sign', reward: 36 },
];

// [name, role, cloak colour, home district] — three named townsfolk per
// district, thirty-six in all, each with a line of their own.
export const NPC_ROLES = [
  ['Mara the Cartographer','cartographer','#e8b34b','lumen'], ['Fisher Tomas','fisher','#3f8f8a','lumen'],
  ['Lighthouse Keeper Ruth','lighthouse keeper','#c94f4f','lumen'],
  ['Miller Agnes','miller','#d9c9a3','downs'], ['Shepherdess Ana','shepherdess','#e08bb0','downs'],
  ['Stablehand Pip','stablehand','#c98a4b','downs'],
  ['Old Bram','logger','#7a4a2b','pine'], ['Hunter Sable','hunter','#4a6b4f','pine'],
  ['Mushroom Gatherer Fenna','mushroom gatherer','#a06a8a','pine'],
  ['Sister Yuki','shrine keeper','#bcd8ff','frost'], ['Glassblower Mira','glassblower','#7edeC9','frost'],
  ['Falconer Ash','falconer','#6a7a9b','frost'],
  ['Captain Rosa','caravan captain','#c94f4f','mesa'], ['Miner Dagna','miner','#8a5a8e','mesa'],
  ['Tea Merchant Lin','tea merchant','#5fd0a5','mesa'],
  ['Gemcutter Ilya','gem cutter','#9b7ede','crystal'], ['Alchemist Noor','alchemist','#7edeC9','crystal'],
  ['Clockmaker Theo','clockmaker','#e0d060','crystal'],
  ['Fenlight Keeper','tower keeper','#5fd0a5','fen'], ['Herbalist Wren','herbalist','#6fbf5a','fen'],
  ['Violinist Sol','violinist','#c96a4f','fen'],
  ['Mayor Fenwick','mayor','#4f7ec9','ember'], ['Baker Odette','baker','#e08bb0','ember'],
  ['Beekeeper Hazel','beekeeper','#e8b34b','ember'],
  ['Watchman Edda','watchman','#6a7a9b','spire'], ['Stonemason Petra','stonemason','#8a8f98','spire'],
  ['Bard Lior','bard','#e0d060','spire'],
  ['Astronomer Vale','astronomer','#4a5a9e','lakehaven'], ['Ferryman Cole','ferryman','#5a7ec9','lakehaven'],
  ["Mapmaker's Apprentice Kip",'apprentice','#3f9e52','lakehaven'],
  ['Balloonist June','balloonist','#e86a3c','steppe'], ['Caravan Master Odo','caravan master','#b07a3c','steppe'],
  ['Smith Harlan','blacksmith','#8a8f98','steppe'],
  ['Pearl Diver Sef','pearl diver','#3f8f8a','coral'], ['Harbor Master Greta','harbor master','#2e6f9e','coral'],
  ['Innkeeper Marta','innkeeper','#c96a4f','coral'],
];

export const BIOME_STYLE = {
  coast:   { ground: '#7fae5e', ground2: '#6f9e50', label: 'Port Lumen coast' },
  meadow:  { ground: '#8fbf62', ground2: '#7db254', label: 'Windmill Downs' },
  forest:  { ground: '#4e7d46', ground2: '#426e3c', label: 'Pinewatch forest' },
  snow:    { ground: '#dfe9f2', ground2: '#cddce9', label: 'Frostmere snowfield' },
  desert:  { ground: '#dcb06e', ground2: '#cda15c', label: 'Sunspire desert' },
  crystal: { ground: '#6a6f9e', ground2: '#5b608c', label: 'Crystal Hollow' },
  marsh:   { ground: '#5e7d5a', ground2: '#4f6e4c', label: 'Mistfen marsh' },
  farm:    { ground: '#93b85a', ground2: '#82a84c', label: 'Emberfall farmland' },
  ruins:   { ground: '#8a9a6a', ground2: '#7a8a5c', label: 'Kingspire ruins' },
  lake:    { ground: '#6fae6e', ground2: '#5f9e60', label: 'Lakehaven shore' },
  steppe:  { ground: '#c9b45e', ground2: '#b8a34e', label: 'Amber Steppe' },
  coral:   { ground: '#a8c98a', ground2: '#97b87a', label: 'Coral Bay' },
  water:   { ground: '#2e6f9e', ground2: '#2a6492', label: 'Open water' },
  sand:    { ground: '#e6cf9a', ground2: '#dbc088', label: 'Shore' },
};
