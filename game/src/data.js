// Verdant Reach — world data: districts, landmarks, roads, quests, people.
// The whole continent is one continuous map, 5200 x 3900 world units.
// Every district has its own palette, props, wildlife and reason to visit,
// and the road network below is what the route line follows on the map.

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
];

// Road polylines: the drivable network. Route guidance snaps to these.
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
];

// The Cartographer's Road: a 12-task chain that walks the whole continent.
export const QUESTS = [
  { title: 'The Blank Map',        giver: 'Mara the Cartographer', at: [760,3180],  target: [430,3420],   targetName: 'Lumen Lighthouse',        task: 'Climb to the lighthouse and sketch the coast', reward: 40 },
  { title: 'Wheat and Wind',       giver: 'Mara the Cartographer', at: [430,3420],  target: [700,1820],   targetName: 'Grand Windmill',          task: 'Ride north and chart Windmill Downs', reward: 55 },
  { title: 'Pines That Remember',  giver: 'Old Bram',              at: [700,1820],  target: [1120,640],   targetName: 'The Elder Pine',          task: 'Find the Elder Pine above Pinewatch', reward: 70 },
  { title: 'A Sawmill Secret',     giver: 'Old Bram',              at: [1120,640],  target: [820,1020],   targetName: 'Pinewatch Sawmill',       task: 'Ask the sawmill crew about the old road', reward: 60 },
  { title: 'Where Auroras Land',   giver: 'Sister Yuki',           at: [820,1020],  target: [2620,430],   targetName: 'Aurora Shrine',           task: 'Cross the snowfield to the Aurora Shrine', reward: 90 },
  { title: 'Ice Lake Crossing',    giver: 'Sister Yuki',           at: [2620,430],  target: [2920,820],   targetName: 'Frostmere Ice Lake',      task: 'Walk the frozen lake and mark the safe ice', reward: 75 },
  { title: 'The Sunspire Arch',    giver: 'Captain Rosa',          at: [2920,820],  target: [4480,620],   targetName: 'Sunspire Arch',           task: 'Drive the desert road to Sunspire Mesa', reward: 110 },
  { title: 'Bridge Over Red Stone',giver: 'Captain Rosa',          at: [4480,620],  target: [3980,1180],  targetName: 'Red Canyon Bridge',       task: 'Chart the canyon bridge from its middle', reward: 85 },
  { title: 'The Singing Hollow',   giver: 'Gemcutter Ilya',        at: [3980,1180], target: [4520,1880],  targetName: 'Crystal Heart',           task: 'Follow the crystal song into the Hollow', reward: 120 },
  { title: 'Fireflies of Mistfen', giver: 'Fenlight Keeper',       at: [4520,1880], target: [4100,2980],  targetName: 'Fenlight Tower',          task: 'Reach Fenlight Tower before the mist thickens', reward: 100 },
  { title: 'Orchard Gate',         giver: 'Mayor Fenwick',         at: [4100,2980], target: [2220,2920],  targetName: 'Emberfall Orchard Gate',  task: 'Take the south road home through Emberfall', reward: 95 },
  { title: 'The Finished Atlas',   giver: 'Mara the Cartographer', at: [2220,2920], target: [2620,1820],  targetName: 'Kingspire Ruins',         task: 'Complete the atlas at the Kingspire Ruins', reward: 250 },
];

export const NPC_ROLES = [
  ['Mara the Cartographer','cartographer','#e8b34b'], ['Old Bram','logger','#7a4a2b'],
  ['Sister Yuki','shrine keeper','#bcd8ff'], ['Captain Rosa','caravan captain','#c94f4f'],
  ['Gemcutter Ilya','gem cutter','#9b7ede'], ['Fenlight Keeper','tower keeper','#5fd0a5'],
  ['Mayor Fenwick','mayor','#4f7ec9'], ['Fisher Tomas','fisher','#3f8f8a'],
  ['Baker Odette','baker','#e08bb0'], ['Smith Harlan','blacksmith','#8a8f98'],
  ['Herbalist Wren','herbalist','#6fbf5a'], ['Stablehand Pip','stablehand','#c98a4b'],
  ['Miner Dagna','miner','#a06a8a'], ['Bard Lior','bard','#e0d060'],
  ['Ferryman Cole','ferryman','#5a7ec9'], ['Miller Agnes','miller','#d9c9a3'],
  ['Hunter Sable','hunter','#4a6b4f'], ['Alchemist Noor','alchemist','#7edeC9'],
  ['Innkeeper Marta','innkeeper','#c96a4f'], ['Watchman Edda','watchman','#6a7a9b'],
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
  water:   { ground: '#2e6f9e', ground2: '#2a6492', label: 'Open water' },
  sand:    { ground: '#e6cf9a', ground2: '#dbc088', label: 'Shore' },
};
