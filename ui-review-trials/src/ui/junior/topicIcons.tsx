// The icon each lesson, unit, experiment and module wears in the junior look:
// Phosphor's duotone set (a solid tinted shape under a crisp outline), drawn
// in the topic's colour on a soft tile by <TopicIcon>. A topic not listed
// falls back to its unit's icon, then to a generic book or flask.
import {
  Anchor, Angle, BatteryCharging, BatteryLow, Barbell, Baseball, Bed, Bicycle, BookOpen, Brain, Bridge, Bug, Bus, Camera, Car,
  ChartBar, ChartLine, ChartPieSlice, CloudLightning, Coffee, Coins, Compass, Cookie, Diamond, DiceFive, Divide, Drop, Envelope,
  Fire, Fish, Flask, Flower, Footprints, Hash, IceCream, Lightbulb, MagnifyingGlass, Martini, Moon, Mountains, Octagon,
  OrangeSlice, Package, PawPrint, Percent, PersonSimpleRun, PiggyBank, Planet, Plant, PlusMinus, Popcorn, PuzzlePiece, Robot,
  Rocket, Ruler, Scales, Shapes, Snowflake, SoccerBall, SpeakerHigh, SteeringWheel, Sun, SunDim, Target, Thermometer, Trash,
  TreeStructure, Triangle, Virus, Volleyball, Waves, Wind, type Icon,
} from "@phosphor-icons/react";
import { useUiTheme } from "@/theme/UiTheme";

export type { Icon };
export type Tone = "primary" | "teal" | "sky" | "coral" | "mint" | "sun";

const AI: Record<string, Icon> = {
  bin: Trash, penalty: SoccerBall, sound: SpeakerHigh, camera: Camera, target: Target, walk: Footprints, bottle: Drop, plant: Plant,
  candle: Fire, cool: Coffee, wheel: SteeringWheel, shadow: SunDim, ice: Snowflake, sink: Anchor, garden: Flower, spam: Envelope,
  pancake: Cookie, bus: Bus, sleep: Bed, treasure: Diamond, kite: Wind, rent: Bicycle, spring: Barbell, icecream: IceCream,
  phone: BatteryLow, ball: Volleyball, ramp: Car, tide: Waves, popcorn: Popcorn, braking: Octagon, bridge: Bridge, rocket: Rocket,
  fruit: OrangeSlice, hibernate: PawPrint, fish: Fish, afford: PiggyBank, storm: CloudLightning, planet: Planet, sunscreen: Sun,
  skate: PersonSimpleRun, savings: Coins, cricket: Bug, bacteria: Virus, throw: Baseball, moon: Moon, charge: BatteryCharging,
  altitude: Mountains, foot: Footprints, drain: Drop, lemonade: Martini, copy: Target,
};
const UNIT: Record<string, Icon> = {
  "Basics of Integers": Thermometer, Integers: PlusMinus, "Playing with Numbers": DiceFive, "Mathematical Reasoning": MagnifyingGlass,
  Fractions: ChartPieSlice, Angles: Angle, Decimals: Percent, "Data Handling": ChartBar, "Lines and Angles": Ruler, Triangles: Triangle,
  "Linear Equations": Scales, Graphs: ChartLine,
};
const LESSON: Record<string, Icon> = {
  "G5.1": Thermometer, "G6.1": Hash, "G6.2": Divide, "G6.3": TreeStructure, "G7.1": Ruler, "G7.2": Shapes, "G7.3": Package,
  "G8.1": Lightbulb, "G8.2": PuzzlePiece,
};
export const MODULE_ICON: Record<string, Icon> = { ct: Brain, ai_explorer: Robot, guide: Compass };

export function topicIcon(id: string, unit?: string, kind: "lesson" | "experiment" = "lesson"): Icon {
  return LESSON[id] ?? AI[id] ?? (unit ? UNIT[unit] : undefined) ?? (kind === "experiment" ? Flask : BookOpen);
}

/** A topic icon on its soft tinted tile. */
export function TopicIcon({ icon: I, tone, size = 52, className = "" }: { icon: Icon; tone: Tone; size?: number; className?: string }) {
  const { dark, kind } = useUiTheme();
  // Middle look: the tone's soft tint in an ink outline, the glyph in the tone's deep colour.
  if (kind === "middle") return (
    <span aria-hidden="true" className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size, borderRadius: size * 0.28, background: `rgb(var(--k-${tone}-soft))`, border: "2px solid rgb(var(--m-line))" }}>
      <I weight="duotone" size={size * 0.56} color={dark ? `rgb(var(--k-${tone}))` : `rgb(var(--k-${tone}-lip))`} />
    </span>
  );
  return (
    <span aria-hidden="true" className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{
        width: size, height: size, borderRadius: size * 0.32,
        background: `linear-gradient(150deg, rgb(var(--k-${tone}-soft)) 0%, rgb(var(--k-${tone}-soft) / 0.55) 100%)`,
        boxShadow: `inset 0 0 0 1.5px rgb(var(--k-${tone}) / ${dark ? 0.35 : 0.22}), 0 6px 14px -10px rgb(var(--k-${tone}))`,
      }}>
      <I weight="duotone" size={size * 0.58} color={dark ? `rgb(var(--k-${tone}))` : `rgb(var(--k-${tone}-lip))`} />
    </span>
  );
}
