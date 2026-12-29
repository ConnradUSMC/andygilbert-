// Content for the HUD: places, moods, monsters, rules, generator tables and the sample campaign.
const PLACES = [['forest','Forest'],['mountains','Mountains'],['town','Town'],['coast','Coast'],['swamp','Swamp'],['desert','Desert'],['castle','Castle'],['tavern','Tavern'],['dungeon','Dungeon'],['cave','Cave'],['temple','Temple'],['inferno','Inferno'],['feywild','Feywild']];
const WEATHERS = [['clear','Clear'],['rain','Rain'],['storm','Storm'],['snow','Snow'],['fog','Fog'],['embers','Embers'],['spores','Spirit lights']];
const MOODS = [['silence','No music'],['calm','Calm'],['wonder','Wonder'],['mystery','Mystery'],['dread','Dread'],['battle','Battle'],['sorrow','Sorrow'],['triumph','Triumph']];
const STINGS = [['thunder','Thunder'],['roar','Roar'],['sword','Steel'],['magic','Spell'],['door','Door'],['bell','Bell'],['horn','War horn'],['heart','Heartbeat'],['whisper','Whispers'],['coins','Coins']];
const INDOOR = ['tavern','dungeon','cave','temple'];

const CONDITIONS = {
  Blinded:"Can't see; fails checks that need sight. Attacks against it have advantage, its attacks have disadvantage.",
  Charmed:"Can't attack the charmer. The charmer has advantage on social checks against it.",
  Deafened:"Can't hear; fails checks that need hearing.",
  Frightened:"Disadvantage on checks and attacks while the source is in sight. Can't willingly move closer to it.",
  Grappled:"Speed 0. Ends if the grappler is incapacitated or it's moved out of reach.",
  Incapacitated:"Can't take actions or reactions.",
  Invisible:"Can't be seen without special senses. Attacks against it have disadvantage, its attacks have advantage.",
  Paralyzed:"Incapacitated, can't move or speak. Fails Str and Dex saves. Attacks have advantage; hits from within 5 ft are critical.",
  Petrified:"Turned to stone. Incapacitated, resists all damage, fails Str and Dex saves, attacks against it have advantage.",
  Poisoned:"Disadvantage on attack rolls and ability checks.",
  Prone:"Can only crawl or stand. Disadvantage on its attacks. Melee attacks against it have advantage, ranged have disadvantage.",
  Restrained:"Speed 0. Attacks against it have advantage; its attacks and Dex saves have disadvantage.",
  Stunned:"Incapacitated, can't move. Fails Str and Dex saves. Attacks against it have advantage.",
  Unconscious:"Incapacitated, drops everything, falls prone. Fails Str and Dex saves. Attacks have advantage; hits within 5 ft are critical."
};
const RULES = {
  'Difficulty classes':'Very easy 5, easy 10, medium 15, hard 20, very hard 25, nearly impossible 30.',
  'Cover':'Half cover: +2 AC and Dex saves. Three-quarters: +5. Total cover: cannot be targeted directly.',
  'Concentration':'On damage, Con save against DC 10 or half the damage taken, whichever is higher.',
  'Death saves':'10 or more succeeds. Three successes is stable, three failures is death. A 20 restores 1 HP; a 1 counts as two failures.',
  'Falling':'1d6 bludgeoning per 10 feet fallen, up to 20d6. The creature lands prone.',
  'Suffocating':'Hold breath for 1 + Con modifier minutes (at least 30 seconds). Then it runs out.',
  'Travel pace':'Fast: 4 miles an hour, 30 a day, -5 passive Perception. Normal: 3 an hour, 24 a day. Slow: 2 an hour, 18 a day, can use stealth.',
  'Improvised damage':'Levels 1 to 4: setback 1d10, dangerous 2d10, deadly 4d10. Levels 5 to 10: 2d10, 4d10, 10d10. Levels 11 to 16: 4d10, 10d10, 18d10.',
  'Short rest':'At least 1 hour. Spend Hit Dice: roll each and add Con modifier.',
  'Long rest':'At least 8 hours. Regain all HP and spell slots. One long rest in 24 hours.',
  'Light':'Dim light is lightly obscured: disadvantage on Perception by sight. Darkness is heavily obscured: effectively blinded.',
  'Surprise':'Compare Stealth with passive Perception. Under the 2014 rules, surprised creatures lose their first turn; under 2024, they have disadvantage on initiative.'
};

