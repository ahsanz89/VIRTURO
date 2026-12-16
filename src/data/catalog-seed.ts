/**
 * SAMPLE CATALOG — development and demonstration data.
 *
 * Every vehicle here is flagged `isSample: true` and shown with a "Sample data" badge.
 * Specs are marked "estimated" unless a source is attached; they are not verified figures.
 * Imagery starts as VIRTURO's own illustrations (licence: original). Real photos are added by the
 * asset importer (src/lib/assets/importers), which records source, author and licence per image.
 *
 * The same data is written to Postgres by `pnpm db:seed-sql` (supabase/seed.sql).
 */
import { LICENSES } from "@/lib/licenses";
import type {
  BodyStyle,
  Category,
  CategorySlug,
  Manufacturer,
  Powertrain,
  Spec,
  Vehicle,
} from "@/lib/types";

export const CATEGORIES: Category[] = [
  { slug: "cars", name: "Cars", blurb: "Sedans, hatchbacks and wagons for every day." },
  { slug: "suvs", name: "SUVs & Crossovers", blurb: "Raised ride, family space, all-road ability." },
  { slug: "pickups", name: "Pickup Trucks", blurb: "Open beds, tough frames, endless conversions." },
  { slug: "motorcycles", name: "Motorcycles", blurb: "Naked, adventure, cruiser and sport." },
  { slug: "electric", name: "Electric Vehicles", blurb: "Battery-electric across every body style." },
  { slug: "classic", name: "Classic & Vintage", blurb: "Icons from past decades, ready to reimagine." },
  { slug: "sports", name: "Sports & Supercars", blurb: "Low, fast and built for emotion." },
  { slug: "luxury", name: "Luxury", blurb: "Flagship comfort, craft and materials." },
  { slug: "trucks", name: "Trucks & Heavy", blurb: "Tractor units and heavy haulers." },
  { slug: "buses", name: "Buses & Coaches", blurb: "City buses and long-distance coaches." },
  { slug: "vans", name: "Vans & Commercial", blurb: "Cargo and passenger vans for work and travel." },
  { slug: "rv", name: "Recreational Vehicles", blurb: "Campervans and motorhomes." },
];

export const MANUFACTURERS: Manufacturer[] = [
  { slug: "toyota", name: "Toyota", country: "Japan", founded: 1937, summary: "The world's highest-volume carmaker, known for durability, hybrids and the Hilux and Land Cruiser lines." },
  { slug: "bmw", name: "BMW", country: "Germany", founded: 1916, summary: "Bavarian maker of performance sedans, SUVs, motorcycles and the i electric range." },
  { slug: "mercedes-benz", name: "Mercedes-Benz", country: "Germany", founded: 1926, summary: "Luxury cars, vans and commercial vehicles with a long engineering heritage." },
  { slug: "ford", name: "Ford", country: "United States", founded: 1903, summary: "Mass-production pioneer behind the F-Series, Mustang, Ranger and Transit." },
  { slug: "tesla", name: "Tesla", country: "United States", founded: 2003, summary: "Electric-only maker that pushed long-range EVs into the mainstream." },
  { slug: "porsche", name: "Porsche", country: "Germany", founded: 1931, summary: "Sports-car specialist known for the 911, Taycan and Cayenne." },
  { slug: "honda", name: "Honda", country: "Japan", founded: 1948, summary: "The world's largest motorcycle maker, also building cars and engines." },
  { slug: "hyundai", name: "Hyundai", country: "South Korea", founded: 1967, summary: "Fast-rising maker with the Ioniq electric family and a bold design language." },
  { slug: "volvo", name: "Volvo", country: "Sweden", founded: 1927, summary: "Safety-led cars plus a major truck and bus group (Volvo Group)." },
  { slug: "land-rover", name: "Land Rover", country: "United Kingdom", founded: 1948, summary: "British off-road specialist behind the Defender and Range Rover." },
  { slug: "ducati", name: "Ducati", country: "Italy", founded: 1926, summary: "Italian performance motorcycles, from Panigale superbikes to Multistrada tourers." },
  { slug: "volkswagen", name: "Volkswagen", country: "Germany", founded: 1937, summary: "Europe's largest carmaker, with the Golf, the ID. electric range and the Transporter." },
  { slug: "byd", name: "BYD", country: "China", founded: 1995, summary: "Battery and EV giant selling electric and plug-in hybrid cars and buses worldwide." },
  { slug: "suzuki", name: "Suzuki", country: "Japan", founded: 1909, summary: "Compact cars, small 4x4s and motorcycles; a major brand in South Asia." },
  { slug: "rivian", name: "Rivian", country: "United States", founded: 2009, summary: "Electric adventure trucks and SUVs plus delivery vans." },
  { slug: "lamborghini", name: "Lamborghini", country: "Italy", founded: 1963, summary: "Italian supercar maker famous for wedge-shaped V12 flagships." },
  { slug: "scania", name: "Scania", country: "Sweden", founded: 1891, summary: "Swedish heavy trucks, buses and engines." },
  { slug: "winnebago", name: "Winnebago", country: "United States", founded: 1958, summary: "American motorhome and camper builder." },
];

