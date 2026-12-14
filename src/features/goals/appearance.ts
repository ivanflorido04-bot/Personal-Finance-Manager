import {
  Bike,
  Camera,
  Car,
  Gamepad2,
  Gift,
  GraduationCap,
  Heart,
  House,
  Laptop,
  type LucideIcon,
  Music,
  PiggyBank,
  Plane,
  Shield,
  Smartphone,
  Sparkles,
} from 'lucide-react'

import { type ColorKey } from '@/types/models'

export const goalIcons: Record<string, LucideIcon> = {
  'piggy-bank': PiggyBank,
  shield: Shield,
  plane: Plane,
  laptop: Laptop,
  smartphone: Smartphone,
  car: Car,
  house: House,
  'graduation-cap': GraduationCap,
  gift: Gift,
  heart: Heart,
  camera: Camera,
  gamepad: Gamepad2,
  bike: Bike,
  music: Music,
  sparkles: Sparkles,
}

export const goalColors: ColorKey[] = [
  'accent',
  'green',
  'orange',
  'pink',
  'purple',
  'teal',
  'indigo',
  'red',
  'yellow',
  'mint',
]

export function getGoalIcon(key: string): LucideIcon {
  return goalIcons[key] ?? PiggyBank
}