// name | CR | XP | AC | HP | hit dice | speed | Dex mod | attacks (name, to hit, damage, note) | trait | legendary actions
const BEASTS = [
 ['Bandit','1/8',25,12,11,'2d8+2','30 ft',1,[['Scimitar',3,'1d6+1'],['Light crossbow',3,'1d8+1','80/320 ft']],''],
 ['Cultist','1/8',25,12,9,'2d8','30 ft',1,[['Scimitar',3,'1d6+1']],'Dark Devotion: advantage on saves against charm and fear.'],
 ['Guard','1/8',25,16,11,'2d8+2','30 ft',1,[['Spear',3,'1d6+1','20/60 ft']],''],
 ['Kobold','1/8',25,12,5,'2d6-2','30 ft',2,[['Dagger',4,'1d4+2'],['Sling',4,'1d4+2','30/120 ft']],'Pack Tactics: advantage when an ally is within 5 ft of the target.'],
 ['Goblin','1/4',50,15,7,'2d6','30 ft',2,[['Scimitar',4,'1d6+2'],['Shortbow',4,'1d6+2','80/320 ft']],'Nimble Escape: Disengage or Hide as a bonus action.'],
 ['Skeleton','1/4',50,13,13,'2d8+4','30 ft',2,[['Shortsword',4,'1d6+2'],['Shortbow',4,'1d6+2','80/320 ft']],'Vulnerable to bludgeoning. Immune to poison.'],
 ['Zombie','1/4',50,8,22,'3d8+9','20 ft',-2,[['Slam',3,'1d6+1']],'Undead Fortitude: at 0 HP, Con save DC 5 + damage to drop to 1 instead (not radiant or a critical).'],
 ['Wolf','1/4',50,13,11,'2d8+2','40 ft',2,[['Bite',4,'2d4+2','DC 11 Str or prone']],'Pack Tactics.'],
 ['Hobgoblin','1/2',100,18,11,'2d8+2','30 ft',1,[['Longsword',3,'1d8+1'],['Longbow',3,'1d8+1','150/600 ft']],'Martial Advantage: once a turn, +2d6 damage if an ally is within 5 ft of the target.'],
 ['Orc','1/2',100,13,15,'2d8+6','30 ft',1,[['Greataxe',5,'1d12+3'],['Javelin',5,'1d6+3','30/120 ft']],'Aggressive: bonus action to move its speed toward an enemy.'],
 ['Sahuagin','1/2',100,12,22,'4d8+4','30 ft, swim 40',0,[['Bite',3,'1d4+1'],['Claws',3,'1d4+1'],['Spear',3,'1d6+1','20/60 ft']],'Blood Frenzy: advantage in melee against wounded creatures. Commands sharks.'],
 ['Shadow','1/2',100,12,16,'3d8+3','40 ft',2,[['Strength drain',4,'2d6+2','Str falls by 1d4']],'Stealth as a bonus action in dim light. Weak in sunlight.'],
 ['Bugbear','1',200,16,27,'5d8+5','30 ft',2,[['Morningstar',4,'2d8+2'],['Javelin',4,'1d6+2','30/120 ft']],'Surprise Attack: +2d6 on a surprised target in round one.'],
 ['Dire wolf','1',200,14,37,'5d10+10','50 ft',2,[['Bite',5,'2d6+3','DC 13 Str or prone']],'Pack Tactics.'],
 ['Ghoul','1',200,12,22,'5d8','30 ft',2,[['Bite',2,'2d6+2'],['Claws',4,'2d4+2','DC 10 Con or paralyzed']],'Elves are immune to its paralysis.'],
 ['Giant spider','1',200,14,26,'4d10+4','30 ft, climb 30',3,[['Bite',5,'1d8+3','DC 11 Con, 2d8 poison, half on save'],['Web',5,'0','Restrained, DC 12 Str to escape']],'Web on recharge 5 or 6.'],
 ['Specter','1',200,12,22,'5d8','fly 50 ft',2,[['Life drain',4,'3d6','DC 10 Con or max HP falls']],'Passes through creatures and objects.'],
 ['Merrow','2',450,13,45,'6d10+12','10 ft, swim 40',0,[['Bite',6,'1d8+4'],['Claws',6,'2d4+4'],['Harpoon',6,'2d6+4','20/60 ft, pulls 20 ft']],'Makes two attacks. Amphibious.'],
 ['Ogre','2',450,11,59,'7d10+21','40 ft',-1,[['Greatclub',6,'2d8+4'],['Javelin',6,'2d6+4','30/120 ft']],''],
 ['Gargoyle','2',450,15,52,'7d8+21','30 ft, fly 60',0,[['Bite',4,'1d6+2'],['Claws',4,'1d6+2']],'Makes two attacks. Motionless, it looks like a statue.'],
 ['Mimic','2',450,12,58,'9d8+18','15 ft',1,[['Pseudopod',5,'1d8+3','Sticks to the target'],['Bite',5,'2d8+3']],'Looks like an ordinary object until it moves.'],
 ['Owlbear','3',700,13,59,'7d10+21','40 ft',1,[['Beak',7,'1d10+5'],['Claws',7,'2d8+5']],'Attacks once with each.'],
 ['Knight','3',700,18,52,'8d8+16','30 ft',0,[['Greatsword',5,'2d6+3'],['Heavy crossbow',2,'1d10','100/400 ft']],'Makes two melee attacks. Parry: +2 AC against one hit.'],
 ['Mummy','3',700,11,58,'9d8+18','20 ft',-1,[['Rotting fist',5,'5d6+3','DC 12 Con or mummy rot']],'Dreadful Glare: DC 11 Wis or frightened. Vulnerable to fire.'],
 ['Wight','3',700,14,45,'6d8+18','30 ft',2,[['Longsword',4,'1d8+2'],['Life drain',4,'1d6+2','DC 13 Con or max HP falls'],['Longbow',4,'1d8+2','150/600 ft']],'Makes two attacks.'],
 ['Ghost','4',1100,11,45,'10d8','fly 40 ft',1,[['Withering touch',5,'4d6+3']],'Horrifying Visage: DC 13 Wis or frightened. Possession: DC 13 Cha.'],
 ['Troll','5',1800,15,84,'8d10+40','30 ft',1,[['Bite',7,'1d6+4'],['Claw',7,'2d6+4'],['Claw',7,'2d6+4']],'Regenerates 10 HP each turn unless hit by acid or fire.'],
 ['Hill giant','5',1800,13,105,'10d12+40','40 ft',-1,[['Greatclub',8,'3d8+5'],['Rock',8,'3d10+5','60/240 ft']],'Makes two greatclub attacks.'],
 ['Wraith','5',1800,13,67,'9d8+27','fly 60 ft',3,[['Life drain',6,'4d8+3','DC 14 Con or max HP falls']],'Raises the slain as specters.'],
 ['Mage','6',2300,12,40,'9d8','30 ft',2,[['Dagger',5,'1d4+2'],['Fireball',null,'8d6','DC 14 Dex, half on save'],['Cone of cold',null,'8d8','DC 14 Con, half on save']],'Counterspell, misty step, shield, greater invisibility.'],
 ['Medusa','6',2300,15,127,'17d8+51','30 ft',2,[['Snake hair',5,'1d4+2','plus 4d6 poison'],['Shortsword',5,'1d6+2'],['Longbow',5,'1d8+2','plus 2d6 poison']],'Petrifying Gaze: DC 14 Con within 30 ft.'],
 ['Wyvern','6',2300,13,110,'13d10+39','20 ft, fly 80',0,[['Bite',7,'2d6+4'],['Claws',7,'2d8+4'],['Stinger',7,'2d6+4','DC 15 Con, 7d6 poison, half on save']],'Makes two attacks.'],
 ['Young black dragon','7',2900,18,127,'15d10+45','40 ft, fly 80',2,[['Bite',7,'2d10+4','plus 1d8 acid'],['Claw',7,'2d6+4'],['Acid breath',null,'11d8','DC 14 Dex, half; recharge 5 or 6']],'One bite, two claws. Amphibious.'],
 ['Assassin','8',3900,15,78,'12d8+24','30 ft',3,[['Shortsword',6,'1d6+3','DC 15 Con, 7d6 poison, half on save'],['Light crossbow',6,'1d8+3','DC 15 Con, 7d6 poison']],'Assassinate: advantage before a target acts; hits on the surprised are critical.'],
 ['Young red dragon','10',5900,18,178,'17d10+85','40 ft, fly 80',0,[['Bite',10,'2d10+6','plus 1d6 fire'],['Claw',10,'2d6+6'],['Fire breath',null,'16d6','DC 17 Dex, half; recharge 5 or 6']],'One bite, two claws.'],
 ['Vampire','13',10000,16,144,'17d8+68','30 ft',4,[['Unarmed strike',9,'1d8+4','May grapple instead'],['Bite',9,'1d6+4','plus 3d6 necrotic; heals the vampire'],['Charm',null,'0','DC 17 Wis or charmed']],'Regenerates 20 HP a turn. Harmed by sunlight and running water.',3],
 ['Adult red dragon','17',18000,19,256,'19d12+133','40 ft, fly 80',0,[['Bite',14,'2d10+8','plus 2d6 fire'],['Claw',14,'2d6+8'],['Tail',14,'2d8+8'],['Fire breath',null,'18d6','DC 21 Dex, half; recharge 5 or 6']],'Frightful Presence: DC 19 Wis. Three legendary resistances a day.',3],
 ['Lich','21',33000,17,135,'18d8+54','30 ft',3,[['Paralyzing touch',12,'3d6','DC 18 Con or paralyzed'],['Finger of death',null,'7d8+30','DC 20 Con, half on save'],['Disrupt life',null,'6d6','DC 18 Con, half; legendary']],'Reforms while its phylactery survives. Three legendary resistances a day.',3],
 ['Kraken','23',50000,18,472,'27d20+189','20 ft, swim 60',0,[['Bite',17,'3d8+10','Swallows a grappled target'],['Tentacle',17,'3d6+10','Grappled, escape DC 18'],['Lightning storm',null,'4d10','DC 23 Dex, half; three bolts']],'Makes three tentacle attacks. Siege monster.',3]
].map(b=>({name:b[0],cr:b[1],xp:b[2],ac:b[3],hp:b[4],hd:b[5],spd:b[6],dex:b[7],atk:b[8].map(a=>({n:a[0],hit:a[1],dmg:a[2],note:a[3]||''})),trait:b[9],leg:b[10]||0}));

