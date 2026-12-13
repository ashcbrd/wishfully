export const cashGiftCategories = [
  {
    value: "general",
    label: "Cash gift",
    icon: "envelope",
  },
  {
    value: "birthday",
    label: "Birthday",
    icon: "cake",
  },
  {
    value: "christmas",
    label: "Christmas",
    icon: "tree",
  },
  {
    value: "wedding",
    label: "Wedding",
    icon: "rings",
  },
  {
    value: "anniversary",
    label: "Anniversary",
    icon: "rings",
  },
  {
    value: "baby-shower",
    label: "Baby shower",
    icon: "baby",
  },
  {
    value: "new-baby",
    label: "New baby",
    icon: "baby",
  },
  {
    value: "baptism",
    label: "Christening or baptism",
    icon: "star",
  },
  {
    value: "graduation",
    label: "Graduation",
    icon: "graduation",
  },
  {
    value: "housewarming",
    label: "Housewarming",
    icon: "home",
  },
  {
    value: "mothers-day",
    label: "Mother’s Day",
    icon: "heart",
  },
  {
    value: "fathers-day",
    label: "Father’s Day",
    icon: "heart",
  },
  {
    value: "valentines",
    label: "Valentine’s Day",
    icon: "heart",
  },
  {
    value: "celebration",
    label: "Celebration",
    icon: "star",
  },
  {
    value: "just-because",
    label: "Just because",
    icon: "gift",
  },
  {
    value: "travel",
    label: "Travel fund",
    icon: "plane",
  },
  {
    value: "honeymoon",
    label: "Honeymoon",
    icon: "plane",
  },
  {
    value: "home",
    label: "Home fund",
    icon: "home",
  },
  {
    value: "education",
    label: "Education",
    icon: "graduation",
  },
  {
    value: "gadget",
    label: "Gadget fund",
    icon: "device",
  },
  {
    value: "baby-essentials",
    label: "Baby essentials",
    icon: "baby",
  },
  {
    value: "medical",
    label: "Medical support",
    icon: "medical",
  },
  {
    value: "pet-care",
    label: "Pet care",
    icon: "paw",
  },
  {
    value: "donation",
    label: "Donation or charity",
    icon: "heart",
  },
  {
    value: "community",
    label: "Community support",
    icon: "people",
  },
  {
    value: "personal-goal",
    label: "Personal goal",
    icon: "star",
  },
  {
    value: "savings",
    label: "Savings",
    icon: "coins",
  },
  {
    value: "other",
    label: "Other",
    icon: "gift",
  },
] as const satisfies readonly {
  value: string;
  label: string;
  icon: string;
}[];

export const cashGiftCategoryIds = cashGiftCategories.map(({ value }) => value);
export function cashGiftCategory(value?: string) {
  return (
    cashGiftCategories.find((category) => category.value === value) ??
    cashGiftCategories[0]
  );
}
