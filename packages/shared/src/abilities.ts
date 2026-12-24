/** What moves can do. Fighters are described with these types in characters/<id>/, and the systems in combat/ run them. */
export type Height = "mid" | "low" | "high";
export const TECHS = ["t1", "t2", "t3", "t4", "t5", "t6"] as const;
export type TechId = (typeof TECHS)[number];
export type NormalId = "lp" | "hp" | "lk" | "hk" | "clp" | "chp" | "clk" | "chk" | "jp" | "jk";
export type MoveId = NormalId | "sp" | "ult" | "fin" | "mech" | TechId;

export const SHOT_LOOKS = ["nova", "novabolt", "burst", "shock", "spire", "icespear", "icewall", "icecut", "breath", "holyspear", "lance", "vortex", "sandmark", "eruption", "crescent", "chain", "tide", "whirl", "splash", "plasma", "pulse", "laser", "grid", "bolt", "static", "pillar", "glacier", "dragon", "firecut", "beam", "blade", "flamewall", "ember", "eclipse", "burial", "body"] as const;
export type ShotLook = (typeof SHOT_LOOKS)[number];

export interface Shot {
  look: ShotLook;
  /** start: distance in front of the fighter, or from the opponent when `foe` is set; height of its centre above the floor */
  x: number; y: number;
  /** speed forward and up, pixels per tick; `ax` speeds it up over time */
  vx: number; vy?: number; ax?: number;
  /** hit area */
  w: number; h: number;
  /** ticks it exists, and ticks before it can hit (a warning is drawn) */
  life: number; arm?: number;
  /** damage per hit as a share of the move's damage */
  dmg?: number;
  hits?: number; every?: number;
  height?: Height;
  /** appears at the opponent instead of in front of the fighter */
  foe?: boolean;
  /** drags the target towards its centre instead of pushing */
  pull?: boolean;
  /** cancels against other shots of the same kind */
  clash?: boolean;
  /** flies so that it comes down on the spot where the opponent stands at the throw */
  aim?: boolean;
  /** what it turns into when it lands or hits: a name in the fighter's `summons` */
  burst?: string;
  /** a barrier: stops the opponent's shots and breaks after `hits` of them */
  wall?: boolean;
  /** waits on the floor until the owner sets it off, and then becomes `burst` */
  marker?: boolean;
  /** a hidden marker that goes off by itself when the opponent stands on it */
  trap?: boolean;
  /** a double of the fighter that performs a move */
  body?: boolean;
  /** place in the fighter's list of shots, filled in when the roster is built */
  id?: number;
}
/** Conditions any timed action can have: mechanic level, stance, or a price in the mechanic's resource. */
interface When { need?: number; stance?: number; spend?: number }
export type Cue = When & (
  | { at: number; do: "shot"; shot: Shot }
  /** glides forward from `at` to `to` */
  | { at: number; to: number; do: "dash"; v: number }
  /** vanishes nine ticks earlier and reappears: `behind` the opponent, `dist` pixels ahead, at the oldest `echo`, or at a `marker` beyond the opponent */
  | { at: number; do: "blink"; gap: number; to?: "behind" | "ahead" | "echo" | "marker" }
  /** sets the speed through the air */
  | { at: number; do: "rise"; vy: number; vx: number }
  /** steady flight */
  | { at: number; to: number; do: "float"; vy: number; vx: number }
  | { at: number; to: number; do: "invincible" }
  /** light and heavy hits hurt less and do not stop the move */
  | { at: number; to: number; do: "armor" }
  /** a strike taken in this window is answered. `take` is the share of damage still taken, `reflect` the share sent back, `gain` the resource won. */
  | { at: number; to: number; do: "counter"; take?: number; reflect?: number; gain?: number; hold?: number; blink?: number; hop?: number; shots?: boolean; shot?: Shot }
  /** seizes a standing opponent within `range`; the move then plays `carry` and `throw` */
  | { at: number; to: number; do: "grab"; range: number }
  /** where the held opponent is at this tick, relative to the thrower */
  | { at: number; do: "carry"; x: number; y: number }
  | { at: number; do: "throw"; vx: number; vy: number }
  /** leaves a shadow that waits, or a double that performs `act` straight away */
  | { at: number; do: "echo"; act?: MoveId; x?: number; vx?: number; wait?: number }
  /** sets off every marker on the floor */
  | { at: number; do: "erupt" }
  | { at: number; do: "stance" }
  | { at: number; do: "sacrifice"; hp: number; gain: number }
  | { at: number; do: "shield"; ticks: number }
  | { at: number; do: "quake" });