// XP per character for a low, moderate or high difficulty fight (SRD 5.2)
const BUDGET = [[50,75,100],[100,150,200],[150,225,400],[250,375,500],[500,750,1100],[600,1000,1400],[750,1300,1700],[1000,1700,2100],[1300,2000,2600],[1600,2300,3100],[1900,2900,4100],[2200,3700,4700],[2600,4200,5400],[2900,4900,6200],[3300,5400,7800],[3800,6100,9800],[4500,7200,11700],[5000,8700,14200],[5500,10700,17200],[6400,13200,22000]];

// {name} pulls from another table
const TABLES = {
  first:'Aldric,Brannoch,Corva,Dessa,Edrin,Fenwick,Garrow,Hesper,Isolde,Jorund,Kestrel,Lysa,Mordecai,Nerys,Osric,Petra,Quill,Rowena,Sorrel,Tamsin,Ulric,Vesna,Wystan,Yara,Zephra,Bram,Oona,Hob,Maelis,Thessaly'.split(','),
  last:'Ashgrove,Blackwater,Copperkettle,Dunmarrow,Emberfell,Fallowmere,Greywick,Hollowell,Ironhand,Kettleburn,Longshadow,Mirefoot,Nightingale,Oakenshaw,Pellbright,Quickwater,Ravenscar,Oxmere,Thornbury,Underhill,Vane,Wintermoor'.split(','),
  name:['{first} {last}'],
  job:['ferryman','disgraced knight','apothecary','grave keeper','tax collector','retired adventurer','smuggler','court poet','midwife','bell ringer','rat catcher','cartographer','hedge witch','butcher','pilgrim','spy posing as a merchant'],
  quirk:['never finishes a sentence','counts everything aloud','smells strongly of cloves','refuses to say the word "sea"','laughs before bad news','keeps glancing at the door','talks to a bird that is not there','has ink-stained fingers','insists they have met before','wears one glove and will not say why','whistles the same four notes','treats every question as a riddle'],
  want:['passage out of town before dawn','a letter delivered without being read','someone to believe them','a debt forgiven','their brother\'s body brought home','revenge, but only if it looks like an accident','to be told a true story','the key back','one night without the dream','to buy back their name'],
  secret:['is already working for the enemy','has been dead for a week and has not noticed','is the last heir of a drowned house','sold the map to someone else first','knows who will betray the party','cannot lie, and is terrified someone will notice','is two people taking turns','started the fire','has the thing the party is looking for, and thinks it is junk','made a bargain that comes due tonight'],
  person:['{name}, a {job} who {quirk}. Wants {want}. Secretly {secret}.'],
  tavern:['The {adj} {thing}, run by {name}. {tavfeat}'],
  adj:['Drowned','Laughing','Crooked','Gilded','Last','Sleeping','Burning','Honest','Hollow','Thirsty','Blind','Merry'],
  thing:['Lantern','Stag','Anchor','Widow','Crown','Kettle','Basilisk','Pilgrim','Oar','Magpie','Giant','Candle'],
  tavfeat:['A chair by the fire is always kept empty.','The ale is free if you tell a story nobody has heard.','Every painting shows the same woman, older each time.','The cellar door is nailed shut from this side.','Wanted posters cover the wall; one is a party member.','The bard only knows songs about people in this room.'],
  loot:['A silver locket holding a lock of white hair that is still growing.','{gold} gold in coins struck with a king nobody remembers.','A compass that points at the nearest lie.','A map of this very room, with one extra door.','A vial of storm water. Uncorked, it thunders.','A knife that is always warm.','A sealed letter addressed to a party member, dated tomorrow.','A chess piece. Somewhere, its board is missing it.','A ring that lets the wearer breathe water, and slowly forget air.','A music box that plays the last thing said in the room.','A key that fits any lock, once, and then never that lock again.','Three beans in a pouch marked DO NOT.'],
  gold:['12','35','60','90','140','220','400'],
  trap:['Pressure plate: the ceiling lowers a foot each round. DC 15 to jam the gears, 4d10 when it lands.','The door is painted on. The wall behind the party is not a wall. DC 13 Wis or walk into the pit, 2d6 falling.','Glyph on the lintel: speak a true regret or take 5d8 thunder, DC 15 Con for half.','The floor is a thin skin over deep water. DC 12 Dex or fall in; something is already swimming.','Dozens of candles. Each one that goes out drops the temperature. At zero, 4d6 cold, DC 14 Con for half.','A chest with a perfect lock and no trap at all. The trap is how long it takes.'],
  rumor:['The tide came in last Tuesday and has not gone out.','They buried the mayor twice.','There is a light in the old tower, and it is signalling someone.','The river is running backward past the mill.','Nobody born in this village can remember their mother\'s face.','A dragon has been seen, and it was weeping.','The new priest casts no reflection in the font.','Someone is buying up every bell in the valley.'],
  twist:['The person who hired you is standing among the enemy.','The monster is protecting something from you.','A trusted face is wrong: it is someone wearing them.','The door you came through now opens somewhere else.','The prize is here, and it is alive.','Help arrives. It is worse than the danger.','The villain offers exactly what one hero wants most.','This has happened before. There is graffiti in a hero\'s own handwriting.','The enemy surrenders, terrified, and begs to be taken away from here.','The ritual was finished an hour ago. All of this was a delay.','Somebody the party left for dead walks in.','The map was drawn by the thing that eats people who follow it.'],
  complication:['The light goes out.','Something important breaks.','Reinforcements, in two rounds.','The ground begins to give way.','An innocent wanders in.','The weather turns, violently.','The only exit is now on fire.','A rival arrives with the same goal.','The enemy takes a hostage.','A bell starts to ring, and does not stop.'],
  crit:['The blow lands so hard the target is knocked prone.','Armor splits: the target loses 1 AC until repaired.','The weapon is torn away and lands 15 feet off.','A perfect opening: the next ally to attack has advantage.','The target is Frightened of you until the end of its next turn.','Spectacular. Describe the hit yourself, and gain inspiration.'],
  fumble:['You overreach: the next attack against you has advantage.','Your weapon sticks fast. An action to pull it free.','You slip and fall prone.','You hit something you did not mean to. It matters.','You lose your footing and move 5 feet toward danger.','Your cry of pain gives away your position to everything nearby.'],
  surge:['Every shadow in the room points at the caster for one minute.','The caster and the nearest enemy swap places.','It snows, indoors, for an hour.','All metal within 30 feet hums the same note.','The caster speaks only in questions until the next dawn.','A door appears. It was not there. It is knocking.','Gravity turns sideways for one round. DC 13 Dex or fall.','The next spell cast nearby costs no slot.'],
  omen:['A white stag, standing in the road, drowned.','Three crows fall silent at once.','The milk in every house has turned to seawater.','A child draws the party\'s campsite, with one extra figure.','All clocks stop at the same minute.','The stars reflected in the lake are the wrong ones.'],
  sight:['The air tastes of iron.','Something above is dripping, slowly, in time with your breathing.','A single candle is lit, and it was lit recently.','The silence has a shape, like a held breath.','Every footprint in the dust leads in. None lead out.','The walls are warm to the touch.']
};
const GEN_LABELS = [['person','A person'],['name','A name'],['tavern','A tavern'],['rumor','A rumor'],['loot','Strange loot'],['trap','A trap'],['omen','An omen'],['sight','A detail'],['complication','Complication'],['twist','Plot twist'],['crit','Critical hit'],['fumble','Fumble'],['surge','Wild magic']];

