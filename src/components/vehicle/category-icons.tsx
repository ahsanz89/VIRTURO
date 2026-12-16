import { Bike, Bus, Car, CarFront, Caravan, Crown, Gauge, History, Truck, Zap, type LucideIcon, Container as ContainerIcon, Van } from "lucide-react";
import type { CategorySlug } from "@/lib/types";

export const CATEGORY_ICONS: Record<CategorySlug, LucideIcon> = {
  cars: Car, suvs: CarFront, pickups: Truck, motorcycles: Bike, electric: Zap, classic: History,
  sports: Gauge, luxury: Crown, trucks: ContainerIcon, buses: Bus, vans: Van, rv: Caravan,
};