const est = (label: string, value: string): Spec => ({ label, value, confidence: "estimated" });
const unknown = (label: string): Spec => ({ label, value: "Not available", confidence: "unknown" });

interface Row {
  maker: string;
  model: string;
  year: number;
  trim?: string;
  cats: CategorySlug[];
  body: BodyStyle;
  power: Powertrain;
  markets: string[];
  price?: Vehicle["priceBand"];
  paint: string;
  summary: string;
  highlights: string[];
  specs: Spec[];
  featured?: boolean;
  trending?: boolean;
}

const rows: Row[] = [
  {
    maker: "toyota", model: "Hilux Revo Rocco", year: 2024, trim: "Double Cab", cats: ["pickups"], body: "pickup", power: "diesel",
    markets: ["Thailand", "Pakistan", "Middle East", "Southeast Asia"], price: "$$", paint: "#2b2f36",
    summary: "The sport-styled Hilux double cab: a body-on-frame workhorse with a bold front end, popular for conversions.",
    highlights: ["Wide trapezoid grille with dark accents", "Over-fenders and sports bar over the bed", "Five-seat double cab with separate cargo bed"],
    specs: [est("Body", "4-door double-cab pickup"), est("Drive", "4x4 with low range"), est("Seats", "5"), est("Engine", "2.8 L turbo-diesel"), unknown("Cargo bed length")],
    featured: true, trending: true,
  },
  {
    maker: "toyota", model: "Land Cruiser", year: 2024, trim: "300 Series", cats: ["suvs", "luxury"], body: "suv", power: "diesel",
    markets: ["Global"], price: "$$$$", paint: "#d9d6cf",
    summary: "Toyota's flagship full-size off-roader, built for remote terrain with luxury-grade comfort.",
    highlights: ["Upright, boxy profile for visibility", "Long-travel suspension", "Premium three-row cabin"],
    specs: [est("Body", "5-door SUV"), est("Drive", "Full-time 4WD"), est("Seats", "7"), unknown("Towing capacity")],
    featured: true,
  },
  {
    maker: "toyota", model: "Corolla", year: 2024, trim: "Hybrid", cats: ["cars"], body: "sedan", power: "hybrid",
    markets: ["Global"], price: "$", paint: "#8f1d21",
    summary: "One of the best-selling nameplates of all time, now with a self-charging hybrid.",
    highlights: ["Low hood line and slim headlamps", "Efficient hybrid system", "Compact four-door proportions"],
    specs: [est("Body", "4-door sedan"), est("Drive", "Front-wheel drive"), est("Seats", "5")],
  },
  {
    maker: "bmw", model: "i7", year: 2024, trim: "xDrive60", cats: ["electric", "luxury", "cars"], body: "sedan", power: "electric",
    markets: ["Europe", "North America", "China", "Middle East"], price: "$$$$", paint: "#2a3350",
    summary: "BMW's all-electric flagship limousine with a cinematic rear screen and a split-headlight face.",
    highlights: ["Illuminated kidney grille", "Split crystal headlights", "Theatre screen for rear passengers"],
    specs: [est("Body", "4-door sedan"), est("Drive", "All-wheel drive"), est("Seats", "5"), unknown("Battery capacity")],
    featured: true,
  },
  {
    maker: "bmw", model: "M4", year: 2024, trim: "Competition Coupé", cats: ["sports", "cars"], body: "coupe", power: "petrol",
    markets: ["Global"], price: "$$$", paint: "#2f7a3e",
    summary: "A track-capable two-door with a straight-six and BMW's polarising vertical grille.",
    highlights: ["Tall vertical kidney grille", "Wide arches and quad exhausts", "Carbon roof option"],
    specs: [est("Body", "2-door coupé"), est("Engine", "3.0 L twin-turbo inline-six"), est("Seats", "4")],
    trending: true,
  },
  {
    maker: "bmw", model: "R 1300 GS", year: 2024, cats: ["motorcycles"], body: "motorcycle", power: "petrol",
    markets: ["Global"], price: "$$$", paint: "#e9e9e6",
    summary: "The benchmark adventure motorcycle, slimmer and lighter in its latest form.",
    highlights: ["Boxer twin engine", "X-shaped LED headlight", "Long-travel adventure suspension"],
    specs: [est("Type", "Adventure touring"), est("Engine", "1,300 cc boxer twin")],
  },
  {
    maker: "mercedes-benz", model: "G-Class", year: 2024, trim: "G 580 EQ", cats: ["suvs", "luxury", "electric"], body: "suv", power: "electric",
    markets: ["Global"], price: "$$$$", paint: "#3a3d3f",
    summary: "The boxy icon goes electric while keeping its ladder frame and real off-road hardware.",
    highlights: ["Flat glass and exposed door hinges", "Spare-wheel box on the tailgate", "Four individual electric motors"],
    specs: [est("Body", "5-door SUV"), est("Drive", "Quad-motor AWD"), est("Seats", "5")],
    featured: true, trending: true,
  },
  {
    maker: "mercedes-benz", model: "Sprinter", year: 2024, trim: "Panel Van", cats: ["vans"], body: "van", power: "diesel",
    markets: ["Europe", "North America", "Middle East"], price: "$$", paint: "#f1f1ef",
    summary: "A tall, long cargo van that is a favourite base for luxury shuttles and camper builds.",
    highlights: ["High roof option", "Long wheelbase", "Sliding side door"],
    specs: [est("Body", "Panel van"), est("Seats", "2–3"), unknown("Payload")],
  },
  {
    maker: "mercedes-benz", model: "300 SL Gullwing", year: 1955, cats: ["classic", "sports"], body: "classic", power: "petrol",
    markets: ["Collector"], price: "$$$$", paint: "#c9c8c2",
    summary: "The 1950s coupé with upward-opening doors that became a design legend.",
    highlights: ["Gullwing doors", "Long hood, short tail", "Eyebrow arches over the wheels"],
    specs: [est("Body", "2-door coupé"), est("Era", "1954–1957")],
  },
  {
    maker: "ford", model: "Ranger Raptor", year: 2024, cats: ["pickups"], body: "pickup", power: "petrol",
    markets: ["Australia", "Europe", "Middle East", "Southeast Asia"], price: "$$$", paint: "#d86a1f",
    summary: "A desert-running performance pickup with long-travel suspension and flared arches.",
    highlights: ["FORD lettering grille", "Wide flared fenders", "Off-road tyres and skid plates"],
    specs: [est("Body", "4-door double-cab pickup"), est("Drive", "4x4"), est("Seats", "5")],
    trending: true,
  },
  {
    maker: "ford", model: "Mustang", year: 1967, trim: "Fastback", cats: ["classic", "sports"], body: "classic", power: "petrol",
    markets: ["Collector"], price: "$$$", paint: "#1d4e89",
    summary: "The original pony-car fastback, a frequent starting point for restomods.",
    highlights: ["Sloping fastback roof", "Side scoops", "Tri-bar tail lamps"],
    specs: [est("Body", "2-door fastback"), est("Drive", "Rear-wheel drive")],
  },
  {
    maker: "ford", model: "Transit", year: 2024, trim: "Custom", cats: ["vans"], body: "van", power: "diesel",
    markets: ["Europe"], price: "$$", paint: "#5b6b7a",
    summary: "Europe's best-selling van in its mid-size form, also offered fully electric.",
    highlights: ["Sharp LED light bar", "Large glasshouse", "Configurable rear"],
    specs: [est("Body", "Panel van"), est("Seats", "3")],
  },
  {
    maker: "tesla", model: "Model Y", year: 2025, cats: ["electric", "suvs"], body: "suv", power: "electric",
    markets: ["Global"], price: "$$", paint: "#e8e8e6",
    summary: "A best-selling electric crossover with a minimalist cabin built around one central screen.",
    highlights: ["Full-width light bar", "Glass roof", "Screen-only dashboard"],
    specs: [est("Body", "5-door crossover"), est("Drive", "RWD or dual-motor AWD"), est("Seats", "5")],
    trending: true,
  },
  {
    maker: "tesla", model: "Cybertruck", year: 2024, cats: ["electric", "pickups"], body: "pickup", power: "electric",
    markets: ["North America"], price: "$$$", paint: "#b8bcc0",
    summary: "An angular stainless-steel electric pickup unlike anything else on the road.",
    highlights: ["Flat stainless panels", "Single light bar front and rear", "Covered 'vault' bed"],
    specs: [est("Body", "4-door pickup"), est("Drive", "Dual or tri-motor AWD"), est("Seats", "5")],
  },
  {
    maker: "porsche", model: "911", year: 2024, trim: "Carrera GTS", cats: ["sports", "cars"], body: "coupe", power: "hybrid",
    markets: ["Global"], price: "$$$$", paint: "#c3a96a",
    summary: "Six decades of the same rear-engined silhouette, refined and now hybrid in GTS form.",
    highlights: ["Round headlamps", "Sloping rear deck", "Full-width rear light band"],
    specs: [est("Body", "2-door coupé"), est("Layout", "Rear-engine"), est("Seats", "2+2")],
    featured: true,
  },
  {
    maker: "porsche", model: "Taycan", year: 2025, trim: "Turbo S", cats: ["electric", "sports", "luxury"], body: "sedan", power: "electric",
    markets: ["Global"], price: "$$$$", paint: "#28434f",
    summary: "An 800-volt electric sports sedan with very fast charging and 911-like poise.",
    highlights: ["Four-point LED headlights", "Low, wide stance", "Curved driver display"],
    specs: [est("Body", "4-door sports sedan"), est("Drive", "Dual-motor AWD"), est("Seats", "4")],
  },
  {
    maker: "honda", model: "Civic Type R", year: 2024, cats: ["sports", "cars"], body: "hatch", power: "petrol",
    markets: ["Global"], price: "$$", paint: "#e7e7e7",
    summary: "A front-wheel-drive hot hatch with a big rear wing and a lap-record history.",
    highlights: ["Large rear wing", "Triple exhaust", "Red-accented cabin"],
    specs: [est("Body", "5-door hatchback"), est("Drive", "Front-wheel drive"), est("Seats", "4")],
  },
  {
    maker: "honda", model: "CB650R", year: 2024, cats: ["motorcycles"], body: "motorcycle", power: "petrol",
    markets: ["Global"], price: "$$", paint: "#8c1c22",
    summary: "A neo-retro naked bike with a round headlight and an inline-four engine.",
    highlights: ["Round LED headlight", "Exposed header pipes", "Minimal bodywork"],
    specs: [est("Type", "Naked roadster"), est("Engine", "649 cc inline-four")],
  },
  {
    maker: "hyundai", model: "Ioniq 5", year: 2025, cats: ["electric", "suvs"], body: "hatch", power: "electric",
    markets: ["Global"], price: "$$", paint: "#9aa38f",
    summary: "A retro-futurist electric crossover with pixel lights and a flat, lounge-like floor.",
    highlights: ["Parametric pixel lights", "Clamshell hood", "Sliding centre console"],
    specs: [est("Body", "5-door crossover"), est("Platform", "E-GMP, 800 V"), est("Seats", "5")],
    trending: true,
  },
  {
    maker: "volvo", model: "EX90", year: 2025, cats: ["electric", "suvs", "luxury"], body: "suv", power: "electric",
    markets: ["Europe", "North America"], price: "$$$", paint: "#4a5a6a",
    summary: "A seven-seat electric SUV with Scandinavian calm and a roof-mounted lidar.",
    highlights: ["Thor's hammer headlights", "Lidar pod above the windscreen", "Wool-blend upholstery"],
    specs: [est("Body", "5-door SUV"), est("Seats", "7"), est("Drive", "Dual-motor AWD")],
  },
  {
    maker: "volvo", model: "FH Electric", year: 2024, cats: ["trucks", "electric"], body: "truck", power: "electric",
    markets: ["Europe"], price: "$$$$", paint: "#1f4f8a",
    summary: "A heavy tractor unit with battery-electric drive for regional haulage.",
    highlights: ["Tall flat-front cab", "Iron-mark grille", "Sleeper cab option"],
    specs: [est("Type", "Tractor unit"), unknown("Range")],
  },
  {
    maker: "land-rover", model: "Defender", year: 2024, trim: "110", cats: ["suvs"], body: "suv", power: "hybrid",
    markets: ["Global"], price: "$$$", paint: "#5c6a4e",
    summary: "The reborn Defender keeps the upright stance, side-hinged tailgate and alpine windows.",
    highlights: ["Alpine light windows in the roof", "Side-mounted spare wheel", "Square shoulders"],
    specs: [est("Body", "5-door SUV"), est("Drive", "Permanent 4WD"), est("Seats", "5–7")],
    featured: true,
  },
  {
    maker: "ducati", model: "Panigale V4", year: 2025, cats: ["motorcycles", "sports"], body: "motorcycle", power: "petrol",
    markets: ["Global"], price: "$$$", paint: "#c4161c",
    summary: "A MotoGP-derived superbike with a V4 engine and aerodynamic winglets.",
    highlights: ["Twin-layer fairing", "Aero winglets", "Single-sided swingarm"],
    specs: [est("Type", "Superbike"), est("Engine", "1,103 cc V4")],
    trending: true,
  },
  {
    maker: "volkswagen", model: "ID. Buzz", year: 2025, cats: ["vans", "electric"], body: "van", power: "electric",
    markets: ["Europe", "North America"], price: "$$$", paint: "#e9b23a",
    summary: "An electric revival of the classic Microbus, with two-tone paint and a big cabin.",
    highlights: ["Two-tone paint split", "Large V-shaped front", "Sliding doors both sides"],
    specs: [est("Body", "Passenger van"), est("Seats", "5–7")],
    featured: true,
  },
  {
    maker: "volkswagen", model: "Golf GTI", year: 2025, cats: ["cars", "sports"], body: "hatch", power: "petrol",
    markets: ["Global"], price: "$$", paint: "#c8102e",
    summary: "The original hot hatch, now in its eighth generation.",
    highlights: ["Red grille stripe", "Honeycomb lower grille", "Tartan seats"],
    specs: [est("Body", "5-door hatchback"), est("Drive", "Front-wheel drive")],
  },
  {
    maker: "byd", model: "Seal", year: 2025, cats: ["electric", "cars"], body: "sedan", power: "electric",
    markets: ["China", "Europe", "Pakistan", "Asia-Pacific"], price: "$$", paint: "#5e7f9e",
    summary: "A low, ocean-inspired electric sedan built on BYD's blade-battery platform.",
    highlights: ["Ocean X face", "Frameless doors", "Rotating centre screen"],
    specs: [est("Body", "4-door sedan"), est("Drive", "RWD or AWD"), est("Seats", "5")],
  },
  {
    maker: "byd", model: "K9", year: 2024, cats: ["buses", "electric"], body: "bus", power: "electric",
    markets: ["Global"], price: "$$$$", paint: "#2c7a5c",
    summary: "A 12-metre electric city bus used by transit agencies on several continents.",
    highlights: ["Low floor", "Roof-mounted battery packs", "Wide double doors"],
    specs: [est("Type", "City bus"), est("Length", "About 12 m")],
  },
  {
    maker: "suzuki", model: "Jimny", year: 2024, cats: ["suvs"], body: "suv", power: "petrol",
    markets: ["Japan", "Europe", "Pakistan", "India"], price: "$", paint: "#a7b28a",
    summary: "A tiny, boxy ladder-frame 4x4 with a cult following for modifications.",
    highlights: ["Round headlamps", "Upright windscreen", "Short overhangs"],
    specs: [est("Body", "3- or 5-door SUV"), est("Drive", "Part-time 4WD"), est("Seats", "4")],
    trending: true,
  },
  {
    maker: "suzuki", model: "Hayabusa", year: 2024, cats: ["motorcycles", "sports"], body: "motorcycle", power: "petrol",
    markets: ["Global"], price: "$$", paint: "#3a3c40",
    summary: "The hyperbike famous for top speed and a smooth aerodynamic tail.",
    highlights: ["Bulbous aero fairing", "Stacked headlights", "Long wheelbase"],
    specs: [est("Type", "Sport touring"), est("Engine", "1,340 cc inline-four")],
  },
  {
    maker: "rivian", model: "R1S", year: 2025, cats: ["electric", "suvs"], body: "suv", power: "electric",
    markets: ["North America"], price: "$$$", paint: "#2f5d50",
    summary: "An electric adventure SUV with stadium headlights and serious off-road ability.",
    highlights: ["Vertical 'stadium' headlights", "Full-width light bar", "Gear tunnel storage"],
    specs: [est("Body", "5-door SUV"), est("Seats", "7"), est("Drive", "Dual or quad motor")],
  },
  {
    maker: "rivian", model: "EDV 700", year: 2024, cats: ["vans", "electric"], body: "van", power: "electric",
    markets: ["North America"], price: "$$$", paint: "#e4e4e2",
    summary: "A purpose-built electric delivery van designed around the driver.",
    highlights: ["Huge windscreen", "Walk-through cab", "Low step-in height"],
    specs: [est("Type", "Delivery van"), unknown("Cargo volume")],
  },
  {
    maker: "lamborghini", model: "Revuelto", year: 2024, cats: ["sports", "luxury"], body: "supercar", power: "plug-in hybrid",
    markets: ["Global"], price: "$$$$", paint: "#9bc23b",
    summary: "A V12 plug-in hybrid flagship with scissor doors and a hexagon-heavy design.",
    highlights: ["Scissor doors", "Y-shaped lights", "Exposed V12 under the rear deck"],
    specs: [est("Body", "2-door coupé"), est("Layout", "Mid-engine"), est("Seats", "2")],
    featured: true,
  },
  {
    maker: "scania", model: "Touring", year: 2024, cats: ["buses"], body: "bus", power: "diesel",
    markets: ["Europe", "Middle East"], price: "$$$$", paint: "#d9dadb",
    summary: "An intercity coach built for long-distance comfort.",
    highlights: ["High-deck body", "Large panoramic side windows", "Luggage bays"],
    specs: [est("Type", "Coach"), unknown("Seats")],
  },
  {
    maker: "scania", model: "Super R", year: 2024, cats: ["trucks"], body: "truck", power: "diesel",
    markets: ["Europe", "South America", "Middle East"], price: "$$$$", paint: "#9b1b1f",
    summary: "A long-haul tractor unit with a high-roof sleeper cab.",
    highlights: ["High-roof cab", "Chrome grille bars", "Roof light bar"],
    specs: [est("Type", "Tractor unit"), unknown("Power")],
  },
  {
    maker: "winnebago", model: "Revel", year: 2024, cats: ["rv", "vans"], body: "rv", power: "diesel",
    markets: ["North America"], price: "$$$", paint: "#3d3f3a",
    summary: "An off-road camper van on a 4x4 chassis with a pop-up power bed.",
    highlights: ["Roof rack and ladder", "4x4 chassis", "Compact living space"],
    specs: [est("Type", "Class B campervan"), est("Sleeps", "2")],
  },
];

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-");