// The fate deck: name, meaning when drawn, what it does to the game
const FATES = [
 ['The Drowned King','An old power notices the party. Raise the tension by two and advance a villain\'s clock.',{ten:2,clock:1}],
 ['The Open Door','A way through appears where there was none. Reveal one secret for free.',{secret:1}],
 ['The Turned Coat','An ally\'s loyalty is tested tonight. Choose who, and let the players see them hesitate.',{}],
 ['The Lit Lantern','Hope. Lower the tension by two and give one hero inspiration.',{ten:-2,insp:1}],
 ['The Broken Clock','Time slips. An hour passes, and nobody can account for it.',{time:60}],
 ['The Pale Rider','Someone the party loves is in danger right now, somewhere else.',{ten:1}],
 ['The Gilded Knife','A tempting offer, with a price named plainly.',{}],
 ['The Storm','The weather becomes the enemy.',{weather:'storm',ten:1}],
 ['The Twin','Something appears twice. Only one of them is real.',{}],
 ['The Harvest','Consequences arrive for something the party did long ago.',{}],
 ['The Fool','The enemy makes a serious mistake. Lower the tension by one.',{ten:-1}],
 ['The Long Night','The sun goes down early. Something out there is pleased.',{ten:1,night:1}]
];

const CUES0 = [
 ['Ambush','','','battle','horn','They were waiting for you. Roll initiative.',2],
 ['Dragon overhead','','embers','dread','roar','A shadow crosses the sun, and it does not pass.',3],
 ['Storm breaks','','storm','dread','thunder','The sky splits open.',1],
 ['The dead rise','','fog','dread','whisper','The ground moves. Fingers, first.',2],
 ['Betrayal','','','sorrow','heart','You know that voice. You trusted that voice.',2],
 ['Something magical','','spores','wonder','magic','Lights drift up from nowhere, and every one of them is singing.',-1],
 ['Victory','','clear','triumph','bell','It is over. You are still standing.',-4],
 ['Quiet dread','','fog','mystery','door','Somewhere behind you, a door closes.',1]
].map((c,i)=>({id:'q'+i,name:c[0],place:c[1],weather:c[2],mood:c[3],sting:c[4],text:c[5],ten:c[6]}));