export interface Move {
  startup: number; active: number; recovery: number;
  damage: number; hitstun: number; blockstun: number; push: number; stun: number;
  height: Height;
  /** 1 light, 2 heavy, 2.5 technique, 3 special, 4 ultimate: a move can be cancelled into a higher rank */
  rank: number;
  launch?: number;
  knockdown?: boolean;
  /** pixels the fighter steps in while starting the attack */
  step?: number;
  /** a limb that keeps hitting: number of hits and ticks between them */
  hits?: number; every?: number;
  /** share of the damage dealt that heals the attacker. Costs blood and has a limit per round. */
  drain?: number;
  /** cold stacks put on the target; `freeze` turns a full stack into a short freeze */
  chill?: number; freeze?: boolean;
  /** ticks the target cannot run, jump or use techniques */
  jam?: number;
  /** draws the target closer */
  pull?: boolean;
  /** from this tick the move can be cancelled even if it touched nothing */
  free?: number;
  /** ticks stuck after landing, and what appears on the floor there */
  landLag?: number; onLand?: Shot;
  cues?: Cue[];
}
export interface Ability { name: string; blurb: string; /** which set of drawings performs it */ pose: string; move: Move; /** distance at which the computer likes to use it */ range: [near: number, far: number] }
/** SKILL alone, with a direction, or in the air. `ad` is in the air holding down. */
export type TechInput = "n" | "f" | "b" | "d" | "u" | "a" | "ad";
export type Role = "strike" | "launch" | "dash" | "counter" | "guard" | "trap" | "grab" | "shot" | "clone" | "air";
export interface Technique extends Ability { input: TechInput; cd: number; role: Role; /** which part of the drawing hits */ zone: Zone }
export type Zone = "reach" | "up" | "around" | "down";

type Key = [tick: number, forward: number, up: number];
/** What happens when an ultimate connects: a fixed scene that both players watch. */
export interface Finish {
  len: number;
  /** positions along the scene, measured from where the opponent was caught */
  me: Key[]; foe: Key[];
  beats: { at: number; dmg: number }[];
  /** which animation shows from which tick */
  play: [tick: number, anim: string][];
  hide?: [from: number, to: number][];
}
export interface Ultimate extends Ability { finish: Finish }

export type Gain = "hit" | "kick" | "airhit" | "chain" | "special" | "block" | "just" | "counter" | "hurt" | "armored" | "grab" | "walk" | "run" | "dash";
export interface Bonus { dmg?: number; special?: number; speed?: number; /** share of damage taken */ take?: number; /** cooldowns run this much faster */ haste?: number; /** heavy attacks shrug off light hits */ armor?: boolean; /** techniques cancel into other techniques */ chain?: boolean; /** hits on the ground can be cancelled into a jump */ leap?: boolean }
/** One fighter's own rule, described in data and run by CombatResourceManager. */
export interface Mechanic {
  name: string; blurb: string;
  show: "bar" | "pips" | "stance" | "echo" | "marker" | "chill"; pips?: number;
  gain: Partial<Record<Gain, number>>;
  /** loses `per` a tick after `after` ticks without a gain */
  decay?: { after: number; per: number };
  tiers?: ({ at: number } & Bonus)[];
  /** at 100 the fighter enters this state by itself and the meter runs out */
  burst?: { name: string; ticks: number } & Bonus;
  stances?: ({ name: string; color: string } & Bonus)[];
  /** learns the opponent's habits from attacks it has already seen */
  watch?: { same: number; other: number; after: number; take: number };
  /** GUARD + SKILL */
  action?: { name: string; blurb: string; pose: string; cost: number; cd: number; move: Move };
  /** most health this fighter can win back in one round */
  healCap?: number;
}
/** How a fighter gets around. */
export interface Motion { gait: "sprint" | "ninja" | "stomp" | "glide" | "skate"; run: number; gravity?: number; /** speed kept each tick after letting go */ slide?: number; airJumps?: number; airDash?: number; /** slowest fall while holding up */ glide?: number }
/** A combo worth learning: shown in the move list and used by the computer. */
export interface Route { name: string; steps: (NormalId | TechId | "sp" | "ult")[] }