export function vehicleSlug(maker: string, model: string, year: number) {
  return slugify(`${maker} ${model} ${year}`);
}

export const VEHICLES: Vehicle[] = rows.map((r, i) => {
  const slug = vehicleSlug(r.maker, r.model, r.year);
  return {
    id: `sample-${String(i + 1).padStart(3, "0")}`,
    slug,
    manufacturerSlug: r.maker,
    model: r.model,
    year: r.year,
    trim: r.trim,
    categories: r.cats,
    bodyStyle: r.body,
    powertrain: r.power,
    markets: r.markets,
    priceBand: r.price,
    summary: r.summary,
    designHighlights: r.highlights,
    specs: [est("Powertrain", r.power.replace(/^\w/, (c) => c.toUpperCase())), ...r.specs],
    paintHex: r.paint,
    capability: 2,
    assets: [],
    isSample: true,
    featured: r.featured,
    trending: r.trending,
    createdAt: new Date(Date.UTC(2026, 10, 1 + i)).toISOString(),
  };
});

/**
 * VIRTURO Study 01: an original sample concept carrying a CC0 3D model,
 * so the interactive viewer has a fully licensed asset to show.
 */
VEHICLES.push({
  id: "sample-900",
  slug: "virturo-study-01-classic-2026",
  manufacturerSlug: "virturo-studio",
  model: "Study 01 Classic",
  year: 2026,
  categories: ["classic"],
  bodyStyle: "classic",
  powertrain: "electric",
  markets: ["Concept"],
  summary:
    "A toy-scale 1950s-style classic car on a display cloth, used to demonstrate VIRTURO's interactive 3D viewer. The model is a public-domain (CC0) asset from the Khronos glTF sample library.",
  designHighlights: ["Clear-coat paint you can recolour", "Transmissive glass", "Velvet display cloth with sheen"],
  specs: [
    { label: "Asset type", value: "Interactive 3D model (GLB)", confidence: "verified", source: "Khronos glTF Sample Assets" },
    { label: "Licence", value: "CC0 1.0", confidence: "verified", source: "Khronos glTF Sample Assets" },
  ],
  paintHex: "#b5332e",
  capability: 3,
  model3d: {
    url: "/models/toy-car.glb",
    format: "glb",
    sizeBytes: 5422412,
    license: LICENSES.CC0,
    author: "Guido Odendahl (car model), Eric Chadwick (scene)",
    sourceUrl: "https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ToyCar",
    paintableMaterials: ["ToyCar"],
    cameraPresets: [
      { name: "Front ¾", position: [0.16, 0.06, 0.16] },
      { name: "Side", position: [0.24, 0.04, 0] },
      { name: "Rear ¾", position: [-0.16, 0.07, -0.16] },
      { name: "Top", position: [0.001, 0.26, 0] },
    ],
  },
  assets: [],
  isSample: true,
  featured: true,
  createdAt: new Date(Date.UTC(2026, 11, 1)).toISOString(),
});

MANUFACTURERS.push({
  slug: "virturo-studio",
  name: "VIRTURO Studio",
  country: "Concept",
  summary: "Original studies made to demonstrate VIRTURO features. Not a real manufacturer.",
});