const MIN=1,HOUR=60,DAY=1440;
const BLANK = () => ({cid:uid(),
  name:'My campaign', session:1, time:DAY+8*HOUR, tension:2, dark:false,
  scene:{place:'forest',weather:'clear',mood:'silence',title:'The road ahead',text:''},
  party:[], fight:{on:false,round:0,turn:0,units:[]}, beats:[], clocks:[], secrets:[], events:[], factions:[], npcs:[], cues:CUES0.map(c=>({...c})),
  map:null, log:[], notes:'', handout:'', deck:[], table:{view:'scene',names:true},
  // a written campaign can also bring sessions, seeds, trackers, its own creatures, handouts, tables, a script and painted maps
  about:'', acts:[], seeds:[], trackers:[], ledger:[], led:null, beasts:[], hands:[], tables:{}, book:[], pics:[],
  // things players can hold, what they are trying to do, and where everything is
  items:[], quests:[], places:[], land:[], trail:[], where:'', worldpic:null, purse:0, kinds:[],
  // the people at the table: who plays whom, what they asked for, private words to them, and rolls you called for
  seats:{}, seen:{}, inbox:[], whispers:[], calls:[], look:'letter',
  // where each session was left, so it can be picked up again
  marks:{}
});
const KINDS=[['story','Story'],['clue','Clue'],['promise','Promise'],['quote','Said aloud'],['choice','Choice'],['loot','Found'],['person','Someone new'],['place','Somewhere new'],['death','Death'],['world','The world'],['note','Reminder'],['fight','Fight'],['roll','Roll']];
const FX=[['quake','Shake the ground'],['flash','Lightning'],['flicker','Lights flicker'],['heart','Heartbeat'],['drown','Water rises'],['blood','Blood'],['words','Words in the dark']];
const CHECKS=['Perception','Insight','Investigation','Stealth','Persuasion','Deception','Intimidation','Athletics','Acrobatics','Arcana','History','Religion','Nature','Medicine','Survival','Sleight of Hand','Performance','Animal Handling','Strength save','Dexterity save','Constitution save','Intelligence save','Wisdom save','Charisma save'];
// what characters get up to while nobody is watching; {n} is the character, {w} what they want, {p} a place
const NEWS=['{n} has been asking about the party in {p}.','{n} was seen in {p} last night, and says it was somebody else.','{n} takes a step closer to what they want: {w}.','{n} has quarreled with someone in {p}, loudly.','{n} left something in {p}, wrapped in cloth, and has not come back for it.','{n} is packing.','{n} tells one person the truth in {p}. It is the wrong person.','{n} is waiting in {p}, and will wait all night.','{n} pays off an old debt in {p}. The coin is older than it should be.','{n} has stopped sleeping.','{n} gives up a little. Then they remember why: {w}.','A door in {p} is open that is never open. {n} was the last one through it.'];
const SAMPLE = () => ({...BLANK(),cid:'sample',
  name:'The Drowned Crown', session:7, sample:true, time:41*DAY+18*HOUR+40, tension:5, purse:214, where:'l1', trail:['l5','l3','l1'],
  land:[[[2600,-800],[560,-800],[540,-60],[505,60],[430,110],[455,190],[390,250],[330,262],[318,330],[372,372],[352,450],[410,500],[395,590],[450,640],[430,760],[480,1500],[2600,1500]],[[90,190],[180,130],[275,170],[262,250],[165,285],[85,250]]],
  places:[
   {id:'l1',name:'Oxmere',kind:'pier',look:'coast',x:398,y:330,known:true,text:'A harbor town with no water in its harbor. The boats lie on their sides in the mud.',note:'Half the town wants the stair filled in. The other half has already been down it.'},
   {id:'l2',name:'The black stair',kind:'ruin',look:'dungeon',x:250,y:400,known:true,text:'Black steps, going down where the sea used to be.',note:'The hall below makes a sound when anyone lies.'},
   {id:'l3',name:'The Last Net',kind:'inn',look:'tavern',x:560,y:285,known:true,text:'The only inn still serving. Everyone stops talking when the door opens.',note:'Bram drinks here until he does not.'},
   {id:'l4',name:'The dark light',kind:'tower',look:'coast',x:178,y:215,known:true,text:'A lighthouse that has been dark for thirty years. It is not dark tonight.',note:'Oona lives in the lamp room. She has not aged.'},
   {id:'l5',name:'Harl Abbey',kind:'church',look:'temple',x:790,y:200,known:true,text:'Quiet, gray and full of bells.',note:'The tide-singers meet in the crypt.'},
   {id:'l6',name:'The black well',kind:'marsh',look:'swamp',x:640,y:520,known:false,text:'A well in the reeds, with its bucket still swinging.',note:'It connects to the drowned hall. So does everything.'}],
  items:[
   {id:'i1',name:'Coral-hilted dagger',art:'dagger',tint:'sea',who:'p2',s:6,text:'The blade is always wet. It never rusts.',hid:'It is one tooth of the crown. Within a mile of the drowned hall it counts as a +1 weapon.'},
   {id:'i2',name:'A journal that writes back',art:'book',tint:'leather',who:'p4',s:5,text:'Whatever you write, there is an answer under it by morning. The hand is not yours.',hid:'The last person to wear the crown is writing the answers.'},
   {id:'i3',name:'Healing draught',art:'potion',tint:'blood',who:'party',qty:3,s:6,text:'Drink it to regain 2d4+2 hit points.',hid:''},
   {id:'i4',name:'Oath medal',art:'amulet',tint:'silver',who:'p3',s:1,text:'Given by the queen\'s own hand. It is warm when you speak her name.',hid:'She can hear what is said near it.'},
   {id:'i5',name:'The key in Oona\'s hand',art:'key',tint:'iron',who:'',s:7,from:'Oona\'s bargain',text:'Small, black and very cold.',hid:'It opens the cage around the crown.'},
   {id:'i6',name:'Tide bell',art:'bell',tint:'brass',who:'',s:7,from:'The drowned hall, under the third torch',uses:3,of:3,text:'It makes no sound that you can hear.',hid:'Ring it to hold the water back for one minute. When the third charge is gone, the tide remembers it.'},
   {id:'i7',name:'Lantern from the stair',art:'lantern',tint:'brass',who:'p1',s:7,text:'Someone left it burning for you.',hid:'It only goes out near a lie.'}],
  quests:[
   {id:'u1',title:'Find out where the sea went',giver:'The town council',s:7,st:'open',pub:true,text:'The tide went out four days ago and never came back.',steps:[{x:'Speak to the harbor master',d:true},{x:'Go down the black stair',d:false}]},
   {id:'u2',title:'Bring back Bram\'s son',giver:'Bram Kettleburn',s:7,st:'open',pub:true,text:'He went down the stair with a rope and a lamp. Only the rope came back.',steps:[]},
   {id:'u3',title:'Decide who wears the crown',giver:'',s:7,st:'open',pub:false,text:'It will be somebody.',steps:[]}],
  scene:{place:'coast',weather:'rain',mood:'mystery',title:'Oxmere, at low tide',text:'The tide has gone out further than anyone living has seen. Past the wrecks and the weed, where there has only ever been sea, a stair of black stone goes down into the mud. At the top of it, someone has left a lantern burning.'},
  party:[
   {id:'p1',name:'Maren Vey',cls:'Tempest cleric',lvl:5,hp:31,max:38,tmp:0,ac:18,pp:14,dex:0,conds:[],insp:true,conc:'Bless',ds:[0,0],note:'Her god stopped answering at the coast.'},
   {id:'p2',name:'Tobias Reed',cls:'Rogue',lvl:5,hp:33,max:33,tmp:0,ac:15,pp:17,dex:4,conds:[],insp:false,conc:'',ds:[0,0],note:'Owes the Gull Street gang 300 gold.'},
   {id:'p3',name:'Ashkaa',cls:'Dragonborn paladin',lvl:5,hp:18,max:47,tmp:5,ac:19,pp:11,dex:-1,conds:[{n:'Poisoned',r:0}],insp:false,conc:'',ds:[0,0],note:'Swore an oath to a queen who may be the villain.'},
   {id:'p4',name:'Wick',cls:'Gnome wizard',lvl:5,hp:24,max:27,tmp:0,ac:13,pp:13,dex:3,conds:[],insp:false,conc:'',ds:[0,0],note:'Keeps a journal. It has started writing back.'}],
  beats:[
   {id:'b1',title:'The stair in the mud',text:'The tide has gone out further than anyone living has seen. A stair of black stone goes down into the mud.',note:'Someone lit the lantern for them. It was Oona.',x:30,y:150,st:'live',to:['b2','b3'],place:'coast',weather:'rain',mood:'mystery'},
   {id:'b2',title:'Down into the drowned hall',text:'The stair ends in a hall made for people twice your height. Water stands knee deep, perfectly still, and the torches light themselves.',note:'Four merrow under the surface. The water ripples if anyone lies.',x:290,y:50,st:'idle',to:['b4'],place:'dungeon',weather:'fog',mood:'dread'},
   {id:'b3',title:'Follow the lantern bearer',text:'Small footprints lead away along the tideline, toward the lighthouse that has been dark for thirty years. It is not dark tonight.',note:'Oona will bargain. She wants her name back.',x:290,y:250,st:'idle',to:['b4','b5'],place:'coast',weather:'storm',mood:'mystery'},
   {id:'b4',title:'The crown speaks',text:'It sits on a throne of coral, on no head at all, and it turns to look at you.',note:'It offers Ashkaa the truth about the queen.',x:550,y:100,st:'idle',to:['b6'],place:'temple',weather:'spores',mood:'wonder'},
   {id:'b5',title:'Oona\'s bargain',text:'She holds out a hand. In it is a tooth, a coin and a key. "One each," she says. "One of you gets nothing."',note:'The key opens the crown\'s cage.',x:550,y:290,st:'idle',to:['b6'],place:'cave',weather:'clear',mood:'sorrow'},
   {id:'b6',title:'The tide comes back',text:'All at once, every bell in Oxmere begins to ring. Then you hear what they are ringing for.',note:'Chase scene. The whole sea is coming, and something is riding it.',x:810,y:190,st:'idle',to:[],place:'coast',weather:'storm',mood:'battle'}],
  clocks:[
   {id:'c1',name:'The tide returns',n:3,of:6,every:60,then:'The sea comes back in a single wave. Go to "The tide comes back".'},
   {id:'c2',name:'The queen\'s fleet arrives',n:2,of:8,every:360,then:'Twelve warships anchor off Oxmere and demand the crown.'},
   {id:'c3',name:'Oona loses patience',n:1,of:4,every:0,then:'She offers the same bargain to the gang on Gull Street.'}],
  secrets:[
   {id:'s1',text:'The stair was not uncovered by the tide. The tide was moved to uncover the stair.',out:true},
   {id:'s2',text:'The crown chooses rulers by drowning them.',out:false},
   {id:'s3',text:'Queen Isaude has already worn it once.',out:false},
   {id:'s4',text:'Wick\'s journal is written by the last person who wore the crown.',out:false},
   {id:'s5',text:'Oona was the lighthouse keeper, thirty years ago. She has not aged.',out:false}],
  events:[
   {id:'e1',at:41*DAY+20*HOUR,text:'Bram Kettleburn goes down the stair alone to look for his son.',done:false},
   {id:'e2',at:42*DAY+6*HOUR,text:'Dawn. The fish in the market are all facing the same way.',done:false}],
  factions:[
   {id:'f1',name:'The queen\'s fleet',goal:'Take the crown before anyone else can',power:4,rep:0},
   {id:'f2',name:'Gull Street gang',goal:'Strip the drowned hall for silver',power:2,rep:-2},
   {id:'f3',name:'The tide-singers',goal:'Keep the stair covered, forever',power:3,rep:1}],
  npcs:[
   {id:'n1',name:'Oona of the Light',role:'Lighthouse keeper',look:'A girl of about twelve, in a coat made for a grown man',want:'Her name back from the crown',secret:'Made the bargain herself, thirty years ago',mood:1,voice:3,alive:true,at:'l4'},
   {id:'n2',name:'Bram Kettleburn',role:'Harbor master',look:'Broad, soaked, has not slept',want:'His son, who went down the stair',secret:'Sold the gang the tide tables',mood:2,voice:0,alive:true,at:'l1'},
   {id:'n3',name:'Captain Ilse Vane',role:'The queen\'s fleet',look:'Immaculate uniform, one glove',want:'To finish this without burning the town',secret:'Would desert if anyone gave her a reason',mood:-2,voice:4,alive:true,at:'l3'},
   {id:'n4',name:'Silt',role:'The voice in the hall',look:'Never seen. The water moves when it speaks',want:'To be worn',secret:'Is the crown',mood:-3,voice:8,alive:true,at:'l2'}],
  notes:'Open with the bells. Tobias\'s player is away next week, so give him an exit.\nAsk Ashkaa what the oath actually said.',
  handout:'To whoever finds the stair:\n\nDo not count the steps. It changes the number.\n\nO.',
  log:[{t:41*DAY+18*HOUR+20,s:7,k:'clue',x:'The lantern at the top of the stair is Oona\'s. Her initials are scratched inside it.',w:['npcs:n1','items:i7']},{t:41*DAY+18*HOUR,s:7,k:'story',x:'Ashkaa drank from the black well, and was poisoned for it.',w:['party:p3','places:l6'],pub:true},{t:41*DAY+17*HOUR+30,s:7,k:'promise',x:'Tobias promised Bram they would bring his son home.',w:['party:p2','npcs:n2'],pin:true,pub:true},{t:41*DAY+17*HOUR,s:7,k:'place',x:'The party reached Oxmere and found the harbor empty of water.',w:['places:l1'],pub:true}]
});

// lines for anyone who has none of their own
const SAYINGS=[['Greets them','You are not from here, are you? Come in, then, and shut the door.'],['Agrees','Very well. You have my word on it.'],['Refuses','No. And I would thank you not to ask again.'],['Dodges the question','I could not say. I really could not say.'],['Warns them','If I were you, I would be gone before dark.'],['Asks for something','There is one thing you could do for me, if you are willing.'],['Cracks under pressure','All right! All right. I will tell you. Only keep your voice down.'],['Says goodbye','Go carefully. And come back in one piece.']];
