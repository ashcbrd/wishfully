export const products = {
  headphones: {
    name: "Wireless headphones",
    price: 2490,
    image: "/hero/cream-headphones.png",
  },
  dinnerware: {
    name: "Ivory dinnerware set",
    price: 3490,
    image: "/hero/dinnerware-photo.png",
  },
  espresso: {
    name: "Espresso machine",
    price: 8990,
    image: "/hero/espresso-photo.png",
  },
  cup: { name: "Ceramic coffee cup", price: 890, image: null },
  teddy: { name: "Soft teddy bear", price: 650, image: null },
} as const;
export type Product = keyof typeof products;
type Sample = {
  title: string;
  wishlistTitle: string;
  date: string;
  location: string;
  monogram: string;
  note: string;
  gifts: readonly Product[];
};
export const occasions = {
  christmas: {
    title: "Sofia’s Christmas wishes",
    wishlistTitle: "Sofia’s Christmas wishlist",
    date: "25 December 2026",
    location: "Makati City",
    monogram: "S.",
    note: "A few ideas for anyone asking what I’d love this Christmas.",
    gifts: ["headphones", "cup"],
  },
  birthday: {
    title: "Sofia turns 21",
    wishlistTitle: "Sofia’s birthday wishlist",
    date: "23 January 2027",
    location: "Makati City",
    monogram: "S.",
    note: "Come celebrate another year with the people I love.",
    gifts: ["headphones", "cup"],
  },
  wedding: {
    title: "Isabel & Miguel",
    wishlistTitle: "Isabel and Miguel’s wedding wishlist",
    date: "20 February 2027",
    location: "Tagaytay",
    monogram: "i & m",
    note: "Join us as we begin our next chapter together.",
    gifts: ["dinnerware", "cup"],
  },
  child: {
    title: "Mia turns 5",
    wishlistTitle: "Mia’s birthday wishlist",
    date: "6 February 2027",
    location: "Pasig City",
    monogram: "M.",
    note: "Join us for cake, laughter and a little birthday magic.",
    gifts: ["teddy", "cup"],
  },
  home: {
    title: "Ana & Nico’s housewarming",
    wishlistTitle: "Ana and Nico’s new home wishlist",
    date: "13 February 2027",
    location: "Mandaluyong",
    monogram: "a & n",
    note: "Help us fill our new home with happy memories.",
    gifts: ["espresso", "cup"],
  },
  christening: {
    title: "Luca’s christening",
    wishlistTitle: "Luca’s christening wishlist",
    date: "14 March 2027",
    location: "Quezon City",
    monogram: "L",
    note: "Join us as we welcome Luca into a life of faith and love.",
    gifts: ["teddy", "cup"],
  },
} as const satisfies Record<string, Sample>;
export type Occasion = keyof typeof occasions;
export const scenes = [
  {
    occasion: "birthday",
    label: "Birthday wishes",
    tabLabel: "Birthdays",
    heading: "SOFIA’S BIRTHDAY WISHLIST",
    gift: "headphones",
    detail: "A birthday wish, beautifully received.",
    alt: "Sofia receives the headphones she wished for at her birthday celebration",
  },
  {
    occasion: "wedding",
    label: "A new chapter",
    tabLabel: "Weddings",
    heading: "ISABEL & MIGUEL’S WISHLIST",
    gift: "dinnerware",
    detail: "For the meals they’ll share as newlyweds.",
    alt: "Newlyweds unwrap ivory dinnerware with a friend",
  },
  {
    occasion: "child",
    label: "Birthday hugs",
    tabLabel: "Kids",
    heading: "MIA’S BIRTHDAY WISHLIST",
    gift: "teddy",
    detail: "Her favorite wish, ready for a hug.",
    alt: "Mia hugs her new teddy bear beside her parents",
  },
  {
    occasion: "home",
    label: "Home, sweet home",
    tabLabel: "New homes",
    heading: "ANA & NICO’S WISHLIST",
    gift: "espresso",
    detail: "A little joy for their new morning routine.",
    alt: "Friends celebrate a new home with a wished-for espresso machine",
  },
] as const satisfies readonly {
  occasion: Occasion;
  label: string;
  tabLabel: string;
  heading: string;
  gift: Product;
  detail: string;
  alt: string;
}[];
export const peso = (value: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(value);
